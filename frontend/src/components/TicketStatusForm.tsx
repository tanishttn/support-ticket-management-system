import { type FormEvent, useState } from "react";
import type { TicketStatus } from "../api/ticketApi";

type TicketStatusFormProps = {
  nextStatuses: TicketStatus[];
  submitting?: boolean;
  error?: string | null;
  onSubmit: (status: TicketStatus) => Promise<boolean>;
  onClearError?: () => void;
};

export function TicketStatusForm({
  nextStatuses,
  submitting = false,
  error = null,
  onSubmit,
  onClearError,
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

  const handleStatusChange = (value: TicketStatus | "") => {
    setSelectedStatus(value);
    onClearError?.();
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
            handleStatusChange(event.target.value as TicketStatus | "")
          }
          disabled={submitting}
          aria-invalid={Boolean(error)}
        >
          <option value="">Select status</option>
          {nextStatuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
        {error ? (
          <p className="field-error" role="alert">
            {error}
          </p>
        ) : null}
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
