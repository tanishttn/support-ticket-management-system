import { type FormEvent, useEffect, useState } from "react";
import type { TicketPriorityInput } from "../api/ticketApi";
import type { User } from "../api/userApi";
import {
  mergeFieldErrors,
  PRIORITY_OPTIONS,
  validateTicketFields,
} from "../utils/validation";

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
  error?: string | null;
  fieldErrors?: Partial<Record<keyof TicketEditFormValues, string>>;
  onSubmit: (values: TicketEditFormValues) => Promise<void>;
  onCancel: () => void;
};

export function TicketEditForm({
  initialValues,
  users,
  submitting = false,
  error = null,
  fieldErrors: apiFieldErrors = {},
  onSubmit,
  onCancel,
}: TicketEditFormProps) {
  const [values, setValues] = useState<TicketEditFormValues>(initialValues);
  const [clientFieldErrors, setClientFieldErrors] = useState<
    Partial<Record<keyof TicketEditFormValues, string>>
  >({});
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setValues(initialValues);
  }, [initialValues]);

  const displayedFieldErrors = mergeFieldErrors<keyof TicketEditFormValues>(
    apiFieldErrors,
    clientFieldErrors,
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const validationErrors = validateTicketFields(values);
    if (Object.keys(validationErrors).length > 0) {
      setClientFieldErrors(validationErrors);
      setFormError("Please fix the highlighted fields.");
      return;
    }

    setClientFieldErrors({});
    setFormError(null);
    await onSubmit(values);
  };

  const updateField = <K extends keyof TicketEditFormValues>(
    field: K,
    value: TicketEditFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [field]: value }));
    setClientFieldErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
  };

  const displayedError = error ?? formError;

  return (
    <form className="ticket-form" onSubmit={handleSubmit} noValidate>
      {displayedError ? (
        <p className="state-message error" role="alert">
          {displayedError}
        </p>
      ) : null}

      <div className="form-field">
        <label htmlFor="edit-title">Title</label>
        <input
          id="edit-title"
          type="text"
          value={values.title}
          onChange={(event) => updateField("title", event.target.value)}
          maxLength={200}
          required
          disabled={submitting}
          aria-invalid={Boolean(displayedFieldErrors.title)}
        />
        {displayedFieldErrors.title ? (
          <p className="field-error">{displayedFieldErrors.title}</p>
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
          disabled={submitting}
          aria-invalid={Boolean(displayedFieldErrors.description)}
        />
        {displayedFieldErrors.description ? (
          <p className="field-error">{displayedFieldErrors.description}</p>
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
          disabled={submitting}
          aria-invalid={Boolean(displayedFieldErrors.priority)}
        >
          {PRIORITY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {displayedFieldErrors.priority ? (
          <p className="field-error">{displayedFieldErrors.priority}</p>
        ) : null}
      </div>

      <div className="form-field">
        <label htmlFor="edit-assignedTo">Assignee</label>
        <select
          id="edit-assignedTo"
          value={values.assignedTo}
          onChange={(event) => updateField("assignedTo", event.target.value)}
          disabled={submitting}
          aria-invalid={Boolean(displayedFieldErrors.assignedTo)}
        >
          <option value="">Unassigned</option>
          {users.map((user) => (
            <option key={user._id} value={user._id}>
              {user.name} ({user.role})
            </option>
          ))}
        </select>
        {displayedFieldErrors.assignedTo ? (
          <p className="field-error">{displayedFieldErrors.assignedTo}</p>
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
