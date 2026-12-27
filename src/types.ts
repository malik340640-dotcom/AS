export type OrderStatus =
  | 'New'
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Completed'
  | 'Cancelled';

export type OrderChannel = 'website' | 'whatsapp';

export interface PackOption {
  label: string;
  price: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  iconName: string;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  imageUrl: string;
  imagePosition: 'center' | 'left' | 'right';
  basePrice: number;
  defaultPackSize: string;
  packOptions: PackOption[];
  inStock: boolean;
  featured: boolean;
  bestSeller: boolean;
  specialOffer: boolean;
  offerLabel: string;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  productName: string;
  imageUrl: string;
  imagePosition: 'center' | 'left' | 'right';
  packSize: string;
  unitPrice: number;
  quantity: number;
  availablePackOptions: PackOption[];
}

export interface OrderItemSnapshot {
  productId: string;
  productName: string;
  categoryName: string;
  imageUrl: string;
  packSize: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  orderId: string;
  customerName: string;
  phone: string;
  address: string;
  notes: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  status: OrderStatus;
  orderChannel: OrderChannel;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtIso?: string;
}

export interface OrderStatusPublic {
  orderId: string;
  status: OrderStatus;
  totalAmount: number;
  itemCount: number;
  updatedAt?: unknown;
}

export interface GuestOrderReceipt extends Order {
  savedAtIso: string;
}

export type ActiveView =
  | 'home'
  | 'offers'
  | 'orders'
  | 'favorites'
  | 'checkout'
  | 'confirmation'
  | 'admin';
