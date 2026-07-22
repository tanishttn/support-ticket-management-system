import type { TicketStatus } from "../api/ticketApi";

type TicketFiltersProps = {
  search: string;
  status: TicketStatus | "";
  onSearchChange: (value: string) => void;
  onStatusChange: (value: TicketStatus | "") => void;
};

const STATUS_OPTIONS: { value: TicketStatus | ""; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "Open", label: "Open" },
  { value: "In Progress", label: "In Progress" },
  { value: "Resolved", label: "Resolved" },
  { value: "Closed", label: "Closed" },
  { value: "Cancelled", label: "Cancelled" },
];

export function TicketFilters({
  search,
  status,
  onSearchChange,
  onStatusChange,
}: TicketFiltersProps) {
  return (
    <div className="filters">
      <div className="form-field">
        <label htmlFor="ticket-search">Search</label>
        <input
          id="ticket-search"
          type="search"
          placeholder="Search by title or description"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </div>

      <div className="form-field">
        <label htmlFor="ticket-status-filter">Status</label>
        <select
          id="ticket-status-filter"
          value={status}
          onChange={(event) =>
            onStatusChange(event.target.value as TicketStatus | "")
          }
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.label} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
