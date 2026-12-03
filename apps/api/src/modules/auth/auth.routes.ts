
import { Router } from "express";

import {
  register,
  login,
  refresh,
  logout,
  me,
  updateProfile,
  changePassword,
} from "./auth.controller";
import { authRateLimiter } from "../../middleware/rate-limit.middleware";
import { authenticate } from "../../middleware/auth.middleware";

const router = Router();

router.post("/register", authRateLimiter, register);
router.post("/login", authRateLimiter, login);
router.post("/refresh", authRateLimiter, refresh);
router.post("/logout", logout);

router.get("/me", authenticate, me);
router.patch("/profile", authenticate, updateProfile);
router.patch("/change-password", authenticate, changePassword);

export default router;
