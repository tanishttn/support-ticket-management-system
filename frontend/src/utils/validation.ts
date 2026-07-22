import type { ApiErrorDetail } from "../api/client";
import type { TicketPriorityInput } from "../api/ticketApi";
import {
  TICKET_DESCRIPTION_MAX_LENGTH,
  TICKET_TITLE_MAX_LENGTH,
  TICKET_TITLE_MIN_LENGTH,
} from "@shared/ticketValidation";

export const PRIORITY_OPTIONS: {
  value: TicketPriorityInput;
  label: string;
}[] = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
];

export type TicketFieldValues = {
  title: string;
  description: string;
  priority: TicketPriorityInput;
};

export type TicketFieldErrors = Partial<Record<keyof TicketFieldValues, string>>;

export function mapApiFieldErrors<T extends string>(
  errors: ApiErrorDetail[],
  allowedFields: readonly T[],
): Partial<Record<T, string>> {
  const mapped: Partial<Record<T, string>> = {};

  for (const error of errors) {
    if (typeof error !== "object") {
      continue;
    }

    if (!allowedFields.includes(error.field as T)) {
      continue;
    }

    if (mapped[error.field as T]) {
      continue;
    }

    mapped[error.field as T] = error.message;
  }

  return mapped;
}

export function getFieldErrorMessage(
  errors: ApiErrorDetail[],
  field: string,
): string | null {
  for (const error of errors) {
    if (typeof error === "object" && error.field === field) {
      return error.message;
    }
  }

  return null;
}

export function validateTicketFields(
  values: TicketFieldValues,
): TicketFieldErrors {
  const errors: TicketFieldErrors = {};
  const title = values.title.trim();
  const description = values.description.trim();

  if (!title) {
    errors.title = "Title is required";
  } else if (title.length < TICKET_TITLE_MIN_LENGTH) {
    errors.title = `Title must be at least ${TICKET_TITLE_MIN_LENGTH} characters`;
  } else if (title.length > TICKET_TITLE_MAX_LENGTH) {
    errors.title = `Title must be at most ${TICKET_TITLE_MAX_LENGTH} characters`;
  }

  if (!description) {
    errors.description = "Description is required";
  } else if (description.length > TICKET_DESCRIPTION_MAX_LENGTH) {
    errors.description = `Description must be at most ${TICKET_DESCRIPTION_MAX_LENGTH} characters`;
  }

  if (!values.priority) {
    errors.priority = "Priority is required";
  }

  return errors;
}

export function mergeFieldErrors<T extends string>(
  apiErrors: Partial<Record<T, string>>,
  clientErrors: Partial<Record<T, string>>,
): Partial<Record<T, string>> {
  return { ...clientErrors, ...apiErrors };
}
