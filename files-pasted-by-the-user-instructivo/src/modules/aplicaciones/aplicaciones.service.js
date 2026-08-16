import { AppError } from "../../utils/app-error.js";
import { institucionesRepository } from "../instituciones/instituciones.repository.js";
import { evaluatePartialApplication } from "../motorReglas/motorReglas.service.js";
import { aplicacionesRepository } from "./aplicaciones.repository.js";

function assertInstitutionScope(user, institutionId) {
  if (user.role === "RESPONSABLE_INSTITUCIONAL" && user.institutionId !== institutionId) {
    throw new AppError(403, "No puede operar sobre otra institución", "CROSS_INSTITUTION_ACCESS");
  }
}

export async function createAplicacion(data, user) {
  assertInstitutionScope(user, data.institucionId);
  const institution = await institucionesRepository.findById(data.institucionId);
  if (!institution || !institution.activa) throw new AppError(422, "La institución no existe o está inactiva", "INSTITUTION_UNAVAILABLE");
  const ruleResult = evaluatePartialApplication(data.respuestas);
  return aplicacionesRepository.createWithResponses({ ...data, ruleResult });
}

export async function getAplicacion(id, user) {
  const application = await aplicacionesRepository.findById(id);
  if (!application) throw new AppError(404, "Aplicación no encontrada", "APPLICATION_NOT_FOUND");
  assertInstitutionScope(user, application.institucionId);
  return application;
}

export function listAplicaciones(filters, user) {
  const where = { ...filters };
  if (user.role === "RESPONSABLE_INSTITUCIONAL") {
    if (!user.institutionId) throw new AppError(403, "Usuario sin institución asignada", "INSTITUTION_REQUIRED");
    if (where.institucionId && where.institucionId !== user.institutionId) throw new AppError(403, "No puede consultar otra institución", "CROSS_INSTITUTION_ACCESS");
    where.institucionId = user.institutionId;
  }
  return aplicacionesRepository.list(where);
}
