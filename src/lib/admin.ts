export const SUPER_ADMIN_EMAIL = "kanakomomohamed05@gmail.com";

export interface AdminUserSummary {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
  isAdmin: boolean;
  isSuperAdmin: boolean;
}
