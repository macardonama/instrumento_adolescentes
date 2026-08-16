import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticateJWT } from "../../middlewares/auth.js";
import { loginController, meController } from "./auth.controller.js";

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: { code: "LOGIN_RATE_LIMIT", message: "Demasiados intentos de acceso" } },
});

export const authRouter = Router();
authRouter.post("/login", loginLimiter, loginController);
authRouter.get("/me", authenticateJWT, meController);
