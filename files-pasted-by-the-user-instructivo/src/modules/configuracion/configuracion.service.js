import { AppError } from "../../utils/app-error.js";
import { configuracionRepository } from "./configuracion.repository.js";

function validateTypedValue(tipo, valor) {
  const valid = tipo === "STRING" ? typeof valor === "string"
    : tipo === "NUMBER" ? typeof valor === "number" && Number.isFinite(valor)
      : tipo === "BOOLEAN" ? typeof valor === "boolean"
        : tipo === "JSON" && typeof valor === "object" && valor !== null;
  if (!valid) throw new AppError(422, "El valor no corresponde al tipo declarado", "CONFIG_VALUE_TYPE_MISMATCH");
}

export function listConfiguraciones(filters) { return configuracionRepository.list(filters); }
export async function getConfiguracion(id) {
  const config = await configuracionRepository.findById(id);
  if (!config) throw new AppError(404, "Configuración no encontrada", "CONFIG_NOT_FOUND");
  return config;
}
export async function createConfiguracion(data, actor, metadata) {
  validateTypedValue(data.tipo, data.valor);
  if (await configuracionRepository.findByKey(data.clave)) throw new AppError(409, "La clave ya existe", "CONFIG_KEY_CONFLICT");
  return configuracionRepository.create({ ...data, updatedBy: actor.id }, actor, metadata);
}
export async function updateConfiguracion(id, data, actor, metadata) {
  const current = await configuracionRepository.findById(id);
  if (!current) throw new AppError(404, "Configuración no encontrada", "CONFIG_NOT_FOUND");
  const nextType = data.tipo ?? current.tipo;
  const nextValue = Object.hasOwn(data, "valor") ? data.valor : current.valor;
  validateTypedValue(nextType, nextValue);
  if (data.clave) {
    const existing = await configuracionRepository.findByKey(data.clave);
    if (existing && existing.id !== id) throw new AppError(409, "La clave ya existe", "CONFIG_KEY_CONFLICT");
  }
  return configuracionRepository.update(id, { ...data, updatedBy: actor.id }, actor, metadata);
}
