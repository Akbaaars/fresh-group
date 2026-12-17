export type Screen =
  'home' | 'search' | 'belanja' | 'promo' | 'orders' | 'account' | 'checkout' | 'product' | 'chat';

export type Fulfillment = 'delivery' | 'pickup';

export type Role = 'customer' | 'admin' | 'hq' | 'courier';

export type Sheet =
  | 'branch'
  | 'stores'
  | 'member'
  | 'address'
  | 'roles'
  | 'adminBranch'
  | 'login'
  | 'scan'
  | 'favorites'
  | 'notices'
  | 'profile'
  | 'settings'
  | 'vouchers'
  | 'points'
  | 'membership'
  | 'missions'
  | 'orderDetail'
  | 'help'
  | null;
