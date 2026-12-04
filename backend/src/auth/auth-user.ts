export type UserRole = 'customer' | 'branch_admin' | 'hq_admin' | 'courier';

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
