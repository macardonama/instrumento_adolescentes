import { Router } from "express";
import { authenticateJWT, authorizeRoles } from "../../middlewares/auth.js";
import { createController, getController, listController, updateController } from "./usuarios.controller.js";

export const usuariosRouter = Router();
usuariosRouter.use(authenticateJWT, authorizeRoles("ADMIN"));
usuariosRouter.get("/", listController);
usuariosRouter.get("/:id", getController);
usuariosRouter.post("/", createController);
usuariosRouter.patch("/:id", updateController);
