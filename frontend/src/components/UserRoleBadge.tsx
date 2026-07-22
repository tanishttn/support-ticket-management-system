import type { UserRole } from "../api/userApi";

type UserRoleBadgeProps = {
  role: UserRole;
};

const ROLE_CLASS: Record<UserRole, string> = {
  Admin: "role-badge role-admin",
  Support: "role-badge role-support",
  User: "role-badge role-user",
};

export function UserRoleBadge({ role }: UserRoleBadgeProps) {
  return <span className={ROLE_CLASS[role]}>{role}</span>;
}
