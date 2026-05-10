/**
 * Order item model
 */
export interface OrderItem {
  productId: string;
  name: string;
  image?: string;
  price: number;
  quantity: number;
  status?: 'pending' | 'accepted' | 'cancelled';
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
}

export interface BankDetails {
  bankName: string;
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
}

/**
 * Order model
 */
export interface Order {
  _id: string;
  items: OrderItem[];
  total: number;
  userEmail?: string;
  userName?: string;
  paymentMethod?: 'cod' | 'online';
  paymentStatus?: 'paid' | 'unpaid';
  shippingAddress?: ShippingAddress;
  bankDetails?: BankDetails;
  createdAt?: string;
  updatedAt?: string;
  status?: 'pending' | 'accepted' | 'cancelled';
}

