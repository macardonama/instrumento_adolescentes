import { Router } from "express";
import { authenticateJWT, authorizeRoles } from "../../middlewares/auth.js";
import { actionController, closeController, getController } from "./proteccion.controller.js";

export const proteccionRouter = Router();
proteccionRouter.use(authenticateJWT);
proteccionRouter.get("/:id", authorizeRoles("ADMIN", "SECRETARIA_SALUD", "RESPONSABLE_INSTITUCIONAL", "PROFESIONAL_SEGURIDAD"), getController);
proteccionRouter.post("/:id/acciones", authorizeRoles("ADMIN", "RESPONSABLE_INSTITUCIONAL", "PROFESIONAL_SEGURIDAD"), actionController);
proteccionRouter.patch("/:id/cerrar", authorizeRoles("ADMIN", "RESPONSABLE_INSTITUCIONAL", "PROFESIONAL_SEGURIDAD"), closeController);
