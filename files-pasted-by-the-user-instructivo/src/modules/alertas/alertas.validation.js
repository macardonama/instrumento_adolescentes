import { z } from "zod";

export const listAlertasSchema = z.object({
  estado: z.enum(["SIN_RESPONSABLE", "PENDIENTE_VALORACION", "EN_VALORACION", "RESUELTA"]).optional(),
  institucionId: z.string().uuid().optional(),
  responsableId: z.string().uuid().optional(),
}).strict();
