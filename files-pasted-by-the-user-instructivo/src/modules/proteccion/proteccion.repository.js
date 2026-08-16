import { prisma } from "../../config/prisma.js";
import { createAudit } from "../auditoria/auditoria.repository.js";

const include = {
  activadaPor: { select: { id: true, nombre: true, rol: true } },
  caso: { select: { id: true, institucionId: true, estado: true, responsableActualId: true } },
};

export const proteccionRepository = {
  findById(id) { return prisma.rutaProteccion.findUnique({ where: { id }, include: { ...include, acciones: { include: { usuario: { select: { id: true, nombre: true, rol: true } } }, orderBy: { fecha: "asc" } } } }); },
  listByCase(casoId) { return prisma.rutaProteccion.findMany({ where: { casoId }, include, orderBy: { fechaActivacion: "asc" } }); },
  create(currentCase, data, user, metadata) {
    return prisma.$transaction(async (tx) => {
      const route = await tx.rutaProteccion.create({ data: { ...data, casoId: currentCase.id, activadaPorId: user.id }, include });
      await tx.accionProteccion.create({ data: { rutaProteccionId: route.id, tipo: "RUTA_PROTECCION_ACTIVADA", descripcion: "Se activó la ruta paralela de protección.", usuarioId: user.id } });
      await createAudit(tx, { usuarioId: user.id, accion: "RUTA_PROTECCION_ACTIVADA", entidad: "RutaProteccion", entidadId: route.id, valorAnterior: null, valorNuevo: { casoId: currentCase.id, tipoVulneracion: data.tipoVulneracion, estado: "ACTIVA", estadoCaso: currentCase.estado }, ip: metadata.ip, userAgent: metadata.userAgent });
      return route;
    });
  },
  addAction(route, data, user, metadata) {
    return prisma.$transaction(async (tx) => {
      const current = await tx.rutaProteccion.findUnique({ where: { id: route.id }, select: { estado: true } });
      if (!current) return { outcome: "NOT_FOUND" };
      if (current.estado !== "ACTIVA") return { outcome: "CLOSED" };
      const action = await tx.accionProteccion.create({ data: { ...data, rutaProteccionId: route.id, usuarioId: user.id }, include: { usuario: { select: { id: true, nombre: true, rol: true } } } });
      await createAudit(tx, { usuarioId: user.id, accion: "ACCION_PROTECCION_REGISTRADA", entidad: "AccionProteccion", entidadId: action.id, valorAnterior: null, valorNuevo: { rutaProteccionId: route.id, tipo: data.tipo }, ip: metadata.ip, userAgent: metadata.userAgent });
      return { outcome: "CREATED", action };
    });
  },
  close(route, reason, user, metadata) {
    return prisma.$transaction(async (tx) => {
      const current = await tx.rutaProteccion.findUnique({ where: { id: route.id }, select: { estado: true } });
      if (!current) return { outcome: "NOT_FOUND" };
      if (current.estado === "CERRADA") return { outcome: "ALREADY_CLOSED", route: await tx.rutaProteccion.findUnique({ where: { id: route.id }, include }) };
      const closedAt = new Date();
      const updated = await tx.rutaProteccion.updateMany({ where: { id: route.id, estado: "ACTIVA" }, data: { estado: "CERRADA", motivoCierre: reason, fechaCierre: closedAt } });
      if (updated.count !== 1) throw new Error("PROTECTION_ROUTE_CONCURRENT_CONFLICT");
      await tx.accionProteccion.create({ data: { rutaProteccionId: route.id, tipo: "RUTA_PROTECCION_CERRADA", descripcion: "Se cerró únicamente la ruta de protección.", usuarioId: user.id } });
      await createAudit(tx, { usuarioId: user.id, accion: "RUTA_PROTECCION_CERRADA", entidad: "RutaProteccion", entidadId: route.id, valorAnterior: { estado: "ACTIVA" }, valorNuevo: { estado: "CERRADA", fechaCierre: closedAt.toISOString() }, ip: metadata.ip, userAgent: metadata.userAgent });
      return { outcome: "CLOSED", route: await tx.rutaProteccion.findUnique({ where: { id: route.id }, include }) };
    }).catch((error) => error.message === "PROTECTION_ROUTE_CONCURRENT_CONFLICT" ? { outcome: "CONCURRENT_CONFLICT" } : Promise.reject(error));
  },
};
