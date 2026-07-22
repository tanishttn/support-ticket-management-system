import type { TicketStatus } from "../api/ticketApi";

type StatusBadgeProps = {
  status: TicketStatus;
};

const STATUS_CLASS: Record<TicketStatus, string> = {
  Open: "status-badge status-open",
  "In Progress": "status-badge status-in-progress",
  Resolved: "status-badge status-resolved",
  Closed: "status-badge status-closed",
  Cancelled: "status-badge status-cancelled",
};

export function StatusBadge({ status }: StatusBadgeProps) {
  return <span className={STATUS_CLASS[status]}>{status}</span>;
}
