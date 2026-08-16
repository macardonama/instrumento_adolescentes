import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, expect, it, vi } from "vitest";

vi.mock("../src/config/prisma.js", () => ({ prisma: {} }));
vi.mock("../src/modules/auth/auth.repository.js", () => ({ authRepository: { findUserByEmail: vi.fn(), findSafeUserById: vi.fn(), recordSuccessfulLogin: vi.fn() } }));
vi.mock("../src/modules/dashboard/dashboard.repository.js", () => ({ dashboardRepository: { population: vi.fn(), security: vi.fn(), routes: vi.fn() } }));

const { app } = await import("../src/app.js");
const { dashboardRepository } = await import("../src/modules/dashboard/dashboard.repository.js");
const userId = "5e4e6733-4ea1-4478-837f-11ce781c3406";
const institutionId = "cab852a0-6d2e-47a5-a0de-957893af47b7";
function auth(role = "ADMIN", institution) { const claims = { role, ...(institution ? { institutionId: institution } : {}) }; return `Bearer ${jwt.sign(claims, process.env.JWT_SECRET, { subject: userId })}`; }
beforeEach(() => vi.clearAllMocks());

it("entrega el dashboard poblacional sin información nominal", async () => {
  dashboardRepository.population.mockResolvedValue([{ adolescenteId: "interno-no-expuesto", institucionId: institutionId, edadAlAplicar: 15, estado: "RECIBIDA_COMPLETA", fechaEnvio: new Date("2026-08-16T10:00:00Z"), institucion: { nombre: "Colegio" }, resultado: { perfilOperativo: "BIENESTAR_PRESERVADO", sintomasBanda: "BAJO", satisfaccionBanda: "ALTA", afrontamientoBanda: "ALTO", recursosFamiliaresBanda: "ALTO", malestarContextualBanda: "BAJO" } }]);
  const response = await request(app).get("/api/dashboard/poblacional?agrupacion=dia").set("Authorization", auth());
  expect(response.status).toBe(200);
  expect(response.body.resumen.adolescentesEvaluados).toBe(1);
  expect(response.body.metadata.nominal).toBe(false);
  expect(JSON.stringify(response.body)).not.toContain("interno-no-expuesto");
});

it("calcula los indicadores de seguridad", async () => {
  dashboardRepository.security.mockResolvedValue([[{ estado: "SIN_RESPONSABLE", generadaAt: new Date(), responsableId: null, fechaProximaAccion: new Date(Date.now() - 1000), valoracion: null }], [{ estado: "TRANSFERENCIA_EN_CURSO" }]]);
  const response = await request(app).get("/api/dashboard/seguridad").set("Authorization", auth());
  expect(response.status).toBe(200);
  expect(response.body.alertasSinResponsable).toBe(1);
  expect(response.body.alertasVencidas).toBe(1);
  expect(response.body.transferenciasPendientes).toBe(1);
});

it("calcula indicadores de rutas sin asumir cierre", async () => {
  dashboardRepository.routes.mockResolvedValue([[{ estado: "REMISION_REALIZADA", fechaProximaAccion: null }, { estado: "CASO_CERRADO", fechaProximaAccion: null }], [{ recepcionConfirmada: true, fechaRemision: new Date() }]]);
  const response = await request(app).get("/api/dashboard/rutas").set("Authorization", auth());
  expect(response.status).toBe(200);
  expect(response.body.remisionesConfirmadas).toBe(1);
  expect(response.body.casosSinContactoConfirmado).toBe(1);
  expect(response.body.casosCerrados).toBe(1);
});

it("fuerza el alcance institucional", async () => {
  const response = await request(app).get(`/api/dashboard/poblacional?institucionId=${userId}`).set("Authorization", auth("RESPONSABLE_INSTITUCIONAL", institutionId));
  expect(response.status).toBe(403);
  expect(dashboardRepository.population).not.toHaveBeenCalled();
});

it("impide el dashboard poblacional al profesional de seguridad", async () => {
  const response = await request(app).get("/api/dashboard/poblacional").set("Authorization", auth("PROFESIONAL_SEGURIDAD"));
  expect(response.status).toBe(403);
});
