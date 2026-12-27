# A&S Foods Firestore Security Specification

## 1. Data Invariants
1. **Catalog Integrity**: Only verified admins (`isAdmin()`) may create, update, or delete documents in `/categories/{categoryId}` and `/products/{productId}`. Public storefronts may read them.
2. **PII Isolation (Split Collection)**: Customer names, phone numbers, delivery addresses, and notes in `/orders/{orderId}` are strictly readable only by verified admins (`isAdmin()`). Public guests cannot `get` or `list` `/orders`.
3. **Safe Guest Order Creation**: Unauthenticated guests may create an order in `/orders/{orderId}` ONLY if:
   - `orderId` matches `^[a-zA-Z0-9_\-]+$` and equals the document path ID.
   - All required fields exist with exact allowed keys (no shadow fields), strict types, and bounded string/array lengths.
   - `status` is strictly `'New'`.
   - `createdAt == request.time` and `updatedAt == request.time`.
   - A matching non-PII `/orderStatuses/{orderId}` document is created atomically in the same batch (`existsAfter`).
4. **Public Non-PII Status Lookup**: `/orderStatuses/{orderId}` exposes only `orderId`, `status`, `totalAmount`, `itemCount`, and `updatedAt` via direct `get` by exact `orderId` (no unauthenticated `list`).
5. **Historical Order Preservation**: Orders and order statuses cannot be deleted (`allow delete: if false;`), and order items contain price/name/packSize snapshots so deleting or editing a product never alters past orders.
6. **Admin RBAC**: Only the verified store owner email (`malik340640@gmail.com` with `email_verified == true`) or UIDs listed in `/admins/{uid}` (managed by existing admins) satisfy `isAdmin()`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Order**: Creating `/orders/ord_1` with an extra field `{ isPaid: true }`. -> **Blocked** by `keys().hasOnly(...)`.
2. **Pre-Completed Order Spoofing**: Creating `/orders/ord_2` with `{ status: "Completed" }`. -> **Blocked** by `data.status == 'New'`.
3. **Orphan Order Without Status Sync**: Creating `/orders/ord_3` without atomically creating `/orderStatuses/ord_3`. -> **Blocked** by `existsAfter(...)`.
4. **PII Scraping via Order List**: Guest or non-admin authenticated user executing `list` on `/orders`. -> **Blocked** by `allow read: if isAdmin()`.
5. **PII Theft via Single Order Get**: Non-admin user reading `/orders/ord_1`. -> **Blocked** by `allow get: if isAdmin()`.
6. **OrderStatus Collection Scraping**: Guest executing `list` on `/orderStatuses`. -> **Blocked** by `allow list: if isAdmin()`.
7. **Unverified Admin Email Spoof**: User with matching email but `email_verified: false`. -> **Blocked** by `request.auth.token.email_verified == true`.
8. **Self-Assigned Admin Escalation**: Non-admin writing `/admins/{theirUid}` with `{ role: "admin" }`. -> **Blocked** by `allow create: if isAdmin()`.
9. **Resource Exhaustion (1MB String)**: Guest submitting 50KB `address` or `orderId` string. -> **Blocked** by `isValidId()` and `.size() <= 400`.
10. **Unbounded Array Attack**: Guest submitting 500 items in `items` array. -> **Blocked** by `data.items.size() <= 30`.
11. **Backdated Order Timestamp**: Guest submitting `createdAt` from 2020 instead of `request.time`. -> **Blocked** by `data.createdAt == request.time`.
12. **Catalog Tampering by Guest/Customer**: Non-admin modifying product price in `/products/finger-fish`. -> **Blocked** by `allow write: if isAdmin()`.
