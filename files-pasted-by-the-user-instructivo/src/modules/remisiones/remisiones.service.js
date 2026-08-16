import { AppError } from "../../utils/app-error.js";
import { getCase } from "../casos/casos.service.js";
import { remisionesRepository } from "./remisiones.repository.js";

export async function listRemisiones(caseId, user) {
  await getCase(caseId, user);
  return remisionesRepository.listByCase(caseId);
}

export async function getRemision(id, user) {
  const remision = await remisionesRepository.findById(id);
  if (!remision) throw new AppError(404, "Remisión no encontrada", "REFERRAL_NOT_FOUND");
  await getCase(remision.casoId, user);
  return remision;
}

export async function createRemision(caseId, data, user, requestMetadata) {
  const currentCase = await getCase(caseId, user);
  if (!["CONTACTO_INICIAL_REALIZADO", "REMISION_REALIZADA"].includes(currentCase.estado)) {
    throw new AppError(422, "El caso no está listo para registrar una remisión", "CASE_NOT_READY_FOR_REFERRAL");
  }
  const result = await remisionesRepository.create(currentCase, data, user, requestMetadata);
  if (result.outcome === "SERVICE_UNAVAILABLE") throw new AppError(422, "El servicio del directorio no existe o está inactivo", "DIRECTORY_SERVICE_UNAVAILABLE");
  if (result.outcome === "CASE_STATE_CONFLICT") throw new AppError(409, "El caso cambió mientras se registraba la remisión", "CASE_CONCURRENT_CONFLICT");
  return result.remision;
}

export async function confirmRemision(id, data, user, requestMetadata) {
  const existing = await getRemision(id, user);
  const result = await remisionesRepository.confirm(existing.id, data, user, requestMetadata);
  if (result.outcome === "NOT_FOUND") throw new AppError(404, "Remisión no encontrada", "REFERRAL_NOT_FOUND");
  if (result.outcome === "CONCURRENT_CONFLICT") throw new AppError(409, "La remisión cambió durante la confirmación", "REFERRAL_CONCURRENT_CONFLICT");
  if (result.outcome === "CASE_STATE_CONFLICT") throw new AppError(409, "El caso cambió durante la confirmación", "CASE_CONCURRENT_CONFLICT");
  return { referral: result.remision, idempotent: result.outcome === "ALREADY_CONFIRMED" };
}
