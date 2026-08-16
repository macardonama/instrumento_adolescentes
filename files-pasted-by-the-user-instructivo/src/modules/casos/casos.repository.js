import { prisma } from "../../config/prisma.js";
import { createAudit } from "../auditoria/auditoria.repository.js";

const caseInclude = {
  adolescente: { select: { id: true, codigo: true, edad: true } },
  institucion: { select: { id: true, nombre: true, codigo: true } },
  responsableActual: { select: { id: true, nombre: true, rol: true } },
  alerta: { select: { id: true, estado: true, responsableId: true, generadaAt: true, proximaAccion: true } },
  aplicacion: { select: { id: true, estado: true, versionInstrumento: true, fechaEnvio: true } },
};

export const casosRepository = {
  findById(id) { return prisma.caso.findUnique({ where: { id }, include: caseInclude }); },
  list(where) { return prisma.caso.findMany({ where, include: caseInclude, orderBy: { fechaApertura: "desc" } }); },
  auditNominalRead(currentCase, user, metadata) {
    return prisma.auditoria.create({ data: { usuarioId: user.id, accion: "CASO_CONSULTA_NOMINAL", entidad: "Caso", entidadId: currentCase.id, valorNuevo: { institucionId: currentCase.institucionId }, ip: metadata.ip, userAgent: metadata.userAgent } });
  },
  assignResponsible(currentCase, responsableId, user, metadata) {
    return prisma.$transaction(async (tx) => {
      if (responsableId) {
        const responsible = await tx.user.findUnique({ where: { id: responsableId }, select: { id: true, activo: true, institucionId: true, rol: true } });
        if (!responsible?.activo) return { outcome: "RESPONSIBLE_UNAVAILABLE" };
        if (responsible.institucionId && responsible.institucionId !== currentCase.institucionId) return { outcome: "RESPONSIBLE_OUT_OF_SCOPE" };
      }
      if (currentCase.responsableActualId === responsableId) return { outcome: "UNCHANGED", case: await tx.caso.findUnique({ where: { id: currentCase.id }, include: caseInclude }) };
      const updated = await tx.caso.updateMany({ where: { id: currentCase.id, responsableActualId: currentCase.responsableActualId }, data: { responsableActualId: responsableId } });
      if (updated.count !== 1) return { outcome: "CONCURRENT_CONFLICT" };
      await createAudit(tx, { usuarioId: user.id, accion: "CASO_RESPONSABLE_CAMBIADO", entidad: "Caso", entidadId: currentCase.id, valorAnterior: { responsableId: currentCase.responsableActualId }, valorNuevo: { responsableId }, ip: metadata.ip, userAgent: metadata.userAgent });
      return { outcome: "UPDATED", case: await tx.caso.findUnique({ where: { id: currentCase.id }, include: caseInclude }) };
    });
  },
  transition(id, expectedState, nextState, nextAction, user, requestMetadata) {
    return prisma.$transaction(async (tx) => {
      const changedAt = new Date();
      const updated = await tx.caso.updateMany({
        where: { id, estado: expectedState },
        data: {
          estado: nextState,
          proximaAccion: nextAction,
          fechaCierre: nextState === "CASO_CERRADO" ? changedAt : null,
        },
      });
      if (updated.count !== 1) return { outcome: "CONCURRENT_CONFLICT" };
      await createAudit(tx, {
        usuarioId: user.id,
        accion: "CASO_CAMBIO_ESTADO",
        entidad: "Caso",
        entidadId: id,
        valorAnterior: { estado: expectedState },
        valorNuevo: { estado: nextState, proximaAccion: nextAction },
        ip: requestMetadata.ip,
        userAgent: requestMetadata.userAgent,
      });
      return { outcome: "UPDATED", case: await tx.caso.findUnique({ where: { id }, include: caseInclude }) };
    });
  },
};
