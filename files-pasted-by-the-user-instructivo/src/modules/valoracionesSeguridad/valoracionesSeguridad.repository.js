import { prisma } from "../../config/prisma.js";
import { createAudit } from "../auditoria/auditoria.repository.js";

const valuationInclude = {
  profesional: { select: { id: true, nombre: true, rol: true } },
  alerta: { select: { id: true, casoId: true, estado: true, responsableId: true } },
};

export const valoracionesSeguridadRepository = {
  createForAlert(alertId, data, user, requestMetadata) {
    return prisma.$transaction(async (tx) => {
      const alert = await tx.alerta.findUnique({
        where: { id: alertId },
        select: { id: true, casoId: true, estado: true, responsableId: true, valoracion: { select: { id: true } } },
      });
      if (!alert) return { outcome: "NOT_FOUND" };
      if (alert.valoracion) return { outcome: "ALREADY_EXISTS", valuationId: alert.valoracion.id };
      if (alert.responsableId !== user.id) return { outcome: "NOT_RESPONSIBLE" };
      if (alert.estado !== "PENDIENTE_VALORACION") return { outcome: "INVALID_STATE" };

      const transitioned = await tx.alerta.updateMany({
        where: { id: alertId, responsableId: user.id, estado: "PENDIENTE_VALORACION" },
        data: { estado: "EN_VALORACION", proximaAccion: "DEFINIR_RUTA_SEGURIDAD" },
      });
      if (transitioned.count !== 1) return { outcome: "CONCURRENT_CONFLICT" };

      const valuation = await tx.valoracionSeguridad.create({
        data: { ...data, alertaId: alert.id, casoId: alert.casoId, profesionalId: user.id },
        include: valuationInclude,
      });
      if (alert.casoId) {
        await tx.caso.update({
          where: { id: alert.casoId },
          data: {
            safetyAlertStatus: "EN_VALORACION",
            estado: "VALORACION_SEGURIDAD_EN_CURSO",
            proximaAccion: "DEFINIR_RUTA_SEGURIDAD",
          },
        });
      }
      await createAudit(tx, {
        usuarioId: user.id,
        accion: "VALORACION_SEGURIDAD_REGISTRADA",
        entidad: "ValoracionSeguridad",
        entidadId: valuation.id,
        valorAnterior: null,
        valorNuevo: {
          alertaId: alert.id,
          casoId: alert.casoId,
          profesionalId: user.id,
          fechaValoracion: valuation.fechaValoracion.toISOString(),
          estadoAlerta: "EN_VALORACION",
        },
        ip: requestMetadata.ip,
        userAgent: requestMetadata.userAgent,
      });
      return { outcome: "CREATED", valuation };
    });
  },
};
