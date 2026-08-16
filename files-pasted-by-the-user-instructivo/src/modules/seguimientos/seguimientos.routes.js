import { Router } from "express";
import { authenticateJWT, authorizeRoles } from "../../middlewares/auth.js";
import { cancelController, completeController, getController, overdueController } from "./seguimientos.controller.js";

export const seguimientosRouter = Router();
seguimientosRouter.use(authenticateJWT);
seguimientosRouter.get("/vencidos", authorizeRoles("ADMIN", "SECRETARIA_SALUD", "RESPONSABLE_INSTITUCIONAL", "PROFESIONAL_SEGURIDAD"), overdueController);
seguimientosRouter.get("/:id", authorizeRoles("ADMIN", "SECRETARIA_SALUD", "RESPONSABLE_INSTITUCIONAL", "PROFESIONAL_SEGURIDAD"), getController);
seguimientosRouter.patch("/:id/realizar", authorizeRoles("ADMIN", "RESPONSABLE_INSTITUCIONAL", "PROFESIONAL_SEGURIDAD"), completeController);
seguimientosRouter.patch("/:id/cancelar", authorizeRoles("ADMIN", "RESPONSABLE_INSTITUCIONAL", "PROFESIONAL_SEGURIDAD"), cancelController);
