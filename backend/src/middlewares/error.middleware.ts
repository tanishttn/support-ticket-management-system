import type { NextFunction, Request, Response } from "express";
import { ServiceError } from "../utils/serviceError";

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): Response | void => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof ServiceError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      errors: error.errors,
    });
  }

  console.error("Unhandled error:", error);

  return res.status(500).json({
    success: false,
    message: "Internal server error",
    errors: [],
  });
};
