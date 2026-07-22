import type { TicketStatus, TicketStatusInput } from "../api/types";

export const ALLOWED_STATUS_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  Open: ["In Progress", "Cancelled"],
  "In Progress": ["Resolved", "Cancelled"],
  Resolved: ["Closed"],
  Closed: [],
  Cancelled: [],
};

export const STATUS_TO_INPUT: Record<TicketStatus, TicketStatusInput> = {
  Open: "OPEN",
  "In Progress": "IN_PROGRESS",
  Resolved: "RESOLVED",
  Closed: "CLOSED",
  Cancelled: "CANCELLED",
};

export function getNextStatuses(status: TicketStatus): TicketStatus[] {
  return ALLOWED_STATUS_TRANSITIONS[status] ?? [];
}
