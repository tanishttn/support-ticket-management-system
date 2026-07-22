export type FieldValidationError = {
  field: string;
  message: string;
};

export function fieldError(
  field: string,
  message: string,
): FieldValidationError {
  return { field, message };
}

export function normalizeFieldErrors(
  errors: Array<string | FieldValidationError>,
): FieldValidationError[] {
  return errors.map((error) =>
    typeof error === "string" ? fieldError("unknown", error) : error,
  );
}
