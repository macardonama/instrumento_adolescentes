import { prisma } from "../../config/prisma.js";

export const dashboardRepository = {
  population(where) {
    return prisma.aplicacion.findMany({
      where,
      select: {
        adolescenteId: true, institucionId: true, edadAlAplicar: true, estado: true, fechaEnvio: true,
        institucion: { select: { nombre: true } },
        resultado: { select: { perfilOperativo: true, sintomasBanda: true, satisfaccionBanda: true, afrontamientoBanda: true, recursosFamiliaresBanda: true, malestarContextualBanda: true } },
      },
    });
  },
  security(alertWhere, caseWhere) {
    return Promise.all([
      prisma.alerta.findMany({ where: alertWhere, select: { estado: true, generadaAt: true, responsableId: true, fechaProximaAccion: true, valoracion: { select: { id: true } } } }),
      prisma.caso.findMany({ where: caseWhere, select: { estado: true } }),
    ]);
  },
  routes(caseWhere, referralWhere) {
    return Promise.all([
      prisma.caso.findMany({ where: caseWhere, select: { estado: true, fechaProximaAccion: true } }),
      prisma.remision.findMany({ where: referralWhere, select: { recepcionConfirmada: true, fechaRemision: true } }),
    ]);
  },
};
