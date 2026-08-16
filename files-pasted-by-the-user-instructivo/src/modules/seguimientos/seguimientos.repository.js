import { prisma } from "../../config/prisma.js";
import { createAudit } from "../auditoria/auditoria.repository.js";

const include = {
  responsable: { select: { id: true, nombre: true, rol: true, activo: true } },
  caso: { select: { id: true, institucionId: true, estado: true, responsableActualId: true } },
};

export const seguimientosRepository = {
  findById(id) { return prisma.seguimiento.findUnique({ where: { id }, include }); },
  listByCase(casoId) { return prisma.seguimiento.findMany({ where: { casoId }, include, orderBy: [{ fechaProgramada: "asc" }, { createdAt: "asc" }] }); },
  listOverdue(where) {
    return prisma.$transaction(async (tx) => {
      const now = new Date();
      await tx.seguimiento.updateMany({
        where: { ...where, estado: "PROGRAMADO", fechaProgramada: { lt: now } },
        data: { estado: "VENCIDO" },
      });
      return tx.seguimiento.findMany({
        where: { ...where, estado: "VENCIDO", fechaProgramada: { lt: now } },
        include,
        orderBy: { fechaProgramada: "asc" },
      });
    });
  },
  create(currentCase, data, user, metadata) {
    return prisma.$transaction(async (tx) => {
      const responsible = await tx.user.findUnique({ where: { id: data.responsableId }, select: { id: true, activo: true, institucionId: true } });
      if (!responsible?.activo) return { outcome: "RESPONSIBLE_UNAVAILABLE" };
      if (responsible.institucionId && responsible.institucionId !== currentCase.institucionId) return { outcome: "RESPONSIBLE_OUT_OF_SCOPE" };
      const nextState = currentCase.estado === "SEGUIMIENTO_ACTIVO" ? currentCase.estado : "SEGUIMIENTO_ACTIVO";
      const updated = await tx.caso.updateMany({
        where: { id: currentCase.id, estado: currentCase.estado },
        data: { estado: nextState, proximaAccion: "REALIZAR_SEGUIMIENTO", fechaProximaAccion: new Date(data.fechaProgramada) },
      });
      if (updated.count !== 1) return { outcome: "CASE_STATE_CONFLICT" };
      const seguimiento = await tx.seguimiento.create({ data: { ...data, fechaProgramada: new Date(data.fechaProgramada), casoId: currentCase.id }, include });
      await tx.accionRuta.create({ data: { casoId: currentCase.id, tipo: "SEGUIMIENTO_PROGRAMADO", descripcion: "Se programó un seguimiento.", usuarioId: user.id, estadoAnterior: currentCase.estado, estadoPosterior: nextState } });
      await createAudit(tx, { usuarioId: user.id, accion: "SEGUIMIENTO_PROGRAMADO", entidad: "Seguimiento", entidadId: seguimiento.id, valorAnterior: { estadoCaso: currentCase.estado }, valorNuevo: { estadoCaso: nextState, fechaProgramada: data.fechaProgramada, responsableId: data.responsableId }, ip: metadata.ip, userAgent: metadata.userAgent });
      return { outcome: "CREATED", seguimiento };
    });
  },
  complete(id, data, user, metadata) {
    return prisma.$transaction(async (tx) => {
      const current = await tx.seguimiento.findUnique({ where: { id }, include: { caso: { select: { id: true, estado: true } } } });
      if (!current) return { outcome: "NOT_FOUND" };
      if (current.estado === "REALIZADO") return { outcome: "ALREADY_COMPLETED", seguimiento: await tx.seguimiento.findUnique({ where: { id }, include }) };
      if (current.estado === "CANCELADO") return { outcome: "CANCELLED" };
      const fechaRealizada = new Date();
      const updated = await tx.seguimiento.updateMany({ where: { id, estado: { in: ["PROGRAMADO", "VENCIDO"] } }, data: { ...data, proximaFecha: data.proximaFecha ? new Date(data.proximaFecha) : null, fechaRealizada, estado: "REALIZADO" } });
      if (updated.count !== 1) throw new Error("FOLLOWUP_CONCURRENT_CONFLICT");
      await tx.caso.update({ where: { id: current.caso.id }, data: { proximaAccion: data.proximaAccion ?? "EVALUAR_CONTINUIDAD_SEGUIMIENTO", fechaProximaAccion: data.proximaFecha ? new Date(data.proximaFecha) : null } });
      await tx.accionRuta.create({ data: { casoId: current.caso.id, tipo: "SEGUIMIENTO_REALIZADO", descripcion: "Se registró el resultado del seguimiento.", usuarioId: user.id, estadoAnterior: current.caso.estado, estadoPosterior: current.caso.estado } });
      await createAudit(tx, { usuarioId: user.id, accion: "SEGUIMIENTO_REALIZADO", entidad: "Seguimiento", entidadId: id, valorAnterior: { estado: current.estado }, valorNuevo: { estado: "REALIZADO", fechaRealizada: fechaRealizada.toISOString() }, ip: metadata.ip, userAgent: metadata.userAgent });
      return { outcome: "COMPLETED", seguimiento: await tx.seguimiento.findUnique({ where: { id }, include }) };
    }).catch((error) => error.message === "FOLLOWUP_CONCURRENT_CONFLICT" ? { outcome: "CONCURRENT_CONFLICT" } : Promise.reject(error));
  },
  cancel(id, reason, user, metadata) {
    return prisma.$transaction(async (tx) => {
      const current = await tx.seguimiento.findUnique({ where: { id }, include: { caso: { select: { id: true, estado: true } } } });
      if (!current) return { outcome: "NOT_FOUND" };
      if (current.estado === "CANCELADO") return { outcome: "ALREADY_CANCELLED", seguimiento: await tx.seguimiento.findUnique({ where: { id }, include }) };
      if (current.estado === "REALIZADO") return { outcome: "COMPLETED" };
      const updated = await tx.seguimiento.updateMany({ where: { id, estado: { in: ["PROGRAMADO", "VENCIDO"] } }, data: { estado: "CANCELADO", resultado: reason } });
      if (updated.count !== 1) throw new Error("FOLLOWUP_CONCURRENT_CONFLICT");
      await tx.accionRuta.create({ data: { casoId: current.caso.id, tipo: "SEGUIMIENTO_CANCELADO", descripcion: "Se canceló un seguimiento con motivo documentado.", usuarioId: user.id, estadoAnterior: current.caso.estado, estadoPosterior: current.caso.estado } });
      await createAudit(tx, { usuarioId: user.id, accion: "SEGUIMIENTO_CANCELADO", entidad: "Seguimiento", entidadId: id, valorAnterior: { estado: current.estado }, valorNuevo: { estado: "CANCELADO" }, ip: metadata.ip, userAgent: metadata.userAgent });
      return { outcome: "CANCELLED", seguimiento: await tx.seguimiento.findUnique({ where: { id }, include }) };
    }).catch((error) => error.message === "FOLLOWUP_CONCURRENT_CONFLICT" ? { outcome: "CONCURRENT_CONFLICT" } : Promise.reject(error));
  },
};
