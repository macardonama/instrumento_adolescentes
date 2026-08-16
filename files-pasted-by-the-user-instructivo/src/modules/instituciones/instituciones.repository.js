import { prisma } from "../../config/prisma.js";

export const institucionesRepository = {
  findById(id) {
    return prisma.institucion.findUnique({ where: { id } });
  },
  findByCode(codigo) {
    return prisma.institucion.findUnique({ where: { codigo } });
  },
  list(where) {
    return prisma.institucion.findMany({ where, orderBy: { nombre: "asc" } });
  },
  create(data) {
    return prisma.institucion.create({ data });
  },
  update(id, data) {
    return prisma.institucion.update({ where: { id }, data });
  },
};
