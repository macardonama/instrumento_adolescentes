import { prisma } from "../../config/prisma.js";

export const authRepository = {
  findUserByEmail(email) {
    return prisma.user.findUnique({ where: { email } });
  },
  findSafeUserById(id) {
    return prisma.user.findUnique({
      where: { id },
      select: { id: true, nombre: true, email: true, rol: true, institucionId: true, activo: true, createdAt: true, updatedAt: true },
    });
  },
  recordSuccessfulLogin(userId, metadata) {
    return prisma.auditoria.create({ data: { usuarioId: userId, accion: "LOGIN_EXITOSO", entidad: "User", entidadId: userId, valorNuevo: { exitoso: true }, ip: metadata.ip, userAgent: metadata.userAgent } });
  },
};
