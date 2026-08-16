CREATE TABLE "remisiones" (
    "id" UUID NOT NULL,
    "casoId" UUID NOT NULL,
    "servicioId" UUID NOT NULL,
    "institucionReceptora" TEXT NOT NULL,
    "profesionalReceptor" TEXT,
    "fechaRemision" TIMESTAMP(3) NOT NULL,
    "contactoRealizado" BOOLEAN NOT NULL DEFAULT false,
    "fechaContacto" TIMESTAMP(3),
    "recepcionConfirmada" BOOLEAN NOT NULL DEFAULT false,
    "fechaConfirmacion" TIMESTAMP(3),
    "observaciones" TEXT,
    "registradoPorId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "remisiones_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "remisiones_institucion_receptora_check" CHECK (char_length(btrim("institucionReceptora")) BETWEEN 1 AND 200),
    CONSTRAINT "remisiones_profesional_receptor_check" CHECK ("profesionalReceptor" IS NULL OR char_length("profesionalReceptor") <= 200),
    CONSTRAINT "remisiones_observaciones_check" CHECK ("observaciones" IS NULL OR char_length("observaciones") <= 5000),
    CONSTRAINT "remisiones_contacto_consistente_check" CHECK ((NOT "contactoRealizado" AND "fechaContacto" IS NULL) OR ("contactoRealizado" AND "fechaContacto" IS NOT NULL)),
    CONSTRAINT "remisiones_confirmacion_consistente_check" CHECK ((NOT "recepcionConfirmada" AND "fechaConfirmacion" IS NULL) OR ("recepcionConfirmada" AND "fechaConfirmacion" IS NOT NULL AND "contactoRealizado")),
    CONSTRAINT "remisiones_fecha_contacto_check" CHECK ("fechaContacto" IS NULL OR "fechaContacto" >= "fechaRemision"),
    CONSTRAINT "remisiones_fecha_confirmacion_check" CHECK ("fechaConfirmacion" IS NULL OR "fechaConfirmacion" >= "fechaRemision")
);

CREATE INDEX "remisiones_casoId_fechaRemision_idx" ON "remisiones"("casoId", "fechaRemision");
CREATE INDEX "remisiones_servicioId_idx" ON "remisiones"("servicioId");
CREATE INDEX "remisiones_recepcionConfirmada_idx" ON "remisiones"("recepcionConfirmada");

ALTER TABLE "remisiones" ADD CONSTRAINT "remisiones_casoId_fkey" FOREIGN KEY ("casoId") REFERENCES "casos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "remisiones" ADD CONSTRAINT "remisiones_servicioId_fkey" FOREIGN KEY ("servicioId") REFERENCES "servicios_directorio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "remisiones" ADD CONSTRAINT "remisiones_registradoPorId_fkey" FOREIGN KEY ("registradoPorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
