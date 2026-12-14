import type { Session, User } from '@supabase/supabase-js';

export type UserRole = 'customer' | 'brand' | 'admin';

export type BrandStatus = 'pending' | 'approved' | 'suspended' | 'rejected';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  role: UserRole;
  accountStatus?: 'active' | 'suspended';
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BrandSummary {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  status: BrandStatus;
  logoUrl: string | null;
}

export interface CustomerAddress {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  houseFlat: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pinCode: string;
  country: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerAddressInput {
  fullName: string;
  phone: string;
  houseFlat: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pinCode: string;
  country: string;
  isDefault: boolean;
}

export interface CustomerOrderSummary {
  id: string;
  orderNumber: string;
  orderDate: string;
  productsSummary: string;
  totalInr: number;
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
  fulfilmentStatus: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
}

export interface AuthState {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  brand: BrandSummary | null;
  hasPendingBrandApplication: boolean;
  sessionExpired: boolean;
  isLoading: boolean;
  isConfigured: boolean;
  error: string | null;
}

export interface SignInCredentials {
  email: string;
  password: string;
}

export interface SignUpCredentials {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}
