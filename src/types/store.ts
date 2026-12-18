export type CollectionName =
  | 'Atelier'
  | 'Canvas Edit'
  | 'Evening Silk'
  | 'Monogram'
  | 'Minimalist'
  | 'Woven'
  | 'Structured';

export type CategoryName = 'Totes' | 'Crossbody' | 'Clutches';

export type PaymentMethod = 'COD' | 'UPI' | 'Card';

export type OrderStatus = 'Placed' | 'Crafting' | 'Dispatched' | 'Delivered' | 'Cancelled';

// Synchronized verbatim with firebase-blueprint.json constraints
export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  TITLE_MAX: 120,
  CUSTOMER_NAME_MIN: 2,
  CUSTOMER_NAME_MAX: 100,
  PHONE_MIN: 8,
  PHONE_MAX: 24,
  ADDRESS_MIN: 5,
  ADDRESS_MAX: 300,
  CITY_MIN: 2,
  CITY_MAX: 80,
  POSTAL_MIN: 4,
  POSTAL_MAX: 16,
  CUSTOM_NOTES_MAX: 250,
  REVIEW_COMMENT_MIN: 4,
  REVIEW_COMMENT_MAX: 500,
  SAVED_MEASUREMENTS_MAX: 300,
  IMAGE_URL_MAX: 300000,
  SIZE_MAX: 40,
  MAX_QUANTITY: 20,
  PAYMENT_REFERENCE_MAX: 48,
} as const;

export interface ProductVariant {
  label: string;
  colorHex?: string;
  imageUrl: string;
}

export interface Product {
  id: string;
  title: string;
  collection: CollectionName;
  category: CategoryName;
  price: number;
  originalPrice?: number;
  stock: number;
  description: string;
  fabric: string;
  artisanNote: string;
  imageUrl: string;
  galleryImages?: string[];
  videoUrl?: string;
  variants?: ProductVariant[];
  sizes: string[];
  tag?: string;
  active: boolean;
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  title: string;
  collection: string;
  price: number;
  size: string;
  customNotes?: string;
  quantity: number;
  imageUrl: string;
}

export interface WishlistItem {
  productId: string;
  title: string;
  price: number;
  imageUrl: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  darkMode?: boolean;
  studentVerified: boolean;
  studentEmail?: string;
  studentCode?: string;
  savedMeasurements?: string;
  updatedAt?: Date;
}

export interface AdminAccountInfo {
  email: string;
  role: string;
  firestoreRuleSynced: boolean;
}

export interface OrderItem {
  productId: string;
  title: string;
  size: string;
  customNotes?: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  userId: string;
  customerName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  promoCode?: string;
  discountAmount: number;
  shippingAmount: number;
  totalAmount: number;
  itemCount: number;
  itemsSummary: string;
  status: OrderStatus;
  paymentVerified?: boolean;
  paymentVerifiedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  sizePurchased: string;
  rating: number;
  comment: string;
  published: boolean;
  createdAt?: Date;
}

export interface OwnerProductCost {
  productId: string;
  buyingPrice: number;
  updatedAt?: Date;
}
