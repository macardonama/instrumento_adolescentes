import { prisma } from "../../config/prisma.js";

export function createAudit(tx, data) {
  return tx.auditoria.create({ data });
}

const include = { usuario: { select: { id: true, nombre: true, email: true, rol: true } } };
export const auditoriaRepository = {
  findById(id) { return prisma.auditoria.findUnique({ where: { id }, include }); },
  list(where, take) { return prisma.auditoria.findMany({ where, include, orderBy: { createdAt: "desc" }, take }); },
};
