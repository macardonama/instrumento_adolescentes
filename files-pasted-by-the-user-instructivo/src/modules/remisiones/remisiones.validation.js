import { z } from "zod";

export const createRemisionSchema = z.object({
  servicioId: z.string().uuid(),
  institucionReceptora: z.string().trim().min(2).max(200),
  profesionalReceptor: z.string().trim().max(200).nullable().optional(),
  observaciones: z.string().trim().max(5000).nullable().optional(),
}).strict();

export const confirmRemisionSchema = z.object({
  profesionalReceptor: z.string().trim().min(2).max(200).optional(),
  observaciones: z.string().trim().max(5000).nullable().optional(),
}).strict();
