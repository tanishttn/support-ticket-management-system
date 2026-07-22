import type { Response } from "express";
import { ServiceError } from "./serviceError";

export const sendSuccess = <T>(
  res: Response,
  statusCode: number,
  data: T,
): Response => {
  return res.status(statusCode).json({
    success: true,
    data,
  });
};

export const sendPaginatedSuccess = <T>(
  res: Response,
  statusCode: number,
  items: T[],
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  },
): Response => {
  return res.status(statusCode).json({
    success: true,
    data: items,
    pagination,
  });
};

export const sendError = (
  res: Response,
  statusCode: number,
  message: string,
  errors: string[] = [],
): Response => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
};

export const handleServiceError = (error: unknown, res: Response): Response => {
  if (error instanceof ServiceError) {
    return sendError(res, error.statusCode, error.message, error.errors);
  }

  return sendError(res, 500, "Internal server error");
};
