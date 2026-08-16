import { z } from "zod";
import { booleanQuery } from "../../utils/validation.js";

const roles = ["ADMIN", "SECRETARIA_SALUD", "RESPONSABLE_INSTITUCIONAL", "PROFESIONAL_SEGURIDAD"];
const baseFields = {
  nombre: z.string().trim().min(2).max(150),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  rol: z.enum(roles),
  institucionId: z.string().uuid().nullable().optional(),
  activo: z.boolean().optional(),
};

export const createUsuarioSchema = z.object({ ...baseFields, password: z.string().min(12).max(128) }).strict();
export const updateUsuarioSchema = z.object({ ...baseFields, password: z.string().min(12).max(128).optional() }).partial().strict()
  .refine((data) => Object.keys(data).length > 0, "Debe enviar al menos un campo");
export const listUsuariosSchema = z.object({ rol: z.enum(roles).optional(), activo: booleanQuery, institucionId: z.string().uuid().optional() }).strict();
