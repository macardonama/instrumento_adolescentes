CREATE TYPE "TipoVulneracion" AS ENUM ('VIOLENCIA_INTRAFAMILIAR', 'MALTRATO', 'ABUSO', 'EXPLOTACION', 'NEGLIGENCIA_GRAVE', 'OTRA_VULNERACION');
CREATE TYPE "RutaProteccionEstado" AS ENUM ('ACTIVA', 'CERRADA');

CREATE TABLE "rutas_proteccion" (
    "id" UUID NOT NULL,
    "casoId" UUID NOT NULL,
    "tipoVulneracion" "TipoVulneracion" NOT NULL,
    "descripcion" TEXT NOT NULL,
    "estado" "RutaProteccionEstado" NOT NULL DEFAULT 'ACTIVA',
    "activadaPorId" UUID NOT NULL,
    "fechaActivacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaCierre" TIMESTAMP(3),
    "motivoCierre" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rutas_proteccion_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "rutas_proteccion_descripcion_check" CHECK (char_length(btrim("descripcion")) BETWEEN 1 AND 5000),
    CONSTRAINT "rutas_proteccion_cierre_check" CHECK (("estado" = 'ACTIVA' AND "fechaCierre" IS NULL AND "motivoCierre" IS NULL) OR ("estado" = 'CERRADA' AND "fechaCierre" IS NOT NULL AND char_length(btrim("motivoCierre")) BETWEEN 1 AND 5000)),
    CONSTRAINT "rutas_proteccion_fecha_cierre_check" CHECK ("fechaCierre" IS NULL OR "fechaCierre" >= "fechaActivacion")
);

CREATE TABLE "acciones_proteccion" (
    "id" UUID NOT NULL,
    "rutaProteccionId" UUID NOT NULL,
    "tipo" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "usuarioId" UUID NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "acciones_proteccion_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "acciones_proteccion_tipo_check" CHECK (char_length("tipo") BETWEEN 2 AND 100 AND "tipo" ~ '^[A-Z][A-Z0-9_]*$'),
    CONSTRAINT "acciones_proteccion_descripcion_check" CHECK (char_length(btrim("descripcion")) BETWEEN 1 AND 5000)
);

CREATE INDEX "rutas_proteccion_casoId_estado_idx" ON "rutas_proteccion"("casoId", "estado");
CREATE INDEX "rutas_proteccion_tipoVulneracion_estado_idx" ON "rutas_proteccion"("tipoVulneracion", "estado");
CREATE INDEX "acciones_proteccion_rutaProteccionId_fecha_idx" ON "acciones_proteccion"("rutaProteccionId", "fecha");
CREATE INDEX "acciones_proteccion_usuarioId_fecha_idx" ON "acciones_proteccion"("usuarioId", "fecha");

ALTER TABLE "rutas_proteccion" ADD CONSTRAINT "rutas_proteccion_casoId_fkey" FOREIGN KEY ("casoId") REFERENCES "casos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "rutas_proteccion" ADD CONSTRAINT "rutas_proteccion_activadaPorId_fkey" FOREIGN KEY ("activadaPorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "acciones_proteccion" ADD CONSTRAINT "acciones_proteccion_rutaProteccionId_fkey" FOREIGN KEY ("rutaProteccionId") REFERENCES "rutas_proteccion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "acciones_proteccion" ADD CONSTRAINT "acciones_proteccion_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
