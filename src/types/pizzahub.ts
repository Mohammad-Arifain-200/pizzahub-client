export type UserRole = 'customer' | 'vendor' | 'admin';

export type SubscriptionPlan = 'free' | 'premium';

export type PizzaCategory =
  | 'Classic Pizzas'
  | 'Vegetarian Pizzas'
  | 'Meat Lovers'
  | 'Specialty / Gourmet Pizzas'
  | 'Sides & Appetizers'
  | 'Beverages & Desserts';

export type MenuItemStatus = 'pending' | 'approved' | 'rejected' | 'inactive';

export type OrderStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled';

export type PaymentMethod =
  | 'stripe'
  | 'card'
  | 'bkash'
  | 'nagad'
  | 'rocket'
  | 'visa'
  | 'mastercard'
  | 'amex';

export type OrderPaymentMethod = 'bkash' | 'nagad' | 'rocket' | 'visa' | 'mastercard' | 'amex';

export interface User {
  id: string;
  name: string;
  email: string;
  image?: string;
  role: UserRole;
  isBlocked: boolean;
  businessName?: string;
  subscriptionPlan: SubscriptionPlan;
  subscriptionExpiresAt?: string | null;
  createdAt: string;
}

export interface MenuItem {
  id: string;
  vendorId: string;
  vendorName: string;
  vendorPlan: SubscriptionPlan;
  itemName: string;
  category: PizzaCategory;
  description: string;
  price: number;
  location: string;
  images: string[];
  status: MenuItemStatus;
  prepTime?: string;
  calories?: string;
  avgRating?: number;
  reviewCount?: number;
  createdAt: string;
}

export interface Order {
  id: string;
  itemId: string;
  itemName: string;
  itemImage: string;
  itemPrice: number;
  vendorId: string;
  vendorName: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  deliveryDate: string;
  deliveryAddress: string;
  message: string;
  paymentMethod?: OrderPaymentMethod;
  paymentAccount?: string;
  status: OrderStatus;
  createdAt: string;
}

export interface Transaction {
  id: string;
  vendorId: string;
  vendorName: string;
  plan: SubscriptionPlan;
  amount: number;
  currency: string;
  paymentMethod?: PaymentMethod;
  paymentAccount?: string;
  stripeSessionId: string;
  stripeSubscriptionId: string;
  status: 'succeeded' | 'failed' | 'cancelled';
  createdAt: string;
}

export interface Review {
  id: string;
  itemId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface LocalShopSpot {
  id: string;
  area: string;
  city: string;
  shopName: string;
  address: string;
  hoursWeek: string;
  hoursWeekend: string;
  phone: string;
  deliveryEta: string;
  mapLabel: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}
