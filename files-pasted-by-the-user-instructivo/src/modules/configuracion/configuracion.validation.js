import { z } from "zod";
import { booleanQuery } from "../../utils/validation.js";

const tipo = z.enum(["STRING", "NUMBER", "BOOLEAN", "JSON"]);
const fields = {
  clave: z.string().trim().min(2).max(100).regex(/^[A-Z][A-Z0-9_]*$/),
  valor: z.json(),
  tipo,
  descripcion: z.string().trim().max(500).nullable().optional(),
  activo: z.boolean().optional(),
};

export const createConfiguracionSchema = z.object(fields).strict();
export const updateConfiguracionSchema = z.object(fields).partial().strict().refine((data) => Object.keys(data).length > 0, "Debe enviar al menos un campo");
export const listConfiguracionSchema = z.object({ activo: booleanQuery }).strict();
