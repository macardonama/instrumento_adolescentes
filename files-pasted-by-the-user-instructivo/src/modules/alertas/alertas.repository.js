import { prisma } from "../../config/prisma.js";
import { createAudit } from "../auditoria/auditoria.repository.js";

const alertInclude = {
  responsable: { select: { id: true, nombre: true, email: true, rol: true } },
  valoracion: { select: { id: true, profesionalId: true, fechaValoracion: true, casoId: true } },
  aplicacion: {
    select: {
      id: true,
      institucionId: true,
      adolescente: { select: { id: true, codigo: true } },
      resultado: { select: { safetyScreening: true, safetyAlert: true, perfilOperativo: true } },
    },
  },
};

export const alertasRepository = {
  findById(id) {
    return prisma.alerta.findUnique({ where: { id }, include: alertInclude });
  },
  list(where) {
    return prisma.alerta.findMany({ where, include: alertInclude, orderBy: { generadaAt: "asc" } });
  },
  assume(id, user, requestMetadata) {
    return prisma.$transaction(async (tx) => {
      const current = await tx.alerta.findUnique({ where: { id }, include: alertInclude });
      if (!current) return { outcome: "NOT_FOUND" };
      if (current.responsableId === user.id) return { outcome: "ALREADY_ASSIGNED_TO_USER", alert: current };
      if (current.responsableId) return { outcome: "ASSIGNED_TO_OTHER", alert: current };
      if (current.estado !== "SIN_RESPONSABLE") return { outcome: "INVALID_STATE", alert: current };

      const assumedAt = new Date();
      const claimed = await tx.alerta.updateMany({
        where: { id, responsableId: null, estado: "SIN_RESPONSABLE" },
        data: {
          responsableId: user.id,
          asumidaAt: assumedAt,
          estado: "PENDIENTE_VALORACION",
          proximaAccion: "REALIZAR_VALORACION_SEGURIDAD",
        },
      });
      if (claimed.count !== 1) {
        const latest = await tx.alerta.findUnique({ where: { id }, include: alertInclude });
        return { outcome: latest?.responsableId === user.id ? "ALREADY_ASSIGNED_TO_USER" : "ASSIGNED_TO_OTHER", alert: latest };
      }

      if (current.casoId) {
        await tx.caso.updateMany({
          where: { id: current.casoId, estado: "ALERTA_PENDIENTE_REVISION" },
          data: {
            responsableActualId: user.id,
            safetyAlertStatus: "PENDIENTE_VALORACION",
            estado: "VALORACION_SEGURIDAD_EN_CURSO",
            proximaAccion: "REALIZAR_VALORACION_SEGURIDAD",
          },
        });
      }

      await createAudit(tx, {
        usuarioId: user.id,
        accion: "ALERTA_ASUMIDA",
        entidad: "Alerta",
        entidadId: id,
        valorAnterior: { estado: current.estado, responsableId: null },
        valorNuevo: { estado: "PENDIENTE_VALORACION", responsableId: user.id, asumidaAt: assumedAt.toISOString() },
        ip: requestMetadata.ip,
        userAgent: requestMetadata.userAgent,
      });
      const alert = await tx.alerta.findUnique({ where: { id }, include: alertInclude });
      return { outcome: "ASSIGNED", alert };
    });
  },
};
