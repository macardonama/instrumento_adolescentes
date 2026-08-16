-- CreateEnum
CREATE TYPE "EstadoCalculo" AS ENUM ('COMPLETO', 'INCOMPLETO');
CREATE TYPE "EstadoTamizajeSeguridad" AS ENUM ('COMPLETO', 'INCOMPLETO');

-- Existing rows were produced only from complete P1-P20 applications.
ALTER TABLE "resultados_aplicacion"
  ADD COLUMN "afrontamientoEstado" "EstadoCalculo" NOT NULL DEFAULT 'COMPLETO',
  ADD COLUMN "faltantesNoSeguridad" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "malestarContextualEstado" "EstadoCalculo" NOT NULL DEFAULT 'COMPLETO',
  ADD COLUMN "preguntasFaltantes" INTEGER[] NOT NULL DEFAULT ARRAY[]::INTEGER[],
  ADD COLUMN "recursosFamiliaresEstado" "EstadoCalculo" NOT NULL DEFAULT 'COMPLETO',
  ADD COLUMN "recursosPersonalesEstado" "EstadoCalculo" NOT NULL DEFAULT 'COMPLETO',
  ADD COLUMN "safetyScreening" "EstadoTamizajeSeguridad" NOT NULL DEFAULT 'COMPLETO',
  ADD COLUMN "satisfaccionEstado" "EstadoCalculo" NOT NULL DEFAULT 'COMPLETO',
  ADD COLUMN "sintomasEstado" "EstadoCalculo" NOT NULL DEFAULT 'COMPLETO',
  ALTER COLUMN "sintomasPuntaje" DROP NOT NULL,
  ALTER COLUMN "sintomasBanda" DROP NOT NULL,
  ALTER COLUMN "safetyAlert" DROP NOT NULL,
  ALTER COLUMN "satisfaccionPuntaje" DROP NOT NULL,
  ALTER COLUMN "satisfaccionBanda" DROP NOT NULL,
  ALTER COLUMN "afrontamientoPuntaje" DROP NOT NULL,
  ALTER COLUMN "afrontamientoBanda" DROP NOT NULL,
  ALTER COLUMN "recursosPersonales" DROP NOT NULL,
  ALTER COLUMN "recursosFamiliaresPuntaje" DROP NOT NULL,
  ALTER COLUMN "recursosFamiliaresBanda" DROP NOT NULL,
  ALTER COLUMN "malestarContextualPuntaje" DROP NOT NULL,
  ALTER COLUMN "malestarContextualBanda" DROP NOT NULL,
  ALTER COLUMN "perfilOperativo" DROP NOT NULL;

ALTER TABLE "resultados_aplicacion"
  ALTER COLUMN "afrontamientoEstado" DROP DEFAULT,
  ALTER COLUMN "faltantesNoSeguridad" DROP DEFAULT,
  ALTER COLUMN "malestarContextualEstado" DROP DEFAULT,
  ALTER COLUMN "preguntasFaltantes" DROP DEFAULT,
  ALTER COLUMN "recursosFamiliaresEstado" DROP DEFAULT,
  ALTER COLUMN "recursosPersonalesEstado" DROP DEFAULT,
  ALTER COLUMN "safetyScreening" DROP DEFAULT,
  ALTER COLUMN "satisfaccionEstado" DROP DEFAULT,
  ALTER COLUMN "sintomasEstado" DROP DEFAULT;

ALTER TABLE "resultados_aplicacion"
  ADD CONSTRAINT "resultados_faltantes_check" CHECK ("faltantesNoSeguridad" BETWEEN 0 AND 18),
  ADD CONSTRAINT "resultados_sintomas_estado_check" CHECK (
    ("sintomasEstado" = 'COMPLETO' AND "sintomasPuntaje" IS NOT NULL AND "sintomasBanda" IS NOT NULL)
    OR ("sintomasEstado" = 'INCOMPLETO' AND "sintomasPuntaje" IS NULL AND "sintomasBanda" IS NULL)
  ),
  ADD CONSTRAINT "resultados_satisfaccion_estado_check" CHECK (
    ("satisfaccionEstado" = 'COMPLETO' AND "satisfaccionPuntaje" IS NOT NULL AND "satisfaccionBanda" IS NOT NULL)
    OR ("satisfaccionEstado" = 'INCOMPLETO' AND "satisfaccionPuntaje" IS NULL AND "satisfaccionBanda" IS NULL)
  ),
  ADD CONSTRAINT "resultados_afrontamiento_estado_check" CHECK (
    ("afrontamientoEstado" = 'COMPLETO' AND "afrontamientoPuntaje" IS NOT NULL AND "afrontamientoBanda" IS NOT NULL)
    OR ("afrontamientoEstado" = 'INCOMPLETO' AND "afrontamientoPuntaje" IS NULL AND "afrontamientoBanda" IS NULL)
  ),
  ADD CONSTRAINT "resultados_familia_estado_check" CHECK (
    ("recursosFamiliaresEstado" = 'COMPLETO' AND "recursosFamiliaresPuntaje" IS NOT NULL AND "recursosFamiliaresBanda" IS NOT NULL)
    OR ("recursosFamiliaresEstado" = 'INCOMPLETO' AND "recursosFamiliaresPuntaje" IS NULL AND "recursosFamiliaresBanda" IS NULL)
  ),
  ADD CONSTRAINT "resultados_contexto_estado_check" CHECK (
    ("malestarContextualEstado" = 'COMPLETO' AND "malestarContextualPuntaje" IS NOT NULL AND "malestarContextualBanda" IS NOT NULL)
    OR ("malestarContextualEstado" = 'INCOMPLETO' AND "malestarContextualPuntaje" IS NULL AND "malestarContextualBanda" IS NULL)
  ),
  ADD CONSTRAINT "resultados_personales_estado_check" CHECK (
    ("recursosPersonalesEstado" = 'COMPLETO' AND "recursosPersonales" IS NOT NULL)
    OR ("recursosPersonalesEstado" = 'INCOMPLETO' AND "recursosPersonales" IS NULL)
  ),
  ADD CONSTRAINT "resultados_seguridad_estado_check" CHECK (
    ("safetyScreening" = 'COMPLETO' AND "safetyAlert" IS NOT NULL)
    OR ("safetyScreening" = 'INCOMPLETO' AND "safetyAlert" IS NULL)
  );
