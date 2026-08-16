import { z } from "zod";

export const vulnerabilityTypes = ["VIOLENCIA_INTRAFAMILIAR", "MALTRATO", "ABUSO", "EXPLOTACION", "NEGLIGENCIA_GRAVE", "OTRA_VULNERACION"];

export const createProtectionRouteSchema = z.object({
  tipoVulneracion: z.enum(vulnerabilityTypes),
  descripcion: z.string().trim().min(1).max(5000),
}).strict();

export const createProtectionActionSchema = z.object({
  tipo: z.string().trim().min(2).max(100).regex(/^[A-Z][A-Z0-9_]*$/),
  descripcion: z.string().trim().min(1).max(5000),
}).strict();

export const closeProtectionRouteSchema = z.object({
  motivoCierre: z.string().trim().min(1).max(5000),
}).strict();
