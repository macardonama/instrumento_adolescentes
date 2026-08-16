# Entrega para desarrollo frontend

Archivo actualizado: `bienestar-backend-etapa14.zip`.

Incluye el backend hasta la etapa 14, las 13 migraciones PostgreSQL, dashboards agregados, pruebas, `.env.example`, guía de integración, contrato OpenAPI y ejemplo de variables para Vite.

## Verificación rápida

```bash
npm install
cp .env.example .env
# Editar .env
npx prisma migrate deploy
npm run prisma:seed
npm run docs:check
npm test
npm start
```

API local: `http://localhost:3000/api`.

No se incluyen credenciales reales, `.env`, `node_modules` ni datos locales.
