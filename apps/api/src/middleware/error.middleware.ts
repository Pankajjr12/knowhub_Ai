import type { Request, Response, NextFunction } from "express";
import multer from "multer";

interface ApiError extends Error {
  status?: number;
  statusCode?: number;
}

export const errorHandler = (
  error: ApiError,
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  if (res.headersSent) {
    return next(error);
  }

  // Handle file upload errors
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "File size exceeds the 10 MB limit.",
      });
    }

    return res.status(400).json({
      success: false,
      message: "File upload failed. Please check the uploaded file.",
    });
  }

  const statusCode = error.statusCode || error.status || 500;

  // Do not expose internal server error details
  const message =
    statusCode >= 500
      ? "Internal server error. Please try again later."
      : error.message || "Request failed.";

  if (statusCode >= 500) {
    console.error("API Error:", error);
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
};