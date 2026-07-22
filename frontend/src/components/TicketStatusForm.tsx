import { type FormEvent, useState } from "react";
import type { TicketStatus } from "../api/ticketApi";

type TicketStatusFormProps = {
  nextStatuses: TicketStatus[];
  submitting?: boolean;
  error?: string | null;
  onSubmit: (status: TicketStatus) => Promise<boolean>;
};

export function TicketStatusForm({
  nextStatuses,
  submitting = false,
  error = null,
  onSubmit,
}: TicketStatusFormProps) {
  const [selectedStatus, setSelectedStatus] = useState<TicketStatus | "">("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedStatus) {
      return;
    }

    const updated = await onSubmit(selectedStatus);
    if (updated) {
      setSelectedStatus("");
    }
  };

  if (nextStatuses.length === 0) {
    return (
      <p className="state-message">No further status changes are allowed.</p>
    );
  }

  return (
    <form className="status-form" onSubmit={handleSubmit}>
      <div className="form-field">
        <label htmlFor="status">New status</label>
        <select
          id="status"
          value={selectedStatus}
          onChange={(event) =>
            setSelectedStatus(event.target.value as TicketStatus | "")
          }
          disabled={submitting}
        >
          <option value="">Select status</option>
          {nextStatuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
        {error ? <p className="field-error">{error}</p> : null}
      </div>

      <button
        type="submit"
        className="btn-primary"
        disabled={submitting || !selectedStatus}
      >
        {submitting ? "Updating..." : "Update Status"}
      </button>
    </form>
  );
}
