import { AppError } from "../../utils/app-error.js";
import { dashboardRepository } from "./dashboard.repository.js";

function scopedInstitution(filters, user) {
  if (user.role === "RESPONSABLE_INSTITUCIONAL") {
    if (!user.institutionId) throw new AppError(403, "Usuario sin institución asignada", "INSTITUTION_REQUIRED");
    if (filters.institucionId && filters.institucionId !== user.institutionId) throw new AppError(403, "No puede consultar otra institución", "CROSS_INSTITUTION_ACCESS");
    return user.institutionId;
  }
  return filters.institucionId;
}

function dateRange(desde, hasta) {
  return desde || hasta ? { ...(desde ? { gte: new Date(desde) } : {}), ...(hasta ? { lte: new Date(hasta) } : {}) } : undefined;
}

function increment(target, key) { target[key ?? "SIN_DATO"] = (target[key ?? "SIN_DATO"] ?? 0) + 1; }
function sortedDistribution(object) { return Object.entries(object).sort(([a], [b]) => a.localeCompare(b)).map(([categoria, total]) => ({ categoria, total })); }

function bucket(date, grouping) {
  const value = new Date(date);
  if (grouping === "mes") return value.toISOString().slice(0, 7);
  if (grouping === "semana") {
    const day = value.getUTCDay() || 7;
    value.setUTCDate(value.getUTCDate() - day + 1);
  }
  return value.toISOString().slice(0, 10);
}

function ageGroup(age) {
  if (age >= 10 && age <= 12) return "10-12";
  if (age >= 13 && age <= 15) return "13-15";
  if (age >= 16 && age <= 18) return "16-18";
  return "OTRA_EDAD";
}

export async function populationDashboard(filters, user) {
  const institutionId = scopedInstitution(filters, user);
  const range = dateRange(filters.desde, filters.hasta);
  const rows = await dashboardRepository.population({ ...(institutionId ? { institucionId: institutionId } : {}), ...(range ? { fechaEnvio: range } : {}) });
  const adolescents = new Set(); const institutions = new Set();
  const ages = {}; const byInstitution = {}; const profiles = {}; const evolution = {};
  const domains = { sintomas: {}, satisfaccion: {}, afrontamiento: {}, recursosFamiliares: {}, malestarContextual: {} };
  let complete = 0; let incomplete = 0;
  for (const row of rows) {
    adolescents.add(row.adolescenteId); institutions.add(row.institucionId);
    row.estado === "RECIBIDA_COMPLETA" ? complete++ : incomplete++;
    increment(ages, ageGroup(row.edadAlAplicar)); increment(byInstitution, row.institucion.nombre);
    increment(profiles, row.resultado?.perfilOperativo); increment(evolution, bucket(row.fechaEnvio, filters.agrupacion));
    increment(domains.sintomas, row.resultado?.sintomasBanda); increment(domains.satisfaccion, row.resultado?.satisfaccionBanda);
    increment(domains.afrontamiento, row.resultado?.afrontamientoBanda); increment(domains.recursosFamiliares, row.resultado?.recursosFamiliaresBanda);
    increment(domains.malestarContextual, row.resultado?.malestarContextualBanda);
  }
  return {
    metadata: { generadoAt: new Date(), desde: filters.desde ?? null, hasta: filters.hasta ?? null, agrupacion: filters.agrupacion, institucionId: institutionId ?? null, nominal: false },
    resumen: { adolescentesEvaluados: adolescents.size, aplicaciones: rows.length, institucionesParticipantes: institutions.size, formulariosCompletos: complete, formulariosIncompletos: incomplete },
    distribucionEdad: sortedDistribution(ages), distribucionInstitucion: sortedDistribution(byInstitution), distribucionPerfil: sortedDistribution(profiles),
    distribucionDominios: Object.fromEntries(Object.entries(domains).map(([name, values]) => [name, sortedDistribution(values)])),
    evolucionTemporal: sortedDistribution(evolution).map(({ categoria, total }) => ({ periodo: categoria, total })),
  };
}

export async function securityDashboard(filters, user) {
  const institutionId = scopedInstitution(filters, user);
  const range = dateRange(filters.desde, filters.hasta);
  const alertWhere = { ...(institutionId ? { aplicacion: { institucionId: institutionId } } : {}), ...(user.role === "PROFESIONAL_SEGURIDAD" ? { responsableId: user.id } : {}), ...(range ? { generadaAt: range } : {}) };
  const caseWhere = { ...(institutionId ? { institucionId: institutionId } : {}), ...(user.role === "PROFESIONAL_SEGURIDAD" ? { responsableActualId: user.id } : {}), ...(range ? { fechaApertura: range } : {}) };
  const [alerts, cases] = await dashboardRepository.security(alertWhere, caseWhere);
  const now = new Date(); const startToday = new Date(now); startToday.setHours(0, 0, 0, 0);
  const urgentStates = new Set(["EMERGENCIA_IDENTIFICADA", "ACTIVACION_URGENTE_REALIZADA"]);
  return {
    metadata: { generadoAt: now, desde: filters.desde ?? null, hasta: filters.hasta ?? null, institucionId: institutionId ?? null, nominal: false },
    alertasDelDia: alerts.filter((item) => item.generadaAt >= startToday).length,
    alertasPendientes: alerts.filter((item) => item.estado !== "RESUELTA").length,
    alertasSinResponsable: alerts.filter((item) => !item.responsableId).length,
    alertasConResponsable: alerts.filter((item) => item.responsableId).length,
    valoracionesCompletadas: alerts.filter((item) => item.valoracion).length,
    situacionesUrgentes: cases.filter((item) => urgentStates.has(item.estado)).length,
    transferenciasPendientes: cases.filter((item) => item.estado === "TRANSFERENCIA_EN_CURSO").length,
    transferenciasConfirmadas: cases.filter((item) => item.estado === "TRANSFERENCIA_CONFIRMADA").length,
    alertasVencidas: alerts.filter((item) => item.estado !== "RESUELTA" && item.fechaProximaAccion && item.fechaProximaAccion < now).length,
  };
}

export async function routesDashboard(filters, user) {
  const institutionId = scopedInstitution(filters, user);
  const range = dateRange(filters.desde, filters.hasta);
  const caseWhere = { ...(institutionId ? { institucionId: institutionId } : {}), ...(user.role === "PROFESIONAL_SEGURIDAD" ? { responsableActualId: user.id } : {}), ...(range ? { fechaApertura: range } : {}) };
  const referralWhere = { ...(institutionId || user.role === "PROFESIONAL_SEGURIDAD" ? { caso: { ...(institutionId ? { institucionId: institutionId } : {}), ...(user.role === "PROFESIONAL_SEGURIDAD" ? { responsableActualId: user.id } : {}) } } : {}), ...(range ? { fechaRemision: range } : {}) };
  const [cases, referrals] = await dashboardRepository.routes(caseWhere, referralWhere);
  const now = new Date();
  const openStates = new Set(["RUTA_ABIERTA", "CONTACTO_INICIAL_REALIZADO", "REMISION_REALIZADA", "CONTACTO_RECEPTOR_CONFIRMADO", "ATENCION_VALORACION_CONFIRMADA", "SEGUIMIENTO_ACTIVO", "CIERRE_PENDIENTE", "EMERGENCIA_IDENTIFICADA", "ACTIVACION_URGENTE_REALIZADA", "TRANSFERENCIA_EN_CURSO", "TRANSFERENCIA_CONFIRMADA"]);
  return {
    metadata: { generadoAt: now, desde: filters.desde ?? null, hasta: filters.hasta ?? null, institucionId: institutionId ?? null, nominal: false },
    rutasAbiertas: cases.filter((item) => openStates.has(item.estado)).length,
    rutasEnSeguimiento: cases.filter((item) => item.estado === "SEGUIMIENTO_ACTIVO").length,
    remisionesRealizadas: referrals.length,
    remisionesConfirmadas: referrals.filter((item) => item.recepcionConfirmada).length,
    casosVencidos: cases.filter((item) => item.estado !== "CASO_CERRADO" && item.fechaProximaAccion && item.fechaProximaAccion < now).length,
    casosSinContactoConfirmado: cases.filter((item) => item.estado === "REMISION_REALIZADA").length,
    casosCerrados: cases.filter((item) => item.estado === "CASO_CERRADO").length,
  };
}
