-- CreateEnum
CREATE TYPE "AplicacionEstado" AS ENUM ('RECIBIDA_COMPLETA', 'RECIBIDA_INCOMPLETA');

-- CreateTable
CREATE TABLE "adolescentes" (
    "id" UUID NOT NULL,
    "codigo" TEXT NOT NULL,
    "edad" INTEGER NOT NULL,
    "institucionId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "adolescentes_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "adolescentes_edad_check" CHECK ("edad" BETWEEN 1 AND 120)
);

-- CreateTable
CREATE TABLE "aplicaciones" (
    "id" UUID NOT NULL,
    "adolescenteId" UUID NOT NULL,
    "institucionId" UUID NOT NULL,
    "edadAlAplicar" INTEGER NOT NULL,
    "lugarAplicacion" TEXT NOT NULL,
    "versionInstrumento" TEXT NOT NULL,
    "estado" "AplicacionEstado" NOT NULL,
    "fechaInicio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaEnvio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "aplicaciones_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "aplicaciones_edad_check" CHECK ("edadAlAplicar" BETWEEN 1 AND 120),
    CONSTRAINT "aplicaciones_fechas_check" CHECK ("fechaEnvio" >= "fechaInicio")
);

-- CreateTable
CREATE TABLE "respuestas" (
    "id" UUID NOT NULL,
    "aplicacionId" UUID NOT NULL,
    "numeroPregunta" INTEGER NOT NULL,
    "valor" INTEGER NOT NULL,
    "respondidaAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "respuestas_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "respuestas_pregunta_check" CHECK ("numeroPregunta" BETWEEN 1 AND 20),
    CONSTRAINT "respuestas_valor_check" CHECK (
      ("numeroPregunta" BETWEEN 1 AND 6 AND "valor" BETWEEN 0 AND 3)
      OR ("numeroPregunta" BETWEEN 7 AND 20 AND "valor" BETWEEN 0 AND 4)
    )
);

-- CreateIndex
CREATE INDEX "adolescentes_institucionId_idx" ON "adolescentes"("institucionId");
CREATE UNIQUE INDEX "adolescentes_institucionId_codigo_key" ON "adolescentes"("institucionId", "codigo");
CREATE INDEX "aplicaciones_adolescenteId_fechaEnvio_idx" ON "aplicaciones"("adolescenteId", "fechaEnvio");
CREATE INDEX "aplicaciones_institucionId_fechaEnvio_idx" ON "aplicaciones"("institucionId", "fechaEnvio");
CREATE INDEX "aplicaciones_estado_idx" ON "aplicaciones"("estado");
CREATE INDEX "respuestas_aplicacionId_idx" ON "respuestas"("aplicacionId");
CREATE UNIQUE INDEX "respuestas_aplicacionId_numeroPregunta_key" ON "respuestas"("aplicacionId", "numeroPregunta");

-- AddForeignKey
ALTER TABLE "adolescentes" ADD CONSTRAINT "adolescentes_institucionId_fkey" FOREIGN KEY ("institucionId") REFERENCES "instituciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "aplicaciones" ADD CONSTRAINT "aplicaciones_adolescenteId_fkey" FOREIGN KEY ("adolescenteId") REFERENCES "adolescentes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "aplicaciones" ADD CONSTRAINT "aplicaciones_institucionId_fkey" FOREIGN KEY ("institucionId") REFERENCES "instituciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "respuestas" ADD CONSTRAINT "respuestas_aplicacionId_fkey" FOREIGN KEY ("aplicacionId") REFERENCES "aplicaciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
