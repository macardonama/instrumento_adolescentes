-- CreateEnum
CREATE TYPE "AlertaTipo" AS ENUM ('SENAL_INSTRUMENTO');
CREATE TYPE "AlertaEstado" AS ENUM ('SIN_RESPONSABLE', 'PENDIENTE_VALORACION', 'EN_VALORACION', 'RESUELTA');

-- CreateTable
CREATE TABLE "alertas" (
    "id" UUID NOT NULL,
    "aplicacionId" UUID NOT NULL,
    "casoId" UUID,
    "tipo" "AlertaTipo" NOT NULL DEFAULT 'SENAL_INSTRUMENTO',
    "estado" "AlertaEstado" NOT NULL DEFAULT 'SIN_RESPONSABLE',
    "generadaAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "responsableId" UUID,
    "asumidaAt" TIMESTAMP(3),
    "resueltaAt" TIMESTAMP(3),
    "proximaAccion" TEXT NOT NULL,
    "fechaProximaAccion" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "alertas_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "alertas_asignacion_check" CHECK (
      ("estado" = 'SIN_RESPONSABLE' AND "responsableId" IS NULL AND "asumidaAt" IS NULL)
      OR ("estado" <> 'SIN_RESPONSABLE' AND "responsableId" IS NOT NULL AND "asumidaAt" IS NOT NULL)
    ),
    CONSTRAINT "alertas_resolucion_check" CHECK (
      ("estado" = 'RESUELTA' AND "resueltaAt" IS NOT NULL)
      OR ("estado" <> 'RESUELTA' AND "resueltaAt" IS NULL)
    )
);

-- CreateTable
CREATE TABLE "auditorias" (
    "id" UUID NOT NULL,
    "usuarioId" UUID,
    "accion" TEXT NOT NULL,
    "entidad" TEXT NOT NULL,
    "entidadId" UUID NOT NULL,
    "valorAnterior" JSONB,
    "valorNuevo" JSONB,
    "ip" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "auditorias_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "alertas_aplicacionId_key" ON "alertas"("aplicacionId");
CREATE INDEX "alertas_estado_generadaAt_idx" ON "alertas"("estado", "generadaAt");
CREATE INDEX "alertas_responsableId_estado_idx" ON "alertas"("responsableId", "estado");
CREATE INDEX "alertas_casoId_idx" ON "alertas"("casoId");
CREATE INDEX "auditorias_entidad_entidadId_createdAt_idx" ON "auditorias"("entidad", "entidadId", "createdAt");
CREATE INDEX "auditorias_usuarioId_createdAt_idx" ON "auditorias"("usuarioId", "createdAt");

-- AddForeignKey
ALTER TABLE "alertas" ADD CONSTRAINT "alertas_aplicacionId_fkey" FOREIGN KEY ("aplicacionId") REFERENCES "aplicaciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "alertas" ADD CONSTRAINT "alertas_responsableId_fkey" FOREIGN KEY ("responsableId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "auditorias" ADD CONSTRAINT "auditorias_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
