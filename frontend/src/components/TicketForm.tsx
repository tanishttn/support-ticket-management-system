import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ApiError, type FieldValidationError } from "../api/client";
import type { Ticket, TicketPriorityInput } from "../api/ticketApi";
import { useCreateTicket } from "../hooks/useCreateTicket";

export type TicketFormValues = {
  title: string;
  description: string;
  priority: TicketPriorityInput;
};

type TicketFormProps = {
  onCancel?: () => void;
  onSuccess?: (ticket: Ticket) => void;
};

type FieldErrors = Partial<Record<keyof TicketFormValues, string>>;

const PRIORITY_OPTIONS: { value: TicketPriorityInput; label: string }[] = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
];

const defaultValues: TicketFormValues = {
  title: "",
  description: "",
  priority: "MEDIUM",
};

function mapApiFieldErrors(errors: ApiError["errors"]): FieldErrors {
  const mapped: FieldErrors = {};

  for (const error of errors) {
    if (typeof error === "string") {
      continue;
    }

    const fieldError = error as FieldValidationError;
    if (fieldError.field in mapped) {
      continue;
    }

    mapped[fieldError.field as keyof TicketFormValues] = fieldError.message;
  }

  return mapped;
}

function validateForm(values: TicketFormValues): FieldErrors {
  const errors: FieldErrors = {};
  const title = values.title.trim();
  const description = values.description.trim();

  if (!title) {
    errors.title = "Title is required";
  } else if (title.length < 5) {
    errors.title = "Title must be at least 5 characters";
  } else if (title.length > 200) {
    errors.title = "Title must be at most 200 characters";
  }

  if (!description) {
    errors.description = "Description is required";
  } else if (description.length > 5000) {
    errors.description = "Description must be at most 5000 characters";
  }

  if (!values.priority) {
    errors.priority = "Priority is required";
  }

  return errors;
}

export function TicketForm({ onCancel, onSuccess }: TicketFormProps) {
  const navigate = useNavigate();
  const { createTicket, loading: loadingCreator, error: creatorError } =
    useCreateTicket();

  const [values, setValues] = useState<TicketFormValues>(defaultValues);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const updateField = <K extends keyof TicketFormValues>(
    field: K,
    value: TicketFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setSuccessMessage(null);
    setFormError(null);
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
      return;
    }

    navigate("/tickets");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const validationErrors = validateForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setFormError("Please fix the highlighted fields.");
      setSuccessMessage(null);
      return;
    }

    if (creatorError) {
      setFormError(creatorError);
      setSuccessMessage(null);
      return;
    }

    setSubmitting(true);
    setFormError(null);
    setSuccessMessage(null);
    setFieldErrors({});

    try {
      const ticket = await createTicket({
        title: values.title.trim(),
        description: values.description.trim(),
        priority: values.priority,
      });

      setSuccessMessage("Ticket created successfully.");

      if (onSuccess) {
        onSuccess(ticket);
        return;
      }

      navigate(`/tickets/${ticket._id}`);
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        setFieldErrors(mapApiFieldErrors(error.errors));
      } else {
        setFormError("Failed to create ticket.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isDisabled = loadingCreator || submitting;

  return (
    <form className="ticket-form" onSubmit={handleSubmit} noValidate>
      {loadingCreator ? (
        <p className="state-message" role="status" aria-live="polite">
          Preparing form...
        </p>
      ) : null}

      {successMessage ? (
        <p className="state-message success" role="status">
          {successMessage}
        </p>
      ) : null}

      {creatorError ? (
        <p className="state-message error" role="alert">
          {creatorError}
        </p>
      ) : null}

      {formError ? (
        <p className="state-message error" role="alert">
          {formError}
        </p>
      ) : null}

      <div className="form-field">
        <label htmlFor="title">Title</label>
        <input
          id="title"
          type="text"
          value={values.title}
          onChange={(event) => updateField("title", event.target.value)}
          maxLength={200}
          required
          disabled={isDisabled}
          aria-invalid={Boolean(fieldErrors.title)}
        />
        {fieldErrors.title ? (
          <p className="field-error">{fieldErrors.title}</p>
        ) : null}
      </div>

      <div className="form-field">
        <label htmlFor="description">Description</label>
        <textarea
          id="description"
          value={values.description}
          onChange={(event) => updateField("description", event.target.value)}
          rows={5}
          maxLength={5000}
          required
          disabled={isDisabled}
          aria-invalid={Boolean(fieldErrors.description)}
        />
        {fieldErrors.description ? (
          <p className="field-error">{fieldErrors.description}</p>
        ) : null}
      </div>

      <div className="form-field">
        <label htmlFor="priority">Priority</label>
        <select
          id="priority"
          value={values.priority}
          onChange={(event) =>
            updateField("priority", event.target.value as TicketPriorityInput)
          }
          required
          disabled={isDisabled}
          aria-invalid={Boolean(fieldErrors.priority)}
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

      <div className="form-actions">
        <button
          type="button"
          className="btn-secondary"
          onClick={handleCancel}
          disabled={submitting}
        >
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={isDisabled}>
          {submitting ? "Creating..." : "Create Ticket"}
        </button>
      </div>
    </form>
  );
}
