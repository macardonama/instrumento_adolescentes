import { AppError } from "../../utils/app-error.js";
import { getCase } from "../casos/casos.service.js";
import { proteccionRepository } from "./proteccion.repository.js";

export async function listProtectionRoutes(caseId, user) {
  await getCase(caseId, user);
  return proteccionRepository.listByCase(caseId);
}

export async function getProtectionRoute(id, user) {
  const route = await proteccionRepository.findById(id);
  if (!route) throw new AppError(404, "Ruta de protección no encontrada", "PROTECTION_ROUTE_NOT_FOUND");
  await getCase(route.casoId, user);
  return route;
}

export async function createProtectionRoute(caseId, data, user, metadata) {
  const currentCase = await getCase(caseId, user);
  return proteccionRepository.create(currentCase, data, user, metadata);
}

export async function addProtectionAction(id, data, user, metadata) {
  const route = await getProtectionRoute(id, user);
  const result = await proteccionRepository.addAction(route, data, user, metadata);
  if (result.outcome === "CLOSED") throw new AppError(422, "No se pueden agregar acciones a una ruta cerrada", "PROTECTION_ROUTE_CLOSED");
  return result.action;
}

export async function closeProtectionRoute(id, reason, user, metadata) {
  const route = await getProtectionRoute(id, user);
  const result = await proteccionRepository.close(route, reason, user, metadata);
  if (result.outcome === "CONCURRENT_CONFLICT") throw new AppError(409, "La ruta cambió durante la operación", "PROTECTION_ROUTE_CONCURRENT_CONFLICT");
  return { protectionRoute: result.route, idempotent: result.outcome === "ALREADY_CLOSED" };
}
