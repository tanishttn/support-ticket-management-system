import { ServiceError } from "./serviceError";

export const sendSuccess = (res, statusCode, data) => {
  res.status(statusCode).json({
    success: true,
    data,
  });
};

export const sendError = (res, statusCode, message, errors = []) => {
  res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
};

export const handleServiceError = (error, res) => {
  if (error instanceof ServiceError) {
    return sendError(res, error.statusCode, error.message, error.errors);
  }

  return sendError(res, 500, "Internal server error");
};
