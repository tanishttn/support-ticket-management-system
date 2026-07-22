import { type FormEvent, useEffect, useState } from "react";
import type { TicketPriorityInput } from "../api/ticketApi";
import type { User } from "../api/userApi";

export type TicketEditFormValues = {
  title: string;
  description: string;
  priority: TicketPriorityInput;
  assignedTo: string;
};

type TicketEditFormProps = {
  initialValues: TicketEditFormValues;
  users: User[];
  submitting?: boolean;
  fieldErrors?: Partial<Record<keyof TicketEditFormValues, string>>;
  onSubmit: (values: TicketEditFormValues) => Promise<void>;
  onCancel: () => void;
};

const PRIORITY_OPTIONS: { value: TicketPriorityInput; label: string }[] = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
];

export function TicketEditForm({
  initialValues,
  users,
  submitting = false,
  fieldErrors = {},
  onSubmit,
  onCancel,
}: TicketEditFormProps) {
  const [values, setValues] = useState<TicketEditFormValues>(initialValues);

  useEffect(() => {
    setValues(initialValues);
  }, [initialValues]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onSubmit(values);
  };

  const updateField = <K extends keyof TicketEditFormValues>(
    field: K,
    value: TicketEditFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  return (
    <form className="ticket-form" onSubmit={handleSubmit}>
      <div className="form-field">
        <label htmlFor="edit-title">Title</label>
        <input
          id="edit-title"
          type="text"
          value={values.title}
          onChange={(event) => updateField("title", event.target.value)}
          required
          minLength={5}
          maxLength={200}
        />
        {fieldErrors.title ? (
          <p className="field-error">{fieldErrors.title}</p>
        ) : null}
      </div>

      <div className="form-field">
        <label htmlFor="edit-description">Description</label>
        <textarea
          id="edit-description"
          value={values.description}
          onChange={(event) => updateField("description", event.target.value)}
          required
          rows={5}
          maxLength={5000}
        />
        {fieldErrors.description ? (
          <p className="field-error">{fieldErrors.description}</p>
        ) : null}
      </div>

      <div className="form-field">
        <label htmlFor="edit-priority">Priority</label>
        <select
          id="edit-priority"
          value={values.priority}
          onChange={(event) =>
            updateField("priority", event.target.value as TicketPriorityInput)
          }
        >
          {PRIORITY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {fieldErrors.priority ? (
          <p className="field-error">{fieldErrors.priority}</p>
        ) : null}
      </div>

      <div className="form-field">
        <label htmlFor="edit-assignedTo">Assignee</label>
        <select
          id="edit-assignedTo"
          value={values.assignedTo}
          onChange={(event) => updateField("assignedTo", event.target.value)}
        >
          <option value="">Unassigned</option>
          {users.map((user) => (
            <option key={user._id} value={user._id}>
              {user.name} ({user.role})
            </option>
          ))}
        </select>
        {fieldErrors.assignedTo ? (
          <p className="field-error">{fieldErrors.assignedTo}</p>
        ) : null}
      </div>

      <div className="form-actions">
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? "Saving..." : "Update Ticket"}
        </button>
      </div>
    </form>
  );
}
