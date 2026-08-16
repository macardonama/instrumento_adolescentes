import { prisma } from "../../config/prisma.js";
import { createAudit } from "../auditoria/auditoria.repository.js";

export const directorioRepository = {
  list(where) { return prisma.servicioDirectorio.findMany({ where, orderBy: { nombre: "asc" } }); },
  findById(id) { return prisma.servicioDirectorio.findUnique({ where: { id } }); },
  create(data, actor, metadata) {
    return prisma.$transaction(async (tx) => {
      const service = await tx.servicioDirectorio.create({ data });
      await createAudit(tx, { usuarioId: actor.id, accion: "DIRECTORIO_SERVICIO_CREADO", entidad: "ServicioDirectorio", entidadId: service.id, valorAnterior: null, valorNuevo: { nombre: service.nombre, tipo: service.tipo, territorio: service.territorio, activo: service.activo }, ip: metadata.ip, userAgent: metadata.userAgent });
      return service;
    });
  },
  update(id, data, actor, metadata) {
    return prisma.$transaction(async (tx) => {
      const before = await tx.servicioDirectorio.findUnique({ where: { id } });
      const service = await tx.servicioDirectorio.update({ where: { id }, data });
      await createAudit(tx, { usuarioId: actor.id, accion: "DIRECTORIO_SERVICIO_MODIFICADO", entidad: "ServicioDirectorio", entidadId: id, valorAnterior: { nombre: before.nombre, tipo: before.tipo, territorio: before.territorio, activo: before.activo }, valorNuevo: { nombre: service.nombre, tipo: service.tipo, territorio: service.territorio, activo: service.activo }, ip: metadata.ip, userAgent: metadata.userAgent });
      return service;
    });
  },
};
