import { Router } from "express";
import { authenticateJWT, authorizeRoles } from "../../middlewares/auth.js";
import { confirmController, getController } from "./remisiones.controller.js";

export const remisionesRouter = Router();
remisionesRouter.use(authenticateJWT);
remisionesRouter.get("/:id", authorizeRoles("ADMIN", "SECRETARIA_SALUD", "RESPONSABLE_INSTITUCIONAL", "PROFESIONAL_SEGURIDAD"), getController);
remisionesRouter.patch("/:id/confirmar-recepcion", authorizeRoles("ADMIN", "RESPONSABLE_INSTITUCIONAL", "PROFESIONAL_SEGURIDAD"), confirmController);
