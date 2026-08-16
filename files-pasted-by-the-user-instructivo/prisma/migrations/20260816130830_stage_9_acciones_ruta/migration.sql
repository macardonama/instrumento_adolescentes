-- CreateTable
CREATE TABLE "acciones_ruta" (
    "id" UUID NOT NULL,
    "casoId" UUID NOT NULL,
    "tipo" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "usuarioId" UUID NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "estadoAnterior" "CasoEstado" NOT NULL,
    "estadoPosterior" "CasoEstado" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "acciones_ruta_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "acciones_ruta_tipo_check" CHECK ("tipo" ~ '^[A-Z][A-Z0-9_]{1,99}$'),
    CONSTRAINT "acciones_ruta_descripcion_check" CHECK (char_length(trim("descripcion")) BETWEEN 1 AND 5000)
);

-- CreateIndex
CREATE INDEX "acciones_ruta_casoId_fecha_idx" ON "acciones_ruta"("casoId", "fecha");
CREATE INDEX "acciones_ruta_usuarioId_fecha_idx" ON "acciones_ruta"("usuarioId", "fecha");

-- AddForeignKey
ALTER TABLE "acciones_ruta" ADD CONSTRAINT "acciones_ruta_casoId_fkey" FOREIGN KEY ("casoId") REFERENCES "casos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "acciones_ruta" ADD CONSTRAINT "acciones_ruta_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
