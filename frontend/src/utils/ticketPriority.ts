import type { TicketPriority, TicketPriorityInput } from "../api/types";

export const PRIORITY_TO_INPUT: Record<TicketPriority, TicketPriorityInput> = {
  Low: "LOW",
  Medium: "MEDIUM",
  High: "HIGH",
};
