import { AppError } from "../../utils/app-error.js";
import { casosRepository } from "./casos.repository.js";

const transitions = Object.freeze({
  APLICACION_RECIBIDA: ["CLASIFICACION_REALIZADA", "ALERTA_PENDIENTE_REVISION"],
  CLASIFICACION_REALIZADA: ["RUTA_ABIERTA", "CIERRE_PENDIENTE"],
  ALERTA_PENDIENTE_REVISION: ["VALORACION_SEGURIDAD_EN_CURSO"],
  VALORACION_SEGURIDAD_EN_CURSO: ["RUTA_ABIERTA", "EMERGENCIA_IDENTIFICADA"],
  RUTA_ABIERTA: ["CONTACTO_INICIAL_REALIZADO"],
  CONTACTO_INICIAL_REALIZADO: ["REMISION_REALIZADA", "SEGUIMIENTO_ACTIVO"],
  REMISION_REALIZADA: ["CONTACTO_RECEPTOR_CONFIRMADO"],
  CONTACTO_RECEPTOR_CONFIRMADO: ["ATENCION_VALORACION_CONFIRMADA"],
  ATENCION_VALORACION_CONFIRMADA: ["SEGUIMIENTO_ACTIVO"],
  SEGUIMIENTO_ACTIVO: ["CIERRE_PENDIENTE"],
  CIERRE_PENDIENTE: ["CASO_CERRADO"],
  CASO_CERRADO: [],
  EMERGENCIA_IDENTIFICADA: ["ACTIVACION_URGENTE_REALIZADA"],
  ACTIVACION_URGENTE_REALIZADA: ["TRANSFERENCIA_EN_CURSO"],
  TRANSFERENCIA_EN_CURSO: ["TRANSFERENCIA_CONFIRMADA"],
  TRANSFERENCIA_CONFIRMADA: ["CIERRE_PENDIENTE"],
});

const nextActions = Object.freeze({
  CLASIFICACION_REALIZADA: "DEFINIR_NECESIDAD_RUTA",
  ALERTA_PENDIENTE_REVISION: "ASIGNAR_RESPONSABLE",
  VALORACION_SEGURIDAD_EN_CURSO: "REALIZAR_VALORACION_SEGURIDAD",
  RUTA_ABIERTA: "REALIZAR_CONTACTO_INICIAL",
  CONTACTO_INICIAL_REALIZADO: "DEFINIR_REMISION_O_SEGUIMIENTO",
  REMISION_REALIZADA: "CONFIRMAR_CONTACTO_RECEPTOR",
  CONTACTO_RECEPTOR_CONFIRMADO: "CONFIRMAR_ATENCION_VALORACION",
  ATENCION_VALORACION_CONFIRMADA: "PROGRAMAR_SEGUIMIENTO",
  SEGUIMIENTO_ACTIVO: "REALIZAR_SEGUIMIENTO",
  CIERRE_PENDIENTE: "VERIFICAR_CRITERIOS_CIERRE",
  CASO_CERRADO: "NINGUNA",
  EMERGENCIA_IDENTIFICADA: "REALIZAR_ACTIVACION_URGENTE",
  ACTIVACION_URGENTE_REALIZADA: "INICIAR_TRANSFERENCIA",
  TRANSFERENCIA_EN_CURSO: "CONFIRMAR_TRANSFERENCIA",
  TRANSFERENCIA_CONFIRMADA: "VERIFICAR_CIERRE_INSTITUCIONAL",
});

function assertScope(user, currentCase) {
  if (user.role === "RESPONSABLE_INSTITUCIONAL" && user.institutionId !== currentCase.institucionId) {
    throw new AppError(403, "No puede acceder a casos de otra institución", "CROSS_INSTITUTION_ACCESS");
  }
  if (user.role === "PROFESIONAL_SEGURIDAD" && currentCase.responsableActualId && currentCase.responsableActualId !== user.id) {
    throw new AppError(403, "El caso está asignado a otro profesional", "CASE_RESPONSIBILITY_REQUIRED");
  }
}

export function listCases(filters, user) {
  const { institucionId, responsableId, ...direct } = filters;
  const where = { ...direct };
  if (user.role === "RESPONSABLE_INSTITUCIONAL") {
    if (!user.institutionId) throw new AppError(403, "Usuario sin institución asignada", "INSTITUTION_REQUIRED");
    if (institucionId && institucionId !== user.institutionId) throw new AppError(403, "No puede consultar otra institución", "CROSS_INSTITUTION_ACCESS");
    where.institucionId = user.institutionId;
  } else if (institucionId) where.institucionId = institucionId;
  if (responsableId) where.responsableActualId = responsableId;
  return casosRepository.list(where);
}

export async function getCase(id, user) {
  const currentCase = await casosRepository.findById(id);
  if (!currentCase) throw new AppError(404, "Caso no encontrado", "CASE_NOT_FOUND");
  assertScope(user, currentCase);
  return currentCase;
}

export async function getCaseWithAudit(id, user, metadata) {
  const currentCase = await getCase(id, user);
  await casosRepository.auditNominalRead(currentCase, user, metadata);
  return currentCase;
}

export async function assignCaseResponsible(id, responsableId, user, metadata) {
  const currentCase = await getCase(id, user);
  const result = await casosRepository.assignResponsible(currentCase, responsableId, user, metadata);
  if (result.outcome === "RESPONSIBLE_UNAVAILABLE") throw new AppError(422, "El responsable no existe o está inactivo", "CASE_RESPONSIBLE_UNAVAILABLE");
  if (result.outcome === "RESPONSIBLE_OUT_OF_SCOPE") throw new AppError(422, "El responsable pertenece a otra institución", "CASE_RESPONSIBLE_OUT_OF_SCOPE");
  if (result.outcome === "CONCURRENT_CONFLICT") throw new AppError(409, "El responsable cambió durante la operación", "CASE_CONCURRENT_CONFLICT");
  return { case: result.case, idempotent: result.outcome === "UNCHANGED" };
}

export async function transitionCase(id, nextState, user, requestMetadata) {
  const currentCase = await getCase(id, user);
  validateCaseTransition(currentCase, nextState, user);
  const result = await casosRepository.transition(id, currentCase.estado, nextState, nextActions[nextState], user, requestMetadata);
  if (result.outcome === "CONCURRENT_CONFLICT") throw new AppError(409, "El caso cambió de estado durante la operación", "CASE_CONCURRENT_CONFLICT");
  return result.case;
}

export function validateCaseTransition(currentCase, nextState, user) {
  if (!(transitions[currentCase.estado] ?? []).includes(nextState)) {
    throw new AppError(422, `Transición no permitida: ${currentCase.estado} → ${nextState}`, "CASE_TRANSITION_NOT_ALLOWED");
  }
  const emergencyStates = ["EMERGENCIA_IDENTIFICADA", "ACTIVACION_URGENTE_REALIZADA", "TRANSFERENCIA_EN_CURSO", "TRANSFERENCIA_CONFIRMADA"];
  if (emergencyStates.includes(nextState) && !["ADMIN", "PROFESIONAL_SEGURIDAD"].includes(user.role)) {
    throw new AppError(403, "La transición de emergencia requiere un profesional autorizado", "EMERGENCY_ROLE_REQUIRED");
  }
  if (nextState === "CASO_CERRADO" && !currentCase.cierreHabilitado) {
    throw new AppError(422, "No se cumplen los criterios documentados de cierre", "CASE_CLOSURE_REQUIREMENTS_NOT_MET");
  }
}

export function nextActionForState(state) { return nextActions[state]; }

export { transitions as allowedCaseTransitions };
