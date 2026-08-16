import { prisma } from "../../config/prisma.js";

const applicationInclude = {
  adolescente: { select: { id: true, codigo: true, edad: true } },
  respuestas: { orderBy: { numeroPregunta: "asc" } },
  resultado: true,
  alerta: true,
  caso: true,
};

function toResultData(ruleResult) {
  if (!ruleResult) return undefined;
  return {
    create: {
      sintomasEstado: ruleResult.symptoms.status,
      sintomasPuntaje: ruleResult.symptoms.score,
      sintomasBanda: ruleResult.symptoms.band,
      safetyScreening: ruleResult.safety.screening,
      safetyAlert: ruleResult.safety.active,
      satisfaccionEstado: ruleResult.satisfaction.status,
      satisfaccionPuntaje: ruleResult.satisfaction.score,
      satisfaccionBanda: ruleResult.satisfaction.band,
      afrontamientoEstado: ruleResult.coping.status,
      afrontamientoPuntaje: ruleResult.coping.score,
      afrontamientoBanda: ruleResult.coping.band,
      recursosPersonalesEstado: ruleResult.personalResourcesStatus,
      recursosPersonales: ruleResult.personalResources,
      recursosFamiliaresEstado: ruleResult.familyResources.status,
      recursosFamiliaresPuntaje: ruleResult.familyResources.score,
      recursosFamiliaresBanda: ruleResult.familyResources.band,
      malestarContextualEstado: ruleResult.contextDistress.status,
      malestarContextualPuntaje: ruleResult.contextDistress.score,
      malestarContextualBanda: ruleResult.contextDistress.band,
      perfilOperativo: ruleResult.profile,
      preguntasFaltantes: ruleResult.missingQuestions,
      faltantesNoSeguridad: ruleResult.missingNonSafetyCount,
      versionAlgoritmo: ruleResult.versionAlgoritmo,
    },
  };
}

function toAlertData(ruleResult) {
  if (ruleResult?.safety.active !== true) return undefined;
  return {
    create: {
      tipo: "SENAL_INSTRUMENTO",
      estado: "SIN_RESPONSABLE",
      proximaAccion: "ASIGNAR_RESPONSABLE",
    },
  };
}

export const aplicacionesRepository = {
  createWithResponses(data) {
    return prisma.$transaction(async (tx) => {
      const adolescente = await tx.adolescente.upsert({
        where: { institucionId_codigo: { institucionId: data.institucionId, codigo: data.codigoAdolescente } },
        update: { edad: data.edad },
        create: { codigo: data.codigoAdolescente, edad: data.edad, institucionId: data.institucionId },
      });

      const application = await tx.aplicacion.create({
        data: {
          adolescenteId: adolescente.id,
          institucionId: data.institucionId,
          edadAlAplicar: data.edad,
          lugarAplicacion: data.lugarAplicacion,
          versionInstrumento: data.versionInstrumento,
          estado: data.respuestas.length === 20 ? "RECIBIDA_COMPLETA" : "RECIBIDA_INCOMPLETA",
          fechaInicio: data.fechaInicio ? new Date(data.fechaInicio) : new Date(),
          fechaEnvio: new Date(),
          respuestas: { create: data.respuestas.map(({ pregunta, valor }) => ({ numeroPregunta: pregunta, valor })) },
          resultado: toResultData(data.ruleResult),
          alerta: toAlertData(data.ruleResult),
        },
        include: applicationInclude,
      });

      const hasSafetyAlert = data.ruleResult.safety.active === true;
      const hasProfile = data.ruleResult.profile !== null;
      const caso = await tx.caso.create({
        data: {
          aplicacionId: application.id,
          adolescenteId: adolescente.id,
          institucionId: data.institucionId,
          perfilOperativo: data.ruleResult.profile,
          safetyAlertStatus: hasSafetyAlert ? "SIN_RESPONSABLE" : null,
          motivo: hasSafetyAlert ? "SENAL_SEGURIDAD_INSTRUMENTO" : hasProfile ? "CLASIFICACION_OPERATIVA" : "APLICACION_INCOMPLETA",
          estado: hasSafetyAlert ? "ALERTA_PENDIENTE_REVISION" : hasProfile ? "CLASIFICACION_REALIZADA" : "APLICACION_RECIBIDA",
          proximaAccion: hasSafetyAlert ? "ASIGNAR_RESPONSABLE" : hasProfile ? "DEFINIR_NECESIDAD_RUTA" : "REVISAR_APLICACION_INCOMPLETA",
        },
      });
      if (application.alerta) {
        await tx.alerta.update({ where: { id: application.alerta.id }, data: { casoId: caso.id } });
      }
      return tx.aplicacion.findUnique({ where: { id: application.id }, include: applicationInclude });
    });
  },
  findById(id) {
    return prisma.aplicacion.findUnique({ where: { id }, include: applicationInclude });
  },
  list(where) {
    return prisma.aplicacion.findMany({
      where,
      select: {
        id: true, adolescenteId: true, institucionId: true, edadAlAplicar: true, lugarAplicacion: true,
        versionInstrumento: true, estado: true, fechaInicio: true, fechaEnvio: true, createdAt: true,
        adolescente: { select: { codigo: true } },
        resultado: { select: { perfilOperativo: true, safetyScreening: true, safetyAlert: true, versionAlgoritmo: true } },
        alerta: { select: { id: true, estado: true, responsableId: true, generadaAt: true, proximaAccion: true } },
        _count: { select: { respuestas: true } },
      },
      orderBy: { fechaEnvio: "desc" },
    });
  },
};
