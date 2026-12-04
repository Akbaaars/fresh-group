export type UserRole = 'customer' | 'branch_admin' | 'courier' | 'owner';

export interface AuthUser {
  userId: string;
  role: UserRole;
  assignedBranchId: string | null;
}

export interface TokenClaims {
  sub: string;
  role: UserRole;
  assigned_branch_id: string | null;
}
