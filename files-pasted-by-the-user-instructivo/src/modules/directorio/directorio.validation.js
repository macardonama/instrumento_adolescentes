import { z } from "zod";
import { booleanQuery } from "../../utils/validation.js";

const fields = {
  nombre: z.string().trim().min(2).max(150),
  tipo: z.string().trim().min(2).max(100),
  usoPrincipal: z.string().trim().min(2).max(300),
  formaAcceso: z.string().trim().min(2).max(300),
  telefono: z.string().trim().max(80).nullable().optional(),
  direccion: z.string().trim().max(250).nullable().optional(),
  horario: z.string().trim().max(250).nullable().optional(),
  territorio: z.string().trim().min(2).max(150),
  activo: z.boolean().optional(),
};

export const createServicioSchema = z.object(fields).strict();
export const updateServicioSchema = z.object(fields).partial().strict().refine((data) => Object.keys(data).length > 0, "Debe enviar al menos un campo");
export const listServiciosSchema = z.object({ activo: booleanQuery, tipo: z.string().trim().max(100).optional(), territorio: z.string().trim().max(150).optional() }).strict();
