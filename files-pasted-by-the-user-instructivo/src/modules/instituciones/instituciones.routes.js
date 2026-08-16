import { Router } from "express";
import { authenticateJWT, authorizeRoles } from "../../middlewares/auth.js";
import { createController, getController, listController, updateController } from "./instituciones.controller.js";

export const institucionesRouter = Router();
institucionesRouter.use(authenticateJWT);
institucionesRouter.get("/", authorizeRoles("ADMIN", "SECRETARIA_SALUD", "RESPONSABLE_INSTITUCIONAL"), listController);
institucionesRouter.get("/:id", authorizeRoles("ADMIN", "SECRETARIA_SALUD", "RESPONSABLE_INSTITUCIONAL"), getController);
institucionesRouter.post("/", authorizeRoles("ADMIN"), createController);
institucionesRouter.patch("/:id", authorizeRoles("ADMIN"), updateController);
