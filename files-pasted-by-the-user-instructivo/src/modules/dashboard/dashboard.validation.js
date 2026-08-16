import { z } from "zod";

export const dashboardFiltersSchema = z.object({
  desde: z.string().datetime({ offset: true }).optional(),
  hasta: z.string().datetime({ offset: true }).optional(),
  institucionId: z.string().uuid().optional(),
  agrupacion: z.enum(["dia", "semana", "mes"]).default("dia"),
}).strict().superRefine(({ desde, hasta }, ctx) => {
  if (desde && hasta && new Date(desde) > new Date(hasta)) ctx.addIssue({ code: "custom", message: "El rango de fechas es inválido" });
});
