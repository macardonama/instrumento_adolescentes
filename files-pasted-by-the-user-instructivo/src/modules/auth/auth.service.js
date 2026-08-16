import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/app-error.js";
import { authRepository } from "./auth.repository.js";

export async function login({ email, password }, metadata) {
  const user = await authRepository.findUserByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, "Credenciales inválidas", "INVALID_CREDENTIALS");
  }
  if (!user.activo) throw new AppError(403, "Usuario inactivo", "USER_INACTIVE");

  const claims = { role: user.rol };
  if (user.institucionId) claims.institutionId = user.institucionId;
  const token = jwt.sign(claims, env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: env.JWT_EXPIRES_IN,
    subject: user.id,
  });

  await authRepository.recordSuccessfulLogin(user.id, metadata);

  return { token, tokenType: "Bearer", expiresIn: env.JWT_EXPIRES_IN };
}

export async function getCurrentUser(id) {
  const user = await authRepository.findSafeUserById(id);
  if (!user) throw new AppError(401, "Usuario no encontrado", "USER_NOT_FOUND");
  if (!user.activo) throw new AppError(403, "Usuario inactivo", "USER_INACTIVE");
  return user;
}
