import { prisma } from "../../config/prisma.js";
import { createAudit } from "../auditoria/auditoria.repository.js";

export const configuracionRepository = {
  list(where) { return prisma.configuracion.findMany({ where, orderBy: { clave: "asc" } }); },
  findById(id) { return prisma.configuracion.findUnique({ where: { id } }); },
  findByKey(clave) { return prisma.configuracion.findUnique({ where: { clave } }); },
  create(data, actor, metadata) {
    return prisma.$transaction(async (tx) => {
      const config = await tx.configuracion.create({ data });
      await createAudit(tx, { usuarioId: actor.id, accion: "CONFIGURACION_CREADA", entidad: "Configuracion", entidadId: config.id, valorAnterior: null, valorNuevo: { clave: config.clave, tipo: config.tipo, activo: config.activo }, ip: metadata.ip, userAgent: metadata.userAgent });
      return config;
    });
  },
  update(id, data, actor, metadata) {
    return prisma.$transaction(async (tx) => {
      const before = await tx.configuracion.findUnique({ where: { id } });
      const config = await tx.configuracion.update({ where: { id }, data });
      await createAudit(tx, { usuarioId: actor.id, accion: "CONFIGURACION_MODIFICADA", entidad: "Configuracion", entidadId: id, valorAnterior: { clave: before.clave, tipo: before.tipo, activo: before.activo, valorModificado: Object.hasOwn(data, "valor") }, valorNuevo: { clave: config.clave, tipo: config.tipo, activo: config.activo, valorModificado: Object.hasOwn(data, "valor") }, ip: metadata.ip, userAgent: metadata.userAgent });
      return config;
    });
  },
};
