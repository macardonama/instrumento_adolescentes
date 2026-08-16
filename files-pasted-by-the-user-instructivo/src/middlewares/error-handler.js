import { ZodError } from "zod";
import { env } from "../config/env.js";

export function notFoundHandler(req, _res, next) {
  const error = new Error(`Ruta no encontrada: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  error.code = "NOT_FOUND";
  next(error);
}

export function errorHandler(error, _req, res, _next) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Datos de entrada inválidos", details: error.flatten() },
    });
  }

  const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  const payload = {
    error: {
      code: error.code ?? "INTERNAL_ERROR",
      message: statusCode === 500 ? "Error interno del servidor" : error.message,
    },
  };

  if (error.details && statusCode < 500) payload.error.details = error.details;
  if (env.NODE_ENV !== "production" && statusCode === 500) payload.error.debug = error.message;
  return res.status(statusCode).json(payload);
}
