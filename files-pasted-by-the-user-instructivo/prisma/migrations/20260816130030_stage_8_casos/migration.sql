-- CreateEnum
CREATE TYPE "CasoEstado" AS ENUM (
  'APLICACION_RECIBIDA', 'CLASIFICACION_REALIZADA', 'ALERTA_PENDIENTE_REVISION', 'VALORACION_SEGURIDAD_EN_CURSO',
  'RUTA_ABIERTA', 'CONTACTO_INICIAL_REALIZADO', 'REMISION_REALIZADA', 'CONTACTO_RECEPTOR_CONFIRMADO',
  'ATENCION_VALORACION_CONFIRMADA', 'SEGUIMIENTO_ACTIVO', 'CIERRE_PENDIENTE', 'CASO_CERRADO',
  'EMERGENCIA_IDENTIFICADA', 'ACTIVACION_URGENTE_REALIZADA', 'TRANSFERENCIA_EN_CURSO', 'TRANSFERENCIA_CONFIRMADA'
);

-- CreateTable
CREATE TABLE "casos" (
    "id" UUID NOT NULL,
    "aplicacionId" UUID NOT NULL,
    "adolescenteId" UUID NOT NULL,
    "institucionId" UUID NOT NULL,
    "perfilOperativo" "PerfilOperativo",
    "safetyAlertStatus" "AlertaEstado",
    "fechaApertura" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "motivo" TEXT NOT NULL,
    "responsableActualId" UUID,
    "prioridad" TEXT,
    "estado" "CasoEstado" NOT NULL,
    "proximaAccion" TEXT NOT NULL,
    "fechaProximaAccion" TIMESTAMP(3),
    "cierreHabilitado" BOOLEAN NOT NULL DEFAULT false,
    "motivoCierreHabilitado" TEXT,
    "fechaCierre" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "casos_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "casos_cierre_fecha_check" CHECK (
      ("estado" = 'CASO_CERRADO' AND "fechaCierre" IS NOT NULL AND "cierreHabilitado" = true)
      OR ("estado" <> 'CASO_CERRADO' AND "fechaCierre" IS NULL)
    ),
    CONSTRAINT "casos_cierre_motivo_check" CHECK (
      ("cierreHabilitado" = false AND "motivoCierreHabilitado" IS NULL)
      OR ("cierreHabilitado" = true AND char_length(trim("motivoCierreHabilitado")) > 0)
    )
);

-- Indexes and primary relations
CREATE UNIQUE INDEX "casos_aplicacionId_key" ON "casos"("aplicacionId");
CREATE INDEX "casos_institucionId_estado_idx" ON "casos"("institucionId", "estado");
CREATE INDEX "casos_responsableActualId_estado_idx" ON "casos"("responsableActualId", "estado");
CREATE INDEX "casos_adolescenteId_fechaApertura_idx" ON "casos"("adolescenteId", "fechaApertura");
ALTER TABLE "casos" ADD CONSTRAINT "casos_aplicacionId_fkey" FOREIGN KEY ("aplicacionId") REFERENCES "aplicaciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "casos" ADD CONSTRAINT "casos_adolescenteId_fkey" FOREIGN KEY ("adolescenteId") REFERENCES "adolescentes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "casos" ADD CONSTRAINT "casos_institucionId_fkey" FOREIGN KEY ("institucionId") REFERENCES "instituciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "casos" ADD CONSTRAINT "casos_responsableActualId_fkey" FOREIGN KEY ("responsableActualId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Backfill one operational case for every historical application.
INSERT INTO "casos" (
  "id", "aplicacionId", "adolescenteId", "institucionId", "perfilOperativo", "safetyAlertStatus",
  "fechaApertura", "motivo", "responsableActualId", "estado", "proximaAccion", "createdAt", "updatedAt"
)
SELECT
  gen_random_uuid(), a."id", a."adolescenteId", a."institucionId", r."perfilOperativo", al."estado",
  a."createdAt",
  CASE WHEN al."id" IS NOT NULL THEN 'SENAL_SEGURIDAD_INSTRUMENTO'
       WHEN r."perfilOperativo" IS NOT NULL THEN 'CLASIFICACION_OPERATIVA'
       ELSE 'APLICACION_INCOMPLETA' END,
  al."responsableId",
  CASE WHEN al."estado" IN ('PENDIENTE_VALORACION', 'EN_VALORACION') THEN 'VALORACION_SEGURIDAD_EN_CURSO'::"CasoEstado"
       WHEN al."id" IS NOT NULL THEN 'ALERTA_PENDIENTE_REVISION'::"CasoEstado"
       WHEN r."perfilOperativo" IS NOT NULL THEN 'CLASIFICACION_REALIZADA'::"CasoEstado"
       ELSE 'APLICACION_RECIBIDA'::"CasoEstado" END,
  CASE WHEN al."id" IS NOT NULL THEN al."proximaAccion"
       WHEN r."perfilOperativo" IS NOT NULL THEN 'DEFINIR_NECESIDAD_RUTA'
       ELSE 'REVISAR_APLICACION_INCOMPLETA' END,
  a."createdAt", CURRENT_TIMESTAMP
FROM "aplicaciones" a
LEFT JOIN "resultados_aplicacion" r ON r."aplicacionId" = a."id"
LEFT JOIN "alertas" al ON al."aplicacionId" = a."id";

-- Link alerts and existing valuations to their case.
UPDATE "alertas" al SET "casoId" = c."id" FROM "casos" c WHERE c."aplicacionId" = al."aplicacionId";
UPDATE "valoraciones_seguridad" v SET "casoId" = al."casoId" FROM "alertas" al WHERE al."id" = v."alertaId";

DROP INDEX "alertas_casoId_idx";
CREATE UNIQUE INDEX "alertas_casoId_key" ON "alertas"("casoId");
ALTER TABLE "alertas" ADD CONSTRAINT "alertas_casoId_fkey" FOREIGN KEY ("casoId") REFERENCES "casos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "valoraciones_seguridad" ADD CONSTRAINT "valoraciones_seguridad_casoId_fkey" FOREIGN KEY ("casoId") REFERENCES "casos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
