import { z } from "zod";
import { booleanQuery } from "../../utils/validation.js";

const fields = {
  nombre: z.string().trim().min(2).max(150),
  codigo: z.string().trim().min(2).max(50).regex(/^[A-Za-z0-9_-]+$/).transform((value) => value.toUpperCase()),
  tipo: z.string().trim().min(2).max(80),
  direccion: z.string().trim().max(250).nullable().optional(),
  municipio: z.string().trim().min(2).max(100),
  activa: z.boolean().optional(),
};

export const createInstitucionSchema = z.object(fields).strict();
export const updateInstitucionSchema = z.object(fields).partial().strict().refine((data) => Object.keys(data).length > 0, "Debe enviar al menos un campo");
export const listInstitucionesSchema = z.object({ activa: booleanQuery, municipio: z.string().trim().max(100).optional() }).strict();
