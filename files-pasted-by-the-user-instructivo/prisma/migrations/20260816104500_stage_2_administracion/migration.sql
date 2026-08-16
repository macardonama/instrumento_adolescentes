-- CreateEnum
CREATE TYPE "ConfiguracionTipo" AS ENUM ('STRING', 'NUMBER', 'BOOLEAN', 'JSON');

-- CreateTable
CREATE TABLE "instituciones" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "direccion" TEXT,
    "municipio" TEXT NOT NULL,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "instituciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "configuraciones" (
    "id" UUID NOT NULL,
    "clave" TEXT NOT NULL,
    "valor" JSONB NOT NULL,
    "tipo" "ConfiguracionTipo" NOT NULL,
    "descripcion" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "updatedBy" UUID NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "configuraciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "servicios_directorio" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "usoPrincipal" TEXT NOT NULL,
    "formaAcceso" TEXT NOT NULL,
    "telefono" TEXT,
    "direccion" TEXT,
    "horario" TEXT,
    "territorio" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "fechaUltimaActualizacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "servicios_directorio_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "instituciones_codigo_key" ON "instituciones"("codigo");
CREATE INDEX "instituciones_activa_idx" ON "instituciones"("activa");
CREATE INDEX "instituciones_municipio_idx" ON "instituciones"("municipio");
CREATE UNIQUE INDEX "configuraciones_clave_key" ON "configuraciones"("clave");
CREATE INDEX "configuraciones_activo_idx" ON "configuraciones"("activo");
CREATE INDEX "servicios_directorio_activo_territorio_idx" ON "servicios_directorio"("activo", "territorio");
CREATE INDEX "servicios_directorio_tipo_idx" ON "servicios_directorio"("tipo");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_institucionId_fkey" FOREIGN KEY ("institucionId") REFERENCES "instituciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "configuraciones" ADD CONSTRAINT "configuraciones_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
