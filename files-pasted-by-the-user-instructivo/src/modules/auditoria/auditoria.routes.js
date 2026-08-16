import { Router } from "express";
import { authenticateJWT, authorizeRoles } from "../../middlewares/auth.js";
import { getController, listController } from "./auditoria.controller.js";

export const auditoriaRouter = Router();
auditoriaRouter.use(authenticateJWT, authorizeRoles("ADMIN"));
auditoriaRouter.get("/", listController);
auditoriaRouter.get("/:id", getController);
