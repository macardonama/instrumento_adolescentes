import { AppError } from "../../utils/app-error.js";
import { directorioRepository } from "./directorio.repository.js";

export function listServicios(filters) { return directorioRepository.list(filters); }
export async function getServicio(id) {
  const service = await directorioRepository.findById(id);
  if (!service) throw new AppError(404, "Servicio no encontrado", "DIRECTORY_SERVICE_NOT_FOUND");
  return service;
}
export function createServicio(data, actor, metadata) {
  return directorioRepository.create({ ...data, fechaUltimaActualizacion: new Date() }, actor, metadata);
}
export async function updateServicio(id, data, actor, metadata) {
  if (!(await directorioRepository.findById(id))) throw new AppError(404, "Servicio no encontrado", "DIRECTORY_SERVICE_NOT_FOUND");
  return directorioRepository.update(id, { ...data, fechaUltimaActualizacion: new Date() }, actor, metadata);
}
