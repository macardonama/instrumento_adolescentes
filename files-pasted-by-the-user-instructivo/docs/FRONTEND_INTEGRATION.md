# Guía de integración frontend

## Estado entregado

El backend está implementado y probado hasta la etapa 14. Incluye autenticación, administración, formulario IPBAM-20, resultados, alertas, valoraciones, casos, bitácora, remisiones, seguimientos, protección paralela, auditoría y dashboards agregados.

## Inicio rápido

1. Instalar Node.js 26 y PostgreSQL.
2. Copiar `.env.example` a `.env` y reemplazar las credenciales.
3. Incluir la URL del frontend en `CORS_ORIGINS`. Se aceptan varios orígenes separados por coma.
4. Ejecutar `npm install`, `npx prisma migrate deploy`, `npm run prisma:seed` y `npm start`.
5. Comprobar `GET http://localhost:3000/api/health`.

Para Vite, usar `VITE_API_URL=http://localhost:3000/api`. El contrato importable está en `docs/openapi.yaml`.

## Autenticación

Enviar `POST /api/auth/login` con `email` y `password`. Conservar el `token` únicamente durante la sesión y enviar en cada solicitud:

```http
Authorization: Bearer <token>
Content-Type: application/json
```

Al iniciar la aplicación, consultar `GET /api/auth/me` para obtener el usuario, rol e institución. Un `401` debe cerrar la sesión local. Un `403` significa que la sesión es válida pero el rol o alcance institucional no permite la operación.

## Formato de errores

```json
{
  "error": {
    "code": "CASE_TRANSITION_NOT_ALLOWED",
    "message": "Transición no permitida"
  }
}
```

Interpretación recomendada: `400` validación, `401` autenticación, `403` autorización, `404` inexistente, `409` concurrencia/conflicto y `422` regla de negocio.

## Roles

| Área | ADMIN | SECRETARIA_SALUD | RESPONSABLE_INSTITUCIONAL | PROFESIONAL_SEGURIDAD |
|---|---:|---:|---:|---:|
| Usuarios | administrar | — | — | — |
| Instituciones | administrar | leer | leer propia | — |
| Configuración | administrar | leer | — | — |
| Directorio | administrar | leer | leer | leer |
| Aplicaciones | crear/leer | leer | crear/leer propia | — |
| Casos | operar | leer | operar propios | operar asignados |
| Alertas | operar | leer | leer propias | asumir/valorar |
| Remisiones/seguimientos/protección | operar | leer | operar propios | operar asignados |
| Auditoría | leer | — | — | — |

## Flujo funcional sugerido

1. Login y `/auth/me`.
2. Crear o seleccionar institución y adolescente mediante una aplicación.
3. Enviar las respuestas a `POST /aplicaciones`; la respuesta contiene el resultado calculado y el caso se crea en la misma transacción.
4. Consultar `/casos` y mostrar `estado`, `proximaAccion` y `fechaProximaAccion` como fuente de verdad.
5. Operar alertas y valoración humana cuando exista señal de seguridad.
6. Registrar acciones/transiciones, remisiones y confirmaciones.
7. Programar y realizar seguimientos; mostrar `/seguimientos/vencidos` como bandeja prioritaria.
8. Mostrar las rutas de protección en una sección paralela: nunca sustituir la vista de salud mental.

## Catálogos importantes

- Roles: `ADMIN`, `SECRETARIA_SALUD`, `RESPONSABLE_INSTITUCIONAL`, `PROFESIONAL_SEGURIDAD`.
- Seguimiento: `PROGRAMADO`, `REALIZADO`, `VENCIDO`, `CANCELADO`.
- Protección: `ACTIVA`, `CERRADA`.
- Vulneración: `VIOLENCIA_INTRAFAMILIAR`, `MALTRATO`, `ABUSO`, `EXPLOTACION`, `NEGLIGENCIA_GRAVE`, `OTRA_VULNERACION`.
- Respuestas: P1–P6 aceptan 0–3; P7–P20 aceptan 0–4. Se permiten formularios incompletos sin imputar respuestas.

Los estados completos del caso están definidos en `components.schemas.CasoEstado` del contrato OpenAPI. El frontend no debe inventar transiciones: ante un `422`, debe conservar el caso y refrescarlo.

## Idempotencia y concurrencia

Confirmar una remisión, realizar un seguimiento ya realizado y cerrar una protección ya cerrada devuelve `200` con `idempotent: true`. Los conflictos simultáneos devuelven `409`; refrescar el recurso antes de permitir otro intento.

## Privacidad y seguridad

- No guardar JWT ni información nominal en logs del navegador.
- No interpretar perfiles como diagnósticos ni la señal P5/P6 como gravedad clínica automática.
- No mostrar detalles clínicos en notificaciones generales.
- No habilitar botones por intuición: usar rol, alcance y estado devueltos por la API.
- Nunca ofrecer cierre automático después de una remisión, seguimiento o cierre de protección.

## Dashboards disponibles

- `GET /dashboard/poblacional`
- `GET /dashboard/seguridad`
- `GET /dashboard/rutas`

Aceptan `desde`, `hasta`, `institucionId` y `agrupacion=dia|semana|mes`. Todas las respuestas incluyen `metadata.nominal=false`. El frontend construye las gráficas; el backend entrega conteos, distribuciones y evolución temporal.

## Lo que aún no debe simularse

- Exportaciones o descargas sensibles.
- Tiempos institucionales automáticos.
- Reglas institucionales de cierre no configuradas.

## Validación antes de entregar una pantalla

Ejecutar `npm test` en el backend, importar `docs/openapi.yaml` en Postman/Insomnia y probar con cada rol. La API base de desarrollo es `http://localhost:3000/api`.
