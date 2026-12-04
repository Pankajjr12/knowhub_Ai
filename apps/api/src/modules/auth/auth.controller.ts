
import type { CookieOptions, Request, Response } from "express";
import {
  registerUser,
  loginUser,
  refreshUserSession,
  logoutUser,
  getAuthenticatedUser,
  changeUserPassword,
  updateAuthenticatedUser,
} from "./auth.service";

import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
} from "./auth.validation";
import { AuthRequest } from "../../middleware/auth.middleware";



const isProduction = process.env.NODE_ENV === "production";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  path: "/api/auth",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

function setRefreshCookie(res: Response, token: string) {
  res.cookie("refreshToken", token, cookieOptions);
}

function clearRefreshCookie(res: Response) {
  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: isProduction,
    sameSite: cookieOptions.sameSite,
    path: "/api/auth",
  });
}

function sendAuthResponse(
  res: Response,
  result: {
    user: { id: string; name: string; email: string };
    accessToken: string;
    refreshToken: string;
  }
) {
  setRefreshCookie(res, result.refreshToken);

  return res.status(200).json({
    success: true,
    user: result.user,
    accessToken: result.accessToken,
  });
}

export async function register(
  req: Request,
  res: Response
) {
  try {
    const parsed = registerSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const result = await registerUser(parsed.data);

    return sendAuthResponse(res, result);
  } catch (error) {
    if (error instanceof Error &&
      error.message === "EMAIL_ALREADY_EXISTS") {
      return res.status(409).json({
        message: "An account with this email already exists",
      });
    }

    console.error(error);
    return res.status(500).json({
      message: "Registration failed",
    });
  }
}

export async function login(
  req: Request,
  res: Response
) {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const result = await loginUser(parsed.data);

    return sendAuthResponse(res, result);
  } catch (error) {
    if (error instanceof Error &&
      error.message === "INVALID_CREDENTIALS") {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    console.error(error);
    return res.status(500).json({
      message: "Login failed",
    });
  }
}

export async function refresh(
  req: Request,
  res: Response
) {
  try {
    const token = req.cookies?.refreshToken;

    if (!token) {
      return res.status(401).json({
        message: "Refresh token missing",
      });
    }

    const result = await refreshUserSession(token);

    return sendAuthResponse(res, result);
  } catch {
    clearRefreshCookie(res);

    return res.status(401).json({
      message: "Session expired. Please log in again.",
    });
  }
}

export async function logout(
  req: Request,
  res: Response
) {
  try {
    await logoutUser(req.cookies?.refreshToken);

    clearRefreshCookie(res);

    return res.json({
      success: true,
      message: "Logged out successfully",
    });
  } catch {
    return res.status(500).json({
      message: "Logout failed",
    });
  }
}

export async function me(
  req: AuthRequest,
  res: Response
) {
  try {
    if (!req.userId) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    const user = await getAuthenticatedUser(req.userId);

    if (!user) {
      return res.status(401).json({
        message: "User not found",
      });
    }

    return res.json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Get authenticated user error:", error);

    return res.status(500).json({
      message: "Unable to retrieve user",
    });
  }
}

// UPDATE PROFILE
export async function updateProfile(
  req: AuthRequest,
  res: Response
) {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const user = await updateAuthenticatedUser(
      req.userId!,
      parsed.data
    );

    return res.json({
      success: true,
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "EMAIL_ALREADY_EXISTS"
    ) {
      return res.status(409).json({
        message: "This email address is already in use",
      });
    }

    console.error(error);

    return res.status(500).json({
      message: "Unable to update profile",
    });
  }
}

// CHANGE PASSWORD
export async function changePassword(
  req: AuthRequest,
  res: Response
) {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    await changeUserPassword(
      req.userId!,
      parsed.data
    );

    clearRefreshCookie(res);

    return res.json({
      success: true,
      message: "Password changed successfully. Please log in again.",
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "INVALID_CURRENT_PASSWORD"
    ) {
      return res.status(400).json({
        message: "Current password is incorrect",
      });
    }

    if (
      error instanceof Error &&
      error.message === "USER_NOT_FOUND"
    ) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    console.error(error);

    return res.status(500).json({
      message: "Unable to change password",
    });
  }
}