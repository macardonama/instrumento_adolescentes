import { z } from "zod";

export const createSeguimientoSchema = z.object({
  fechaProgramada: z.string().datetime({ offset: true }),
  responsableId: z.string().uuid(),
}).strict().superRefine(({ fechaProgramada }, ctx) => {
  if (new Date(fechaProgramada) <= new Date()) ctx.addIssue({ code: "custom", path: ["fechaProgramada"], message: "La fecha programada debe ser futura" });
});

export const completeSeguimientoSchema = z.object({
  resultado: z.string().trim().min(1).max(5000),
  proximaAccion: z.string().trim().min(1).max(500).nullable().optional(),
  proximaFecha: z.string().datetime({ offset: true }).nullable().optional(),
}).strict().superRefine(({ proximaAccion, proximaFecha }, ctx) => {
  if ((proximaAccion && !proximaFecha) || (!proximaAccion && proximaFecha)) ctx.addIssue({ code: "custom", message: "La próxima acción y fecha deben registrarse juntas" });
  if (proximaFecha && new Date(proximaFecha) <= new Date()) ctx.addIssue({ code: "custom", path: ["proximaFecha"], message: "La próxima fecha debe ser futura" });
});

export const cancelSeguimientoSchema = z.object({ motivo: z.string().trim().min(1).max(5000) }).strict();
