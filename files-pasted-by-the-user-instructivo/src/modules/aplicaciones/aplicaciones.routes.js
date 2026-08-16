import { Router } from "express";
import { authenticateJWT, authorizeRoles } from "../../middlewares/auth.js";
import { createController, getController, listController } from "./aplicaciones.controller.js";

export const aplicacionesRouter = Router();
aplicacionesRouter.use(authenticateJWT);
aplicacionesRouter.post("/", authorizeRoles("ADMIN", "RESPONSABLE_INSTITUCIONAL"), createController);
aplicacionesRouter.get("/", authorizeRoles("ADMIN", "SECRETARIA_SALUD", "RESPONSABLE_INSTITUCIONAL"), listController);
aplicacionesRouter.get("/:id", authorizeRoles("ADMIN", "SECRETARIA_SALUD", "RESPONSABLE_INSTITUCIONAL"), getController);
