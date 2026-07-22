export {
  ALLOWED_STATUS_TRANSITIONS,
  getAllowedNextStatuses as getNextStatuses,
} from "@shared/statusTransitions";

import type { TicketStatus, TicketStatusInput } from "../api/types";

export const STATUS_TO_INPUT: Record<TicketStatus, TicketStatusInput> = {
  Open: "OPEN",
  "In Progress": "IN_PROGRESS",
  Resolved: "RESOLVED",
  Closed: "CLOSED",
  Cancelled: "CANCELLED",
};
