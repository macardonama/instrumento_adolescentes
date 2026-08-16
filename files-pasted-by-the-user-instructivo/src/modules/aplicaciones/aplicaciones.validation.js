import { z } from "zod";

const respuestaSchema = z.object({
  pregunta: z.number().int().min(1).max(20),
  valor: z.number().int(),
}).strict().superRefine(({ pregunta, valor }, ctx) => {
  const max = pregunta <= 6 ? 3 : 4;
  if (valor < 0 || valor > max) {
    ctx.addIssue({ code: "custom", path: ["valor"], message: `P${pregunta} debe estar entre 0 y ${max}` });
  }
});

export const createAplicacionSchema = z.object({
  codigoAdolescente: z.string().trim().min(1).max(100),
  edad: z.number().int().min(1).max(120),
  institucionId: z.string().uuid(),
  lugarAplicacion: z.string().trim().min(2).max(100).regex(/^[A-Z][A-Z0-9_]*$/),
  versionInstrumento: z.string().trim().min(1).max(50).default("IPBAM-20-1.0"),
  fechaInicio: z.string().datetime({ offset: true }).optional(),
  respuestas: z.array(respuestaSchema).max(20),
}).strict().superRefine(({ respuestas }, ctx) => {
  const seen = new Set();
  respuestas.forEach(({ pregunta }, index) => {
    if (seen.has(pregunta)) ctx.addIssue({ code: "custom", path: ["respuestas", index, "pregunta"], message: `P${pregunta} está duplicada` });
    seen.add(pregunta);
  });
}).superRefine(({ fechaInicio }, ctx) => {
  if (fechaInicio && new Date(fechaInicio) > new Date()) {
    ctx.addIssue({ code: "custom", path: ["fechaInicio"], message: "La fecha de inicio no puede estar en el futuro" });
  }
});

export const listAplicacionesSchema = z.object({
  institucionId: z.string().uuid().optional(),
  adolescenteId: z.string().uuid().optional(),
  estado: z.enum(["RECIBIDA_COMPLETA", "RECIBIDA_INCOMPLETA"]).optional(),
}).strict();
