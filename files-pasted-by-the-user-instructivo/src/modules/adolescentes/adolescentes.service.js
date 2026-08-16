import { AppError } from "../../utils/app-error.js";
import { adolescentesRepository } from "./adolescentes.repository.js";

function assertScope(user, institutionId) {
  if (user.role === "RESPONSABLE_INSTITUCIONAL" && user.institutionId !== institutionId) {
    throw new AppError(403, "No puede acceder a otra institución", "CROSS_INSTITUTION_ACCESS");
  }
}

export async function getAdolescente(id, user) {
  const adolescent = await adolescentesRepository.findById(id);
  if (!adolescent) throw new AppError(404, "Adolescente no encontrado", "ADOLESCENT_NOT_FOUND");
  assertScope(user, adolescent.institucionId);
  return adolescent;
}
export function listAdolescentes(filters, user) {
  const where = { ...filters };
  if (user.role === "RESPONSABLE_INSTITUCIONAL") {
    if (!user.institutionId) throw new AppError(403, "Usuario sin institución asignada", "INSTITUTION_REQUIRED");
    where.institucionId = user.institutionId;
  }
  return adolescentesRepository.list(where);
}
