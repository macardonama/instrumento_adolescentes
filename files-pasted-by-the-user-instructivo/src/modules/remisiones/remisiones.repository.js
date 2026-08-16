import { prisma } from "../../config/prisma.js";
import { createAudit } from "../auditoria/auditoria.repository.js";

const remisionInclude = {
  servicio: { select: { id: true, nombre: true, tipo: true, territorio: true, activo: true } },
  registradoPor: { select: { id: true, nombre: true, rol: true } },
  caso: { select: { id: true, institucionId: true, estado: true, responsableActualId: true } },
};

export const remisionesRepository = {
  findById(id) { return prisma.remision.findUnique({ where: { id }, include: remisionInclude }); },
  listByCase(casoId) { return prisma.remision.findMany({ where: { casoId }, include: remisionInclude, orderBy: { fechaRemision: "asc" } }); },
  create(currentCase, data, user, requestMetadata) {
    return prisma.$transaction(async (tx) => {
      const service = await tx.servicioDirectorio.findUnique({ where: { id: data.servicioId }, select: { id: true, activo: true } });
      if (!service?.activo) return { outcome: "SERVICE_UNAVAILABLE" };
      const updated = await tx.caso.updateMany({
        where: { id: currentCase.id, estado: { in: ["CONTACTO_INICIAL_REALIZADO", "REMISION_REALIZADA"] } },
        data: { estado: "REMISION_REALIZADA", proximaAccion: "CONFIRMAR_CONTACTO_RECEPTOR" },
      });
      if (updated.count !== 1) return { outcome: "CASE_STATE_CONFLICT" };
      const remision = await tx.remision.create({
        data: { ...data, casoId: currentCase.id, registradoPorId: user.id },
        include: remisionInclude,
      });
      await tx.accionRuta.create({
        data: {
          casoId: currentCase.id,
          tipo: "REMISION_REGISTRADA",
          descripcion: `Remisión registrada hacia ${data.institucionReceptora}.`,
          usuarioId: user.id,
          estadoAnterior: currentCase.estado,
          estadoPosterior: "REMISION_REALIZADA",
        },
      });
      await createAudit(tx, {
        usuarioId: user.id,
        accion: "REMISION_REGISTRADA",
        entidad: "Remision",
        entidadId: remision.id,
        valorAnterior: { casoId: currentCase.id, estado: currentCase.estado },
        valorNuevo: { casoId: currentCase.id, servicioId: data.servicioId, estado: "REMISION_REALIZADA" },
        ip: requestMetadata.ip,
        userAgent: requestMetadata.userAgent,
      });
      return { outcome: "CREATED", remision };
    });
  },
  confirm(id, data, user, requestMetadata) {
    return prisma.$transaction(async (tx) => {
      const current = await tx.remision.findUnique({ where: { id }, include: { caso: { select: { id: true, estado: true } } } });
      if (!current) return { outcome: "NOT_FOUND" };
      if (current.recepcionConfirmada) {
        return { outcome: "ALREADY_CONFIRMED", remision: await tx.remision.findUnique({ where: { id }, include: remisionInclude }) };
      }
      const confirmedAt = new Date();
      const confirmed = await tx.remision.updateMany({
        where: { id, recepcionConfirmada: false },
        data: {
          contactoRealizado: true,
          fechaContacto: current.fechaContacto ?? confirmedAt,
          recepcionConfirmada: true,
          fechaConfirmacion: confirmedAt,
          ...data,
        },
      });
      if (confirmed.count !== 1) throw new Error("REFERRAL_CONCURRENT_CONFLICT");

      const nextState = current.caso.estado === "REMISION_REALIZADA" ? "CONTACTO_RECEPTOR_CONFIRMADO" : current.caso.estado;
      if (nextState !== current.caso.estado) {
        const caseUpdated = await tx.caso.updateMany({
          where: { id: current.caso.id, estado: "REMISION_REALIZADA" },
          data: { estado: nextState, proximaAccion: "CONFIRMAR_ATENCION_VALORACION" },
        });
        if (caseUpdated.count !== 1) throw new Error("CASE_STATE_CONFLICT");
      }
      await tx.accionRuta.create({
        data: {
          casoId: current.caso.id,
          tipo: "RECEPCION_REMISION_CONFIRMADA",
          descripcion: "Se confirmó la recepción de la remisión.",
          usuarioId: user.id,
          estadoAnterior: current.caso.estado,
          estadoPosterior: nextState,
        },
      });
      await createAudit(tx, {
        usuarioId: user.id,
        accion: "REMISION_RECEPCION_CONFIRMADA",
        entidad: "Remision",
        entidadId: id,
        valorAnterior: { recepcionConfirmada: false, estadoCaso: current.caso.estado },
        valorNuevo: { recepcionConfirmada: true, fechaConfirmacion: confirmedAt.toISOString(), estadoCaso: nextState },
        ip: requestMetadata.ip,
        userAgent: requestMetadata.userAgent,
      });
      return { outcome: "CONFIRMED", remision: await tx.remision.findUnique({ where: { id }, include: remisionInclude }) };
    }).catch((error) => {
      if (error.message === "REFERRAL_CONCURRENT_CONFLICT") return { outcome: "CONCURRENT_CONFLICT" };
      if (error.message === "CASE_STATE_CONFLICT") return { outcome: "CASE_STATE_CONFLICT" };
      throw error;
    });
  },
};
