import { AppError } from "../../utils/app-error.js";
import { getCase, nextActionForState, validateCaseTransition } from "../casos/casos.service.js";
import { rutasRepository } from "./rutas.repository.js";

export async function listActions(caseId, user) {
  await getCase(caseId, user);
  return rutasRepository.listActions(caseId);
}

export async function recordAction(caseId, data, user, requestMetadata) {
  const currentCase = await getCase(caseId, user);
  if (data.estadoPosterior && data.estadoPosterior !== currentCase.estado) {
    validateCaseTransition(currentCase, data.estadoPosterior, user);
  }
  const nextAction = data.estadoPosterior && data.estadoPosterior !== currentCase.estado
    ? nextActionForState(data.estadoPosterior)
    : currentCase.proximaAccion;
  const result = await rutasRepository.recordAction(currentCase, data, nextAction, user, requestMetadata);
  if (result.outcome === "CONCURRENT_CONFLICT") throw new AppError(409, "El caso cambió mientras se registraba la acción", "CASE_CONCURRENT_CONFLICT");
  return { action: result.action, case: result.case };
}
