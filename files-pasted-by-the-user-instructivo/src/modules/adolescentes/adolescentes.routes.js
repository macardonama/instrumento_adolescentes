import { Router } from "express";
import { authenticateJWT, authorizeRoles } from "../../middlewares/auth.js";
import { getController, listController } from "./adolescentes.controller.js";

export const adolescentesRouter = Router();
adolescentesRouter.use(authenticateJWT, authorizeRoles("ADMIN", "SECRETARIA_SALUD", "RESPONSABLE_INSTITUCIONAL"));
adolescentesRouter.get("/", listController);
adolescentesRouter.get("/:id", getController);
