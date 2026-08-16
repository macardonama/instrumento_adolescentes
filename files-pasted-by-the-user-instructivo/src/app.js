import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middlewares/error-handler.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { adolescentesRouter } from "./modules/adolescentes/adolescentes.routes.js";
import { aplicacionesRouter } from "./modules/aplicaciones/aplicaciones.routes.js";
import { alertasRouter } from "./modules/alertas/alertas.routes.js";
import { casosRouter } from "./modules/casos/casos.routes.js";
import { remisionesRouter } from "./modules/remisiones/remisiones.routes.js";
import { seguimientosRouter } from "./modules/seguimientos/seguimientos.routes.js";
import { proteccionRouter } from "./modules/proteccion/proteccion.routes.js";
import { auditoriaRouter } from "./modules/auditoria/auditoria.routes.js";
import { dashboardRouter } from "./modules/dashboard/dashboard.routes.js";
import { configuracionRouter } from "./modules/configuracion/configuracion.routes.js";
import { directorioRouter } from "./modules/directorio/directorio.routes.js";
import { institucionesRouter } from "./modules/instituciones/instituciones.routes.js";
import { usuariosRouter } from "./modules/usuarios/usuarios.routes.js";

export const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || env.CORS_ORIGINS.includes(origin)) return callback(null, true);
    return callback(null, false);
  },
  allowedHeaders: ["Content-Type", "Authorization"],
  methods: ["GET", "POST", "PATCH", "OPTIONS"],
}));
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => res.status(200).json({ status: "ok" }));
app.use("/api/auth", authRouter);
app.use("/api/adolescentes", adolescentesRouter);
app.use("/api/aplicaciones", aplicacionesRouter);
app.use("/api/alertas", alertasRouter);
app.use("/api/casos", casosRouter);
app.use("/api/remisiones", remisionesRouter);
app.use("/api/seguimientos", seguimientosRouter);
app.use("/api/rutas-proteccion", proteccionRouter);
app.use("/api/auditoria", auditoriaRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/instituciones", institucionesRouter);
app.use("/api/usuarios", usuariosRouter);
app.use("/api/configuracion", configuracionRouter);
app.use("/api/directorio", directorioRouter);

app.use(notFoundHandler);
app.use(errorHandler);
