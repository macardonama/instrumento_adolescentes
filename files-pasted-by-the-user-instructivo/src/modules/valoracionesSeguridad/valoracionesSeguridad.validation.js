import { z } from "zod";

export const createValoracionSchema = z.object({
  ideacionActual: z.boolean(),
  intencion: z.boolean(),
  plan: z.boolean(),
  accesoMedios: z.boolean(),
  intentoReciente: z.boolean(),
  autolesionReciente: z.boolean(),
  consumoRelevante: z.boolean(),
  agitacion: z.boolean(),
  desesperanza: z.boolean(),
  adultoProtector: z.boolean(),
  condicionesSeguridad: z.string().trim().min(1).max(2000),
  observaciones: z.string().trim().max(5000).nullable().optional(),
}).strict();
