import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

export function authenticateJWT(req, _res, next) {
  const authorization = req.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return next(new AppError(401, "Token de acceso requerido", "AUTH_TOKEN_REQUIRED"));
  }

  try {
    const payload = jwt.verify(authorization.slice(7), env.JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof payload !== "object" || !payload.sub || !payload.role) throw new Error("Invalid payload");
    req.user = {
      id: payload.sub,
      role: payload.role,
      institutionId: payload.institutionId ?? null,
    };
    return next();
  } catch {
    return next(new AppError(401, "Token inválido o expirado", "AUTH_TOKEN_INVALID"));
  }
}

export function authorizeRoles(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError(403, "No tiene permisos para esta operación", "FORBIDDEN"));
    }
    return next();
  };
}
