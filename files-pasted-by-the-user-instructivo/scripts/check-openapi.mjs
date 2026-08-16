import { readFile } from "node:fs/promises";
import { parse } from "yaml";

const document = parse(await readFile(new URL("../docs/openapi.yaml", import.meta.url), "utf8"));
const expected = [
  "GET /health", "POST /auth/login", "GET /auth/me",
  "GET /instituciones", "POST /instituciones", "GET /instituciones/{id}", "PATCH /instituciones/{id}",
  "GET /usuarios", "POST /usuarios", "GET /usuarios/{id}", "PATCH /usuarios/{id}",
  "GET /configuracion", "POST /configuracion", "GET /configuracion/{id}", "PATCH /configuracion/{id}",
  "GET /directorio", "POST /directorio", "GET /directorio/{id}", "PATCH /directorio/{id}",
  "GET /aplicaciones", "POST /aplicaciones", "GET /aplicaciones/{id}", "GET /adolescentes", "GET /adolescentes/{id}",
  "GET /alertas", "GET /alertas/{id}", "POST /alertas/{id}/asumir", "POST /alertas/{id}/valoracion",
  "GET /casos", "GET /casos/{id}", "PATCH /casos/{id}/responsable", "POST /casos/{id}/transiciones",
  "GET /casos/{id}/acciones", "POST /casos/{id}/acciones", "GET /casos/{id}/remisiones", "POST /casos/{id}/remisiones",
  "GET /remisiones/{id}", "PATCH /remisiones/{id}/confirmar-recepcion",
  "GET /casos/{id}/seguimientos", "POST /casos/{id}/seguimientos", "GET /seguimientos/vencidos", "GET /seguimientos/{id}",
  "PATCH /seguimientos/{id}/realizar", "PATCH /seguimientos/{id}/cancelar",
  "GET /casos/{id}/rutas-proteccion", "POST /casos/{id}/rutas-proteccion", "GET /rutas-proteccion/{id}",
  "POST /rutas-proteccion/{id}/acciones", "PATCH /rutas-proteccion/{id}/cerrar", "GET /auditoria", "GET /auditoria/{id}",
  "GET /dashboard/poblacional", "GET /dashboard/seguridad", "GET /dashboard/rutas",
];
const methods = new Set(["get", "post", "patch", "put", "delete"]);
const documented = [];
for (const [path, operations] of Object.entries(document.paths ?? {})) {
  for (const method of Object.keys(operations)) if (methods.has(method)) documented.push(`${method.toUpperCase()} ${path}`);
}
const missing = expected.filter((entry) => !documented.includes(entry));
const extra = documented.filter((entry) => !expected.includes(entry));
if (document.openapi !== "3.1.0" || missing.length || extra.length) {
  console.error(JSON.stringify({ openapi: document.openapi, missing, extra }, null, 2));
  process.exit(1);
}
console.log(`Contrato OpenAPI válido: ${documented.length} operaciones documentadas.`);
