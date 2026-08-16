import bcrypt from "bcryptjs";
import { AppError } from "../../utils/app-error.js";
import { institucionesRepository } from "../instituciones/instituciones.repository.js";
import { usuariosRepository } from "./usuarios.repository.js";

async function validateInstitution(id) {
  if (!id) return;
  const institution = await institucionesRepository.findById(id);
  if (!institution) throw new AppError(422, "La institución indicada no existe", "INSTITUTION_INVALID");
}

export function listUsuarios(filters) { return usuariosRepository.list(filters); }
export async function getUsuario(id) {
  const user = await usuariosRepository.findById(id);
  if (!user) throw new AppError(404, "Usuario no encontrado", "USER_NOT_FOUND");
  return user;
}
export async function createUsuario(data) {
  if (await usuariosRepository.findByEmail(data.email)) throw new AppError(409, "El correo ya está registrado", "EMAIL_CONFLICT");
  await validateInstitution(data.institucionId);
  const { password, ...userData } = data;
  return usuariosRepository.create({ ...userData, passwordHash: await bcrypt.hash(password, 12) });
}
export async function updateUsuario(id, data, actor) {
  if (!(await usuariosRepository.findById(id))) throw new AppError(404, "Usuario no encontrado", "USER_NOT_FOUND");
  if (data.email) {
    const existing = await usuariosRepository.findByEmail(data.email);
    if (existing && existing.id !== id) throw new AppError(409, "El correo ya está registrado", "EMAIL_CONFLICT");
  }
  if (data.institucionId) await validateInstitution(data.institucionId);
  if (id === actor.id && data.activo === false) throw new AppError(409, "No puede desactivar su propia cuenta", "SELF_DEACTIVATION_BLOCKED");
  const { password, ...userData } = data;
  if (password) userData.passwordHash = await bcrypt.hash(password, 12);
  return usuariosRepository.update(id, userData);
}
