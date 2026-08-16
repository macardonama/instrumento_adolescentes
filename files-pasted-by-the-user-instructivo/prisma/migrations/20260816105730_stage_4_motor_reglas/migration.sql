-- CreateEnum
CREATE TYPE "BandaSintomasContexto" AS ENUM ('BAJO', 'INTERMEDIO', 'ELEVADO');
CREATE TYPE "BandaSatisfaccion" AS ENUM ('BAJA', 'INTERMEDIA', 'ALTA');
CREATE TYPE "BandaAfrontamiento" AS ENUM ('BAJO', 'INTERMEDIO', 'ALTO');
CREATE TYPE "NivelRecursos" AS ENUM ('BAJOS', 'INTERMEDIOS', 'ALTOS');
CREATE TYPE "PerfilOperativo" AS ENUM ('BIENESTAR_PRESERVADO', 'RECURSOS_MODERADOS', 'VULNERABILIDAD_GLOBAL', 'BAJO_BIENESTAR_INDIVIDUAL_FAMILIAR', 'RECURSOS_MIXTOS');

-- CreateTable
CREATE TABLE "resultados_aplicacion" (
    "id" UUID NOT NULL,
    "aplicacionId" UUID NOT NULL,
    "sintomasPuntaje" INTEGER NOT NULL,
    "sintomasBanda" "BandaSintomasContexto" NOT NULL,
    "safetyAlert" BOOLEAN NOT NULL,
    "satisfaccionPuntaje" INTEGER NOT NULL,
    "satisfaccionBanda" "BandaSatisfaccion" NOT NULL,
    "afrontamientoPuntaje" INTEGER NOT NULL,
    "afrontamientoBanda" "BandaAfrontamiento" NOT NULL,
    "recursosPersonales" "NivelRecursos" NOT NULL,
    "recursosFamiliaresPuntaje" INTEGER NOT NULL,
    "recursosFamiliaresBanda" "NivelRecursos" NOT NULL,
    "malestarContextualPuntaje" INTEGER NOT NULL,
    "malestarContextualBanda" "BandaSintomasContexto" NOT NULL,
    "perfilOperativo" "PerfilOperativo" NOT NULL,
    "versionAlgoritmo" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "resultados_aplicacion_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "resultados_sintomas_check" CHECK ("sintomasPuntaje" BETWEEN 0 AND 12),
    CONSTRAINT "resultados_satisfaccion_check" CHECK ("satisfaccionPuntaje" BETWEEN 0 AND 12),
    CONSTRAINT "resultados_afrontamiento_check" CHECK ("afrontamientoPuntaje" BETWEEN 0 AND 16),
    CONSTRAINT "resultados_familia_check" CHECK ("recursosFamiliaresPuntaje" BETWEEN 0 AND 20),
    CONSTRAINT "resultados_contexto_check" CHECK ("malestarContextualPuntaje" BETWEEN 0 AND 8)
);

-- CreateIndex
CREATE UNIQUE INDEX "resultados_aplicacion_aplicacionId_key" ON "resultados_aplicacion"("aplicacionId");
CREATE INDEX "resultados_aplicacion_perfilOperativo_idx" ON "resultados_aplicacion"("perfilOperativo");
CREATE INDEX "resultados_aplicacion_safetyAlert_idx" ON "resultados_aplicacion"("safetyAlert");

-- AddForeignKey
ALTER TABLE "resultados_aplicacion" ADD CONSTRAINT "resultados_aplicacion_aplicacionId_fkey" FOREIGN KEY ("aplicacionId") REFERENCES "aplicaciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
