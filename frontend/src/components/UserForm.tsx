import { type FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ApiError, type FieldValidationError } from "../api/client";
import type { User, UserRoleInput } from "../api/userApi";
import { ROLE_OPTIONS } from "../utils/userRole";

export type UserFormValues = {
  name: string;
  email: string;
  role: UserRoleInput;
};

type UserFormProps = {
  initialValues?: UserFormValues;
  submitLabel?: string;
  loading?: boolean;
  onSubmit: (values: UserFormValues) => Promise<User>;
  onCancel?: () => void;
  onSuccess?: (user: User) => void;
};

type FieldErrors = Partial<Record<keyof UserFormValues, string>>;

const defaultValues: UserFormValues = {
  name: "",
  email: "",
  role: "USER",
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

    mapped[fieldError.field as keyof UserFormValues] = fieldError.message;
  }

  return mapped;
}

function validateForm(values: UserFormValues): FieldErrors {
  const errors: FieldErrors = {};
  const name = values.name.trim();
  const email = values.email.trim();

  if (!name) {
    errors.name = "Name is required";
  } else if (name.length > 100) {
    errors.name = "Name must be at most 100 characters";
  }

  if (!email) {
    errors.email = "Email is required";
  } else if (!/^\S+@\S+\.\S+$/.test(email)) {
    errors.email = "Email must be valid";
  }

  if (!values.role) {
    errors.role = "Role is required";
  }

  return errors;
}

export function UserForm({
  initialValues = defaultValues,
  submitLabel = "Save User",
  loading = false,
  onSubmit,
  onCancel,
  onSuccess,
}: UserFormProps) {
  const navigate = useNavigate();
  const [values, setValues] = useState<UserFormValues>(initialValues);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    setValues(initialValues);
  }, [initialValues]);

  const updateField = <K extends keyof UserFormValues>(
    field: K,
    value: UserFormValues[K],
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

    navigate("/users");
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

    setSubmitting(true);
    setFormError(null);
    setSuccessMessage(null);
    setFieldErrors({});

    try {
      const user = await onSubmit({
        name: values.name.trim(),
        email: values.email.trim(),
        role: values.role,
      });

      setSuccessMessage("User saved successfully.");

      if (onSuccess) {
        onSuccess(user);
      }
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        setFieldErrors(mapApiFieldErrors(error.errors));
      } else {
        setFormError("Failed to save user.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isDisabled = loading || submitting;

  return (
    <form className="ticket-form" onSubmit={handleSubmit} noValidate>
      {successMessage ? (
        <p className="state-message success" role="status">
          {successMessage}
        </p>
      ) : null}

      {formError ? (
        <p className="state-message error" role="alert">
          {formError}
        </p>
      ) : null}

      <div className="form-field">
        <label htmlFor="user-name">Name</label>
        <input
          id="user-name"
          type="text"
          value={values.name}
          onChange={(event) => updateField("name", event.target.value)}
          maxLength={100}
          required
          disabled={isDisabled}
          aria-invalid={Boolean(fieldErrors.name)}
        />
        {fieldErrors.name ? (
          <p className="field-error">{fieldErrors.name}</p>
        ) : null}
      </div>

      <div className="form-field">
        <label htmlFor="user-email">Email</label>
        <input
          id="user-email"
          type="email"
          value={values.email}
          onChange={(event) => updateField("email", event.target.value)}
          required
          disabled={isDisabled}
          aria-invalid={Boolean(fieldErrors.email)}
        />
        {fieldErrors.email ? (
          <p className="field-error">{fieldErrors.email}</p>
        ) : null}
      </div>

      <div className="form-field">
        <label htmlFor="user-role">Role</label>
        <select
          id="user-role"
          value={values.role}
          onChange={(event) =>
            updateField("role", event.target.value as UserRoleInput)
          }
          required
          disabled={isDisabled}
          aria-invalid={Boolean(fieldErrors.role)}
        >
          {ROLE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {fieldErrors.role ? (
          <p className="field-error">{fieldErrors.role}</p>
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
          {submitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
