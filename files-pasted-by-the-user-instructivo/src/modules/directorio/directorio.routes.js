import { Router } from "express";
import { authenticateJWT, authorizeRoles } from "../../middlewares/auth.js";
import { createController, getController, listController, updateController } from "./directorio.controller.js";

export const directorioRouter = Router();
directorioRouter.use(authenticateJWT);
directorioRouter.get("/", authorizeRoles("ADMIN", "SECRETARIA_SALUD", "RESPONSABLE_INSTITUCIONAL", "PROFESIONAL_SEGURIDAD"), listController);
directorioRouter.get("/:id", authorizeRoles("ADMIN", "SECRETARIA_SALUD", "RESPONSABLE_INSTITUCIONAL", "PROFESIONAL_SEGURIDAD"), getController);
directorioRouter.post("/", authorizeRoles("ADMIN"), createController);
directorioRouter.patch("/:id", authorizeRoles("ADMIN"), updateController);
