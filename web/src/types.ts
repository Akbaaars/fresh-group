export type Screen =
  'home' | 'search' | 'belanja' | 'promo' | 'orders' | 'account' | 'checkout' | 'product';

export type Fulfillment = 'delivery' | 'pickup';

export type Role = 'customer' | 'admin' | 'courier' | 'owner';

export type Sheet =
  | 'branch'
  | 'member'
  | 'address'
  | 'roles'
  | 'adminBranch'
  | 'login'
  | 'scan'
  | 'favorites'
  | 'notices'
  | 'profile'
  | 'vouchers'
  | 'points'
  | 'orderDetail'
  | null;
