import { AppError } from "../../utils/app-error.js";
import { getCase } from "../casos/casos.service.js";
import { seguimientosRepository } from "./seguimientos.repository.js";

export async function listSeguimientos(caseId, user) {
  await getCase(caseId, user);
  const items = await seguimientosRepository.listByCase(caseId);
  const now = new Date();
  return items.map((item) => item.estado === "PROGRAMADO" && item.fechaProgramada < now ? { ...item, estado: "VENCIDO" } : item);
}

export async function listOverdue(user) {
  const where = {};
  if (user.role === "RESPONSABLE_INSTITUCIONAL") {
    if (!user.institutionId) throw new AppError(403, "Usuario sin institución asignada", "INSTITUTION_REQUIRED");
    where.caso = { institucionId: user.institutionId };
  }
  if (user.role === "PROFESIONAL_SEGURIDAD") where.responsableId = user.id;
  const items = await seguimientosRepository.listOverdue(where);
  return items.map((item) => ({ ...item, estado: "VENCIDO" }));
}

export async function getSeguimiento(id, user) {
  const item = await seguimientosRepository.findById(id);
  if (!item) throw new AppError(404, "Seguimiento no encontrado", "FOLLOWUP_NOT_FOUND");
  await getCase(item.casoId, user);
  return item.estado === "PROGRAMADO" && item.fechaProgramada < new Date() ? { ...item, estado: "VENCIDO" } : item;
}

export async function createSeguimiento(caseId, data, user, metadata) {
  const currentCase = await getCase(caseId, user);
  if (!["CONTACTO_INICIAL_REALIZADO", "ATENCION_VALORACION_CONFIRMADA", "SEGUIMIENTO_ACTIVO"].includes(currentCase.estado)) {
    throw new AppError(422, "El caso no está listo para programar seguimiento", "CASE_NOT_READY_FOR_FOLLOWUP");
  }
  const result = await seguimientosRepository.create(currentCase, data, user, metadata);
  if (result.outcome === "RESPONSIBLE_UNAVAILABLE") throw new AppError(422, "El responsable no existe o está inactivo", "FOLLOWUP_RESPONSIBLE_UNAVAILABLE");
  if (result.outcome === "RESPONSIBLE_OUT_OF_SCOPE") throw new AppError(422, "El responsable pertenece a otra institución", "FOLLOWUP_RESPONSIBLE_OUT_OF_SCOPE");
  if (result.outcome === "CASE_STATE_CONFLICT") throw new AppError(409, "El caso cambió durante la programación", "CASE_CONCURRENT_CONFLICT");
  return result.seguimiento;
}

export async function completeSeguimiento(id, data, user, metadata) {
  await getSeguimiento(id, user);
  const result = await seguimientosRepository.complete(id, data, user, metadata);
  if (result.outcome === "CANCELLED") throw new AppError(422, "Un seguimiento cancelado no puede marcarse realizado", "FOLLOWUP_CANCELLED");
  if (result.outcome === "CONCURRENT_CONFLICT") throw new AppError(409, "El seguimiento cambió durante la operación", "FOLLOWUP_CONCURRENT_CONFLICT");
  return { followup: result.seguimiento, idempotent: result.outcome === "ALREADY_COMPLETED" };
}

export async function cancelSeguimiento(id, reason, user, metadata) {
  await getSeguimiento(id, user);
  const result = await seguimientosRepository.cancel(id, reason, user, metadata);
  if (result.outcome === "COMPLETED") throw new AppError(422, "Un seguimiento realizado no puede cancelarse", "FOLLOWUP_ALREADY_COMPLETED");
  if (result.outcome === "CONCURRENT_CONFLICT") throw new AppError(409, "El seguimiento cambió durante la operación", "FOLLOWUP_CONCURRENT_CONFLICT");
  return { followup: result.seguimiento, idempotent: result.outcome === "ALREADY_CANCELLED" };
}
