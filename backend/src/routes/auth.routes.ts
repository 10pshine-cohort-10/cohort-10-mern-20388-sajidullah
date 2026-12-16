import { Router } from "express";
import {
  signup,
  login,
  logout,
  getMe,
  updatePassword,
} from "../controllers/auth.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { authLimiter } from "../middlewares/rateLimiter";

const router = Router();

router.post("/signup", authLimiter, signup);
router.post("/login", authLimiter, login);
router.post("/logout", authenticate, logout);
router.get("/me", authenticate, getMe);
router.put("/password", authenticate, authLimiter, updatePassword);

export default router;
