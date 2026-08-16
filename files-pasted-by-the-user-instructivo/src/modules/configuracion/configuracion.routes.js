import { Router } from "express";
import { authenticateJWT, authorizeRoles } from "../../middlewares/auth.js";
import { createController, getController, listController, updateController } from "./configuracion.controller.js";

export const configuracionRouter = Router();
configuracionRouter.use(authenticateJWT);
configuracionRouter.get("/", authorizeRoles("ADMIN", "SECRETARIA_SALUD"), listController);
configuracionRouter.get("/:id", authorizeRoles("ADMIN", "SECRETARIA_SALUD"), getController);
configuracionRouter.post("/", authorizeRoles("ADMIN"), createController);
configuracionRouter.patch("/:id", authorizeRoles("ADMIN"), updateController);
