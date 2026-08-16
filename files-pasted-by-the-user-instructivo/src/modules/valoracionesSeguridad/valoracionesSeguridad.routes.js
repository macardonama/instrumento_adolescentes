import { Router } from "express";
import { authenticateJWT, authorizeRoles } from "../../middlewares/auth.js";
import { createController } from "./valoracionesSeguridad.controller.js";

export const valoracionesSeguridadRouter = Router({ mergeParams: true });
valoracionesSeguridadRouter.post("/", authenticateJWT, authorizeRoles("ADMIN", "PROFESIONAL_SEGURIDAD"), createController);
