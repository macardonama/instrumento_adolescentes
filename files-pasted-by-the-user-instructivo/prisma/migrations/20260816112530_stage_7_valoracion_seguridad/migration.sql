-- CreateTable
CREATE TABLE "valoraciones_seguridad" (
    "id" UUID NOT NULL,
    "alertaId" UUID NOT NULL,
    "casoId" UUID,
    "ideacionActual" BOOLEAN NOT NULL,
    "intencion" BOOLEAN NOT NULL,
    "plan" BOOLEAN NOT NULL,
    "accesoMedios" BOOLEAN NOT NULL,
    "intentoReciente" BOOLEAN NOT NULL,
    "autolesionReciente" BOOLEAN NOT NULL,
    "consumoRelevante" BOOLEAN NOT NULL,
    "agitacion" BOOLEAN NOT NULL,
    "desesperanza" BOOLEAN NOT NULL,
    "adultoProtector" BOOLEAN NOT NULL,
    "condicionesSeguridad" TEXT NOT NULL,
    "observaciones" TEXT,
    "profesionalId" UUID NOT NULL,
    "fechaValoracion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "valoraciones_seguridad_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "valoraciones_condiciones_check" CHECK (char_length(trim("condicionesSeguridad")) BETWEEN 1 AND 2000),
    CONSTRAINT "valoraciones_observaciones_check" CHECK ("observaciones" IS NULL OR char_length("observaciones") <= 5000)
);

-- CreateIndex
CREATE UNIQUE INDEX "valoraciones_seguridad_alertaId_key" ON "valoraciones_seguridad"("alertaId");
CREATE INDEX "valoraciones_seguridad_casoId_idx" ON "valoraciones_seguridad"("casoId");
CREATE INDEX "valoraciones_seguridad_profesionalId_fechaValoracion_idx" ON "valoraciones_seguridad"("profesionalId", "fechaValoracion");

-- AddForeignKey
ALTER TABLE "valoraciones_seguridad" ADD CONSTRAINT "valoraciones_seguridad_alertaId_fkey" FOREIGN KEY ("alertaId") REFERENCES "alertas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "valoraciones_seguridad" ADD CONSTRAINT "valoraciones_seguridad_profesionalId_fkey" FOREIGN KEY ("profesionalId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
