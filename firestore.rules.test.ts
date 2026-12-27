/**
 * Firestore Security Rules Test Specification (Dirty Dozen Adversarial Suite)
 * Run with @firebase/rules-unit-testing against Firestore Emulator when available.
 */
export const DIRTY_DOZEN_CASES = [
  {
    name: '1. Shadow field injection on order create',
    collection: 'orders',
    op: 'create',
    auth: null,
    payload: { orderId: 'ORD-01', isPaid: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Order status spoofing (Completed on create)',
    collection: 'orders',
    op: 'create',
    auth: null,
    payload: { orderId: 'ORD-02', status: 'Completed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Orphan order without atomic orderStatuses write',
    collection: 'orders',
    op: 'create',
    auth: null,
    payload: { orderId: 'ORD-03', status: 'New' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Guest listing /orders PII',
    collection: 'orders',
    op: 'list',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Non-admin reading /orders/{id} PII',
    collection: 'orders',
    op: 'get',
    auth: { uid: 'user-1', email: 'other@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Guest listing /orderStatuses',
    collection: 'orderStatuses',
    op: 'list',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Unverified email spoofing admin email',
    collection: 'products',
    op: 'update',
    auth: { uid: 'spoof', email: 'malik340640@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Self-assigned admin role in /admins',
    collection: 'admins',
    op: 'create',
    auth: { uid: 'attacker', email: 'attacker@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Oversized address string (>400 chars)',
    collection: 'orders',
    op: 'create',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Unbounded items array (>30 items)',
    collection: 'orders',
    op: 'create',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Forged createdAt timestamp (!= request.time)',
    collection: 'orders',
    op: 'create',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Non-admin modifying product price',
    collection: 'products',
    op: 'update',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
];
