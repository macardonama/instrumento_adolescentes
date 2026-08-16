import { z } from "zod";
import { caseStates } from "../casos/casos.validation.js";

export const createAccionSchema = z.object({
  tipo: z.string().trim().min(2).max(100).regex(/^[A-Z][A-Z0-9_]*$/),
  descripcion: z.string().trim().min(1).max(5000),
  estadoPosterior: z.enum(caseStates).optional(),
}).strict();
