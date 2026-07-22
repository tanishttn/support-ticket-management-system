import type { Request, Response } from "express";

export const notFoundHandler = (req: Request, res: Response): Response => {
  return res.status(404).json({
    success: false,
    message: "Route not found",
    errors: [`Cannot ${req.method} ${req.originalUrl}`],
  });
};
