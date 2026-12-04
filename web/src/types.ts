export type Screen = 'home' | 'search' | 'belanja' | 'promo' | 'orders' | 'account' | 'checkout';

export type Fulfillment = 'delivery' | 'pickup';

export type Role = 'customer' | 'admin' | 'owner';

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
