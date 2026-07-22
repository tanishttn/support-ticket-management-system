import mongoose from "mongoose";
import {
  type FieldValidationError,
  fieldError,
  normalizeFieldErrors,
} from "../types/apiErrors";

export class ServiceError extends Error {
  readonly statusCode: number;
  readonly errors: FieldValidationError[];

  constructor(
    message: string,
    statusCode = 500,
    errors: Array<string | FieldValidationError> = [],
  ) {
    super(message);
    this.name = "ServiceError";
    this.statusCode = statusCode;
    this.errors = normalizeFieldErrors(errors);
  }
}

export const handleDatabaseError = (error: unknown): never => {
  if (error instanceof ServiceError) {
    throw error;
  }

  const mongoError = error as {
    code?: number;
    keyPattern?: Record<string, unknown>;
  };

  if (mongoError?.code === 11000) {
    const duplicateField =
      Object.keys(mongoError.keyPattern ?? {})[0] ?? "field";
    throw new ServiceError("Duplicate value", 400, [
      fieldError(
        duplicateField,
        `A record with this ${duplicateField} already exists`,
      ),
    ]);
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(error.errors).map((validationError) =>
      fieldError(validationError.path, validationError.message),
    );
    throw new ServiceError("Validation failed", 400, errors);
  }

  if (error instanceof mongoose.Error.CastError) {
    throw new ServiceError(`Invalid ${error.path}`, 400, [
      fieldError(String(error.path), `Invalid value for ${error.path}`),
    ]);
  }

  throw new ServiceError("Database operation failed", 500);
};

export const assertValidObjectId = (id: string, fieldName = "id"): void => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ServiceError(`Invalid ${fieldName}`, 400, [
      fieldError(fieldName, `${fieldName} must be a valid identifier`),
    ]);
  }
};
