CREATE TYPE "SeguimientoEstado" AS ENUM ('PROGRAMADO', 'REALIZADO', 'VENCIDO', 'CANCELADO');

CREATE TABLE "seguimientos" (
    "id" UUID NOT NULL,
    "casoId" UUID NOT NULL,
    "fechaProgramada" TIMESTAMP(3) NOT NULL,
    "fechaRealizada" TIMESTAMP(3),
    "resultado" TEXT,
    "proximaAccion" TEXT,
    "proximaFecha" TIMESTAMP(3),
    "responsableId" UUID NOT NULL,
    "estado" "SeguimientoEstado" NOT NULL DEFAULT 'PROGRAMADO',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seguimientos_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "seguimientos_resultado_check" CHECK ("resultado" IS NULL OR char_length(btrim("resultado")) BETWEEN 1 AND 5000),
    CONSTRAINT "seguimientos_proxima_accion_check" CHECK ("proximaAccion" IS NULL OR char_length(btrim("proximaAccion")) BETWEEN 1 AND 500),
    CONSTRAINT "seguimientos_proxima_consistente_check" CHECK (("proximaAccion" IS NULL AND "proximaFecha" IS NULL) OR ("proximaAccion" IS NOT NULL AND "proximaFecha" IS NOT NULL)),
    CONSTRAINT "seguimientos_realizado_consistente_check" CHECK (("estado" = 'REALIZADO' AND "fechaRealizada" IS NOT NULL AND "resultado" IS NOT NULL) OR ("estado" <> 'REALIZADO' AND "fechaRealizada" IS NULL)),
    CONSTRAINT "seguimientos_fecha_realizada_check" CHECK ("fechaRealizada" IS NULL OR "fechaRealizada" >= "createdAt")
);

CREATE INDEX "seguimientos_casoId_fechaProgramada_idx" ON "seguimientos"("casoId", "fechaProgramada");
CREATE INDEX "seguimientos_estado_fechaProgramada_idx" ON "seguimientos"("estado", "fechaProgramada");
CREATE INDEX "seguimientos_responsableId_estado_idx" ON "seguimientos"("responsableId", "estado");

ALTER TABLE "seguimientos" ADD CONSTRAINT "seguimientos_casoId_fkey" FOREIGN KEY ("casoId") REFERENCES "casos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "seguimientos" ADD CONSTRAINT "seguimientos_responsableId_fkey" FOREIGN KEY ("responsableId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

DROP INDEX "remisiones_recepcionConfirmada_idx";
CREATE INDEX "remisiones_recepcionConfirmada_fechaRemision_idx" ON "remisiones"("recepcionConfirmada", "fechaRemision");
ALTER TABLE "remisiones" ALTER COLUMN "fechaRemision" SET DEFAULT CURRENT_TIMESTAMP;
