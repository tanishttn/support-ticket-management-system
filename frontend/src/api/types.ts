export type UserRole = "Admin" | "Support" | "User";
export type UserRoleInput = "ADMIN" | "SUPPORT" | "USER";

export type UserSummary = {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
};

export type TicketPriority = "Low" | "Medium" | "High";
export type TicketPriorityInput = "LOW" | "MEDIUM" | "HIGH";

export type TicketStatus =
  | "Open"
  | "In Progress"
  | "Resolved"
  | "Closed"
  | "Cancelled";

export type TicketStatusInput =
  | "OPEN"
  | "IN_PROGRESS"
  | "RESOLVED"
  | "CLOSED"
  | "CANCELLED";

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type PaginatedResult<T> = {
  items: T[];
  pagination: PaginationMeta;
};

export type PaginationParams = {
  page?: number;
  limit?: number;
};
