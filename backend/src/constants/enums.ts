import { TICKET_STATUSES as SHARED_TICKET_STATUSES } from "../../../shared/statusTransitions";

export const USER_ROLES = ["Admin", "Support", "User"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const TICKET_PRIORITIES = ["Low", "Medium", "High"] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export const TICKET_STATUSES = SHARED_TICKET_STATUSES;
export type TicketStatus = (typeof TICKET_STATUSES)[number];
