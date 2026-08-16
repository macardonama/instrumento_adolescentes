import { Router } from "express";
import { authenticateJWT, authorizeRoles } from "../../middlewares/auth.js";
import { populationController, routesController, securityController } from "./dashboard.controller.js";

export const dashboardRouter = Router();
dashboardRouter.use(authenticateJWT);
dashboardRouter.get("/poblacional", authorizeRoles("ADMIN", "SECRETARIA_SALUD", "RESPONSABLE_INSTITUCIONAL"), populationController);
dashboardRouter.get("/seguridad", authorizeRoles("ADMIN", "SECRETARIA_SALUD", "RESPONSABLE_INSTITUCIONAL", "PROFESIONAL_SEGURIDAD"), securityController);
dashboardRouter.get("/rutas", authorizeRoles("ADMIN", "SECRETARIA_SALUD", "RESPONSABLE_INSTITUCIONAL", "PROFESIONAL_SEGURIDAD"), routesController);
