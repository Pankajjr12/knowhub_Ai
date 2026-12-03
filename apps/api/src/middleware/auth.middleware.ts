
import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface AuthRequest extends Request {
  userId?: string;
}

export const authenticate = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        message: "Access token missing",
      });
    }

    const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET;

    if (!ACCESS_SECRET) {
      throw new Error("JWT_ACCESS_SECRET is missing");
    }

    const decoded = jwt.verify(token, ACCESS_SECRET, {
      algorithms: ["HS256"],
    });

    if (typeof decoded === "string" || !decoded.sub) {
      return res.status(401).json({
        message: "Invalid access token",
      });
    }

    req.userId = decoded.sub;

    next();
  } catch (error) {
    if (
      error instanceof jwt.TokenExpiredError ||
      error instanceof jwt.JsonWebTokenError
    ) {
      return res.status(401).json({
        message: "Invalid or expired access token",
      });
    }

    next(error);
  }
};
