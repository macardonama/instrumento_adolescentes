import { Router } from "express";
import { authenticateJWT, authorizeRoles } from "../../middlewares/auth.js";
import { assumeController, getController, listController } from "./alertas.controller.js";
import { valoracionesSeguridadRouter } from "../valoracionesSeguridad/valoracionesSeguridad.routes.js";

export const alertasRouter = Router();
alertasRouter.use(authenticateJWT);
alertasRouter.get("/", authorizeRoles("ADMIN", "SECRETARIA_SALUD", "RESPONSABLE_INSTITUCIONAL", "PROFESIONAL_SEGURIDAD"), listController);
alertasRouter.get("/:id", authorizeRoles("ADMIN", "SECRETARIA_SALUD", "RESPONSABLE_INSTITUCIONAL", "PROFESIONAL_SEGURIDAD"), getController);
alertasRouter.post("/:id/asumir", authorizeRoles("ADMIN", "PROFESIONAL_SEGURIDAD"), assumeController);
alertasRouter.use("/:id/valoracion", valoracionesSeguridadRouter);
