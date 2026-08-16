import { z } from "zod";

export const caseStates = [
  "APLICACION_RECIBIDA", "CLASIFICACION_REALIZADA", "ALERTA_PENDIENTE_REVISION", "VALORACION_SEGURIDAD_EN_CURSO",
  "RUTA_ABIERTA", "CONTACTO_INICIAL_REALIZADO", "REMISION_REALIZADA", "CONTACTO_RECEPTOR_CONFIRMADO",
  "ATENCION_VALORACION_CONFIRMADA", "SEGUIMIENTO_ACTIVO", "CIERRE_PENDIENTE", "CASO_CERRADO",
  "EMERGENCIA_IDENTIFICADA", "ACTIVACION_URGENTE_REALIZADA", "TRANSFERENCIA_EN_CURSO", "TRANSFERENCIA_CONFIRMADA",
];

export const transitionSchema = z.object({ estado: z.enum(caseStates) }).strict();
export const assignResponsibleSchema = z.object({ responsableId: z.string().uuid().nullable() }).strict();
export const listCasesSchema = z.object({
  estado: z.enum(caseStates).optional(),
  institucionId: z.string().uuid().optional(),
  responsableId: z.string().uuid().optional(),
}).strict();
