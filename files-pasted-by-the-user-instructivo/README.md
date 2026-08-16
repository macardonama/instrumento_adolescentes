# Backend de Monitoreo de Bienestar Adolescente

Backend REST en JavaScript para Node.js 26, Express, PostgreSQL y Prisma.

La entrega para integración frontend está en [`docs/FRONTEND_INTEGRATION.md`](docs/FRONTEND_INTEGRATION.md) y el contrato importable en [`docs/openapi.yaml`](docs/openapi.yaml). Validar el contrato con `npm run docs:check`.

## Requisitos

- Node.js 26
- PostgreSQL

## Configuración inicial

1. Copiar `.env.example` como `.env` y reemplazar todos los valores de ejemplo.
2. Crear la base y el usuario PostgreSQL indicados en `DATABASE_URL`.
3. Ejecutar `npm install`.
4. Ejecutar `npm run prisma:generate`.
5. Ejecutar `npx prisma migrate deploy` para aplicar las 13 migraciones existentes.
6. Definir `ADMIN_NAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD`, y ejecutar `npm run prisma:seed`.

## Comandos

- Desarrollo: `npm run dev`
- Producción: `npm start`
- Pruebas: `npm test`
- Migraciones: `npm run prisma:migrate`
- Seed: `npm run prisma:seed`

## Endpoints de la etapa 1

- `GET /api/health`
- `POST /api/auth/login`
- `GET /api/auth/me` (JWT requerido)

El token se envía como `Authorization: Bearer <token>`. Las respuestas de usuario nunca incluyen `passwordHash`.

## Endpoints administrativos de la etapa 2

- `GET|POST /api/instituciones`
- `GET|PATCH /api/instituciones/:id`
- `GET|POST /api/usuarios`
- `GET|PATCH /api/usuarios/:id`
- `GET|POST /api/configuracion`
- `GET|PATCH /api/configuracion/:id`
- `GET|POST /api/directorio`
- `GET|PATCH /api/directorio/:id`

Las mutaciones están restringidas a `ADMIN`. Los datos del directorio y los parámetros operativos se almacenan en PostgreSQL; no hay contactos ni tiempos institucionales escritos en el código.

## Endpoints de aplicaciones de la etapa 3

- `POST /api/aplicaciones` (`ADMIN` o `RESPONSABLE_INSTITUCIONAL`)
- `GET /api/aplicaciones`
- `GET /api/aplicaciones/:id`
- `GET /api/adolescentes`
- `GET /api/adolescentes/:id`

Cada envío crea una aplicación nueva. P1–P6 aceptan valores de 0 a 3 y P7–P20 de 0 a 4. Las restricciones se validan tanto en la API como en PostgreSQL.

## Motor de reglas de la etapa 4

Las aplicaciones completas generan un `ResultadoAplicacion` dentro de la misma transacción, con puntuaciones, bandas, perfil, señal de seguridad y `versionAlgoritmo=RULES-1.0`. La señal P5/P6 es independiente del perfil y el malestar contextual elevado no crea por sí solo una alerta.

## Respuestas incompletas de la etapa 5

Toda aplicación conserva sus preguntas faltantes. P5 o P6 ausentes producen `safetyScreening=INCOMPLETO` y `safetyAlert=null`. Cada dominio incompleto conserva puntuación y banda en `null`; nunca se imputan valores. Con más de dos ítems no relacionados con seguridad ausentes, o si falta un dominio requerido por el perfil, `perfilOperativo` permanece en `null`.

## Alertas de la etapa 6

- `GET /api/alertas`
- `GET /api/alertas/:id`
- `POST /api/alertas/:id/asumir` (`ADMIN` o `PROFESIONAL_SEGURIDAD`)

Cuando P5 o P6 son mayores que cero, la alerta se crea en PostgreSQL dentro de la misma transacción que la aplicación y comienza en `SIN_RESPONSABLE`. La asignación usa una actualización condicional para impedir que dos profesionales la asuman de forma incompatible y genera una auditoría append-only.

## Valoración humana de la etapa 7

- `POST /api/alertas/:id/valoracion` (`ADMIN` o `PROFESIONAL_SEGURIDAD` responsable)

La valoración exige todos los campos profesionales y nunca los deriva de P5/P6. Su registro cambia la alerta de `PENDIENTE_VALORACION` a `EN_VALORACION`, fija `DEFINIR_RUTA_SEGURIDAD` como próxima acción y genera auditoría sin copiar detalles clínicos al registro de auditoría.

## Casos y máquina de estados de la etapa 8

- `GET /api/casos`
- `GET /api/casos/:id`
- `POST /api/casos/:id/transiciones`

Cada aplicación crea un caso operativo en la misma transacción. Las transiciones se validan contra un mapa explícito y se actualizan condicionalmente para detectar concurrencia. Una remisión nunca permite saltar directamente a cierre; `CASO_CERRADO` exige que etapas posteriores hayan documentado y habilitado previamente sus criterios.

## Bitácora de rutas de la etapa 9

- `GET /api/casos/:id/acciones`
- `POST /api/casos/:id/acciones`

Una acción puede documentarse sin cambiar el estado o incluir `estadoPosterior`. En este último caso, la acción, la transición condicional y la auditoría se guardan atómicamente. La bitácora conserva descripción, autor, fecha, estado anterior y posterior.

## Remisiones de la etapa 10

- `POST /api/casos/:id/remisiones`
- `GET /api/casos/:id/remisiones`
- `GET /api/remisiones/:id`
- `PATCH /api/remisiones/:id/confirmar-recepcion`

Registrar una remisión mueve atómicamente el caso a `REMISION_REALIZADA` y agrega una acción a la bitácora. Confirmar su recepción mueve el caso a `CONTACTO_RECEPTOR_CONFIRMADO`; la operación es idempotente y nunca cierra automáticamente el caso. Los roles de secretaría tienen acceso de lectura, pero no pueden crear ni confirmar remisiones.

## Seguimientos de la etapa 11

- `POST /api/casos/:id/seguimientos`
- `GET /api/casos/:id/seguimientos`
- `GET /api/seguimientos/vencidos`
- `GET /api/seguimientos/:id`
- `PATCH /api/seguimientos/:id/realizar`
- `PATCH /api/seguimientos/:id/cancelar`

Los seguimientos pueden estar `PROGRAMADO`, `REALIZADO`, `VENCIDO` o `CANCELADO`. La consulta de vencidos compara la fecha programada con la hora actual y no incorpora plazos institucionales en el código. Programar el primer seguimiento activa `SEGUIMIENTO_ACTIVO`; realizarlo o cancelarlo no cierra automáticamente el caso.

## Ruta paralela de protección de la etapa 12

- `POST /api/casos/:id/rutas-proteccion`
- `GET /api/casos/:id/rutas-proteccion`
- `GET /api/rutas-proteccion/:id`
- `POST /api/rutas-proteccion/:id/acciones`
- `PATCH /api/rutas-proteccion/:id/cerrar`

Cada caso conserva por separado su ruta operativa de salud mental y cero o más rutas de protección. Se contemplan violencia intrafamiliar, maltrato, abuso, explotación, negligencia grave y otras vulneraciones. Cerrar una ruta de protección no cambia ni cierra el caso, y una ruta de protección puede permanecer activa aunque la ruta de salud mental ya esté cerrada.

## Auditoría transversal de la etapa 13

- `GET /api/auditoria` (`ADMIN`)
- `GET /api/auditoria/:id` (`ADMIN`)
- `PATCH /api/casos/:id/responsable` (`ADMIN` o `RESPONSABLE_INSTITUCIONAL`)

La aplicación registra login exitoso, consultas nominales, asignación y cambio de responsables, alertas asumidas, valoraciones de seguridad, remisiones, confirmaciones, seguimientos, cambios de estado, cierres y modificaciones de configuración o directorio. La API de auditoría es exclusivamente de lectura: no existen endpoints para crear, editar o eliminar sus registros. Los valores potencialmente secretos de configuración no se copian en la auditoría.

## Dashboard backend de la etapa 14

- `GET /api/dashboard/poblacional`
- `GET /api/dashboard/seguridad`
- `GET /api/dashboard/rutas`

Los endpoints entregan únicamente conteos, distribuciones y series temporales agregadas. Aceptan filtros de fecha, institución y agrupación; aplican el alcance del rol y nunca devuelven identificadores o datos nominales de adolescentes.
