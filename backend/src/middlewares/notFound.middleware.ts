import type { Request, Response } from "express";
import { fieldError } from "../types/apiErrors";

export const notFoundHandler = (req: Request, res: Response): Response => {
  return res.status(404).json({
    success: false,
    message: "Route not found",
    errors: [
      fieldError("unknown", `Cannot ${req.method} ${req.originalUrl}`),
    ],
  });
};
