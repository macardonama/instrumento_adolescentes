import { prisma } from "../../config/prisma.js";

export const adolescentesRepository = {
  findById(id) {
    return prisma.adolescente.findUnique({
      where: { id },
      select: { id: true, codigo: true, edad: true, institucionId: true, createdAt: true, updatedAt: true },
    });
  },
  list(where) {
    return prisma.adolescente.findMany({
      where,
      select: { id: true, codigo: true, edad: true, institucionId: true, createdAt: true, updatedAt: true, _count: { select: { aplicaciones: true } } },
      orderBy: { createdAt: "desc" },
    });
  },
};
