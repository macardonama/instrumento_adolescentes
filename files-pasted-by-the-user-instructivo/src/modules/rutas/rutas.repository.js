import { prisma } from "../../config/prisma.js";
import { createAudit } from "../auditoria/auditoria.repository.js";

const actionInclude = { usuario: { select: { id: true, nombre: true, rol: true } } };

export const rutasRepository = {
  listActions(casoId) {
    return prisma.accionRuta.findMany({ where: { casoId }, include: actionInclude, orderBy: [{ fecha: "asc" }, { createdAt: "asc" }] });
  },
  recordAction(currentCase, data, nextAction, user, requestMetadata) {
    return prisma.$transaction(async (tx) => {
      const nextState = data.estadoPosterior ?? currentCase.estado;
      const updated = await tx.caso.updateMany({
        where: { id: currentCase.id, estado: currentCase.estado },
        data: nextState === currentCase.estado
          ? { estado: currentCase.estado }
          : { estado: nextState, proximaAccion: nextAction, fechaCierre: nextState === "CASO_CERRADO" ? new Date() : null },
      });
      if (updated.count !== 1) return { outcome: "CONCURRENT_CONFLICT" };

      const action = await tx.accionRuta.create({
        data: {
          casoId: currentCase.id,
          tipo: data.tipo,
          descripcion: data.descripcion,
          usuarioId: user.id,
          estadoAnterior: currentCase.estado,
          estadoPosterior: nextState,
        },
        include: actionInclude,
      });
      await createAudit(tx, {
        usuarioId: user.id,
        accion: "ACCION_RUTA_REGISTRADA",
        entidad: "AccionRuta",
        entidadId: action.id,
        valorAnterior: { casoId: currentCase.id, estado: currentCase.estado },
        valorNuevo: { casoId: currentCase.id, tipo: data.tipo, estado: nextState },
        ip: requestMetadata.ip,
        userAgent: requestMetadata.userAgent,
      });
      const updatedCase = await tx.caso.findUnique({ where: { id: currentCase.id } });
      return { outcome: "CREATED", action, case: updatedCase };
    });
  },
};
