import { AppError } from "../../utils/app-error.js";
import { auditoriaRepository } from "./auditoria.repository.js";

export function listAudit(filters) {
  const { desde, hasta, limite, ...where } = filters;
  if (desde || hasta) where.createdAt = { ...(desde ? { gte: new Date(desde) } : {}), ...(hasta ? { lte: new Date(hasta) } : {}) };
  return auditoriaRepository.list(where, limite);
}

export async function getAudit(id) {
  const entry = await auditoriaRepository.findById(id);
  if (!entry) throw new AppError(404, "Registro de auditoría no encontrado", "AUDIT_NOT_FOUND");
  return entry;
}
