import { AppError } from "../../utils/app-error.js";
import { alertasRepository } from "./alertas.repository.js";

function assertInstitutionScope(user, institutionId) {
  if (user.role === "RESPONSABLE_INSTITUCIONAL" && user.institutionId !== institutionId) {
    throw new AppError(403, "No puede acceder a alertas de otra institución", "CROSS_INSTITUTION_ACCESS");
  }
}

export function listAlertas(filters, user) {
  const { institucionId, ...directFilters } = filters;
  const where = { ...directFilters };
  if (user.role === "RESPONSABLE_INSTITUCIONAL") {
    if (!user.institutionId) throw new AppError(403, "Usuario sin institución asignada", "INSTITUTION_REQUIRED");
    if (institucionId && institucionId !== user.institutionId) throw new AppError(403, "No puede consultar otra institución", "CROSS_INSTITUTION_ACCESS");
    where.aplicacion = { institucionId: user.institutionId };
  } else if (institucionId) {
    where.aplicacion = { institucionId };
  }
  return alertasRepository.list(where);
}

export async function getAlerta(id, user) {
  const alert = await alertasRepository.findById(id);
  if (!alert) throw new AppError(404, "Alerta no encontrada", "ALERT_NOT_FOUND");
  assertInstitutionScope(user, alert.aplicacion.institucionId);
  return alert;
}

export async function assumeAlerta(id, user, requestMetadata) {
  const result = await alertasRepository.assume(id, user, requestMetadata);
  if (result.outcome === "NOT_FOUND") throw new AppError(404, "Alerta no encontrada", "ALERT_NOT_FOUND");
  if (result.outcome === "ASSIGNED_TO_OTHER") throw new AppError(409, "La alerta ya fue asumida por otro profesional", "ALERT_ALREADY_ASSIGNED");
  if (result.outcome === "INVALID_STATE") throw new AppError(409, "La alerta no puede asumirse en su estado actual", "ALERT_STATE_CONFLICT");
  return { alert: result.alert, idempotent: result.outcome === "ALREADY_ASSIGNED_TO_USER" };
}
