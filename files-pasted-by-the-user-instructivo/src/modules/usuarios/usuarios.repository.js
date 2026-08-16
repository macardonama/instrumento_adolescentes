import { prisma } from "../../config/prisma.js";

const safeSelect = { id: true, nombre: true, email: true, rol: true, institucionId: true, activo: true, createdAt: true, updatedAt: true };

export const usuariosRepository = {
  list(where) { return prisma.user.findMany({ where, select: safeSelect, orderBy: { nombre: "asc" } }); },
  findById(id) { return prisma.user.findUnique({ where: { id }, select: safeSelect }); },
  findByEmail(email) { return prisma.user.findUnique({ where: { email }, select: { id: true } }); },
  create(data) { return prisma.user.create({ data, select: safeSelect }); },
  update(id, data) { return prisma.user.update({ where: { id }, data, select: safeSelect }); },
};
