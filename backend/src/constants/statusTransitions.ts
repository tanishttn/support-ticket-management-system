import type { TicketStatus } from "./enums";

export const ALLOWED_STATUS_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  Open: ["In Progress", "Cancelled"],
  "In Progress": ["Resolved", "Cancelled"],
  Resolved: ["Closed"],
  Closed: [],
  Cancelled: [],
};

export function getAllowedNextStatuses(status: TicketStatus): TicketStatus[] {
  return ALLOWED_STATUS_TRANSITIONS[status] ?? [];
}

export function isValidStatusTransition(
  fromStatus: TicketStatus,
  toStatus: TicketStatus,
): boolean {
  return getAllowedNextStatuses(fromStatus).includes(toStatus);
}
