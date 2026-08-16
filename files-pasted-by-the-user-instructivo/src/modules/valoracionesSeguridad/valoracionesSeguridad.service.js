import { AppError } from "../../utils/app-error.js";
import { valoracionesSeguridadRepository } from "./valoracionesSeguridad.repository.js";

export async function createValoracion(alertId, data, user, requestMetadata) {
  const result = await valoracionesSeguridadRepository.createForAlert(alertId, data, user, requestMetadata);
  if (result.outcome === "NOT_FOUND") throw new AppError(404, "Alerta no encontrada", "ALERT_NOT_FOUND");
  if (result.outcome === "ALREADY_EXISTS") throw new AppError(409, "La alerta ya tiene una valoración registrada", "VALUATION_ALREADY_EXISTS");
  if (result.outcome === "NOT_RESPONSIBLE") throw new AppError(403, "Solo el responsable actual puede valorar la alerta", "ALERT_RESPONSIBILITY_REQUIRED");
  if (result.outcome === "INVALID_STATE") throw new AppError(409, "La alerta no está pendiente de valoración", "ALERT_STATE_CONFLICT");
  if (result.outcome === "CONCURRENT_CONFLICT") throw new AppError(409, "La alerta cambió mientras se registraba la valoración", "ALERT_CONCURRENT_CONFLICT");
  return result.valuation;
}
