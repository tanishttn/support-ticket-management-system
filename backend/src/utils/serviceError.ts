import mongoose from "mongoose";

export class ServiceError extends Error {
  readonly statusCode: number;
  readonly errors: string[];

  constructor(message: string, statusCode = 500, errors: string[] = []) {
    super(message);
    this.name = "ServiceError";
    this.statusCode = statusCode;
    this.errors = errors;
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
    const field = Object.keys(mongoError.keyPattern ?? {})[0] ?? "field";
    throw new ServiceError("Duplicate value", 400, [
      `A record with this ${field} already exists`,
    ]);
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(error.errors).map((err) => err.message);
    throw new ServiceError("Validation failed", 400, errors);
  }

  if (error instanceof mongoose.Error.CastError) {
    throw new ServiceError(`Invalid ${error.path}`, 400, [
      `Invalid value for ${error.path}`,
    ]);
  }

  throw new ServiceError("Database operation failed", 500);
};

export const assertValidObjectId = (id: string, fieldName = "id"): void => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ServiceError(`Invalid ${fieldName}`, 400, [
      `${fieldName} must be a valid identifier`,
    ]);
  }
};
