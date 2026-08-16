import { z } from "zod";

export const listAuditSchema = z.object({
  accion: z.string().trim().max(100).optional(),
  entidad: z.string().trim().max(100).optional(),
  entidadId: z.string().uuid().optional(),
  usuarioId: z.string().uuid().optional(),
  desde: z.string().datetime({ offset: true }).optional(),
  hasta: z.string().datetime({ offset: true }).optional(),
  limite: z.coerce.number().int().min(1).max(100).default(50),
}).strict().superRefine(({ desde, hasta }, ctx) => {
  if (desde && hasta && new Date(desde) > new Date(hasta)) ctx.addIssue({ code: "custom", message: "El rango de fechas es inválido" });
});
