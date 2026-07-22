import type { UserRole, UserRoleInput } from "../api/types";

export const ROLE_TO_INPUT: Record<UserRole, UserRoleInput> = {
  Admin: "ADMIN",
  Support: "SUPPORT",
  User: "USER",
};

export const ROLE_OPTIONS: { value: UserRoleInput; label: string }[] = [
  { value: "ADMIN", label: "Admin" },
  { value: "SUPPORT", label: "Support" },
  { value: "USER", label: "User" },
];
