import { AppError } from "../../utils/app-error.js";
import { institucionesRepository } from "./instituciones.repository.js";

function assertInstitutionScope(user, institutionId) {
  if (user.role === "RESPONSABLE_INSTITUCIONAL" && user.institutionId !== institutionId) {
    throw new AppError(403, "No puede acceder a otra institución", "CROSS_INSTITUTION_ACCESS");
  }
}

export function listInstituciones(filters, user) {
  const where = { ...filters };
  if (user.role === "RESPONSABLE_INSTITUCIONAL") {
    if (!user.institutionId) throw new AppError(403, "Usuario sin institución asignada", "INSTITUTION_REQUIRED");
    where.id = user.institutionId;
  }
  return institucionesRepository.list(where);
}

export async function getInstitucion(id, user) {
  assertInstitutionScope(user, id);
  const institution = await institucionesRepository.findById(id);
  if (!institution) throw new AppError(404, "Institución no encontrada", "INSTITUTION_NOT_FOUND");
  return institution;
}

export async function createInstitucion(data) {
  if (await institucionesRepository.findByCode(data.codigo)) {
    throw new AppError(409, "Ya existe una institución con ese código", "INSTITUTION_CODE_CONFLICT");
  }
  return institucionesRepository.create(data);
}

export async function updateInstitucion(id, data) {
  if (!(await institucionesRepository.findById(id))) throw new AppError(404, "Institución no encontrada", "INSTITUTION_NOT_FOUND");
  if (data.codigo) {
    const existing = await institucionesRepository.findByCode(data.codigo);
    if (existing && existing.id !== id) throw new AppError(409, "Ya existe una institución con ese código", "INSTITUTION_CODE_CONFLICT");
  }
  return institucionesRepository.update(id, data);
}
