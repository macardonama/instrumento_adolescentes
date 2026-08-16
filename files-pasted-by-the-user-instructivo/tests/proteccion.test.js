import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, expect, it, vi } from "vitest";

vi.mock("../src/config/prisma.js", () => ({ prisma: {} }));
vi.mock("../src/modules/auth/auth.repository.js", () => ({ authRepository: { findUserByEmail: vi.fn(), findSafeUserById: vi.fn() } }));
vi.mock("../src/modules/casos/casos.repository.js", () => ({ casosRepository: { findById: vi.fn(), list: vi.fn(), transition: vi.fn() } }));
vi.mock("../src/modules/proteccion/proteccion.repository.js", () => ({ proteccionRepository: { findById: vi.fn(), listByCase: vi.fn(), create: vi.fn(), addAction: vi.fn(), close: vi.fn() } }));

const { app } = await import("../src/app.js");
const { casosRepository } = await import("../src/modules/casos/casos.repository.js");
const { proteccionRepository } = await import("../src/modules/proteccion/proteccion.repository.js");
const userId = "5e4e6733-4ea1-4478-837f-11ce781c3406";
const caseId = "d7201280-430f-4763-809d-0c763276e113";
const routeId = "a80890d5-6e3c-4b16-8993-174a7b53a1e7";
function auth(role = "ADMIN") { return `Bearer ${jwt.sign({ role }, process.env.JWT_SECRET, { subject: userId })}`; }
function currentCase(overrides = {}) { return { id: caseId, institucionId: userId, estado: "SEGUIMIENTO_ACTIVO", ...overrides }; }
function route(overrides = {}) { return { id: routeId, casoId: caseId, tipoVulneracion: "MALTRATO", estado: "ACTIVA", caso: currentCase(), ...overrides }; }
beforeEach(() => vi.clearAllMocks());

it("activa protección sin reemplazar ni cambiar la ruta de salud mental", async () => {
  casosRepository.findById.mockResolvedValue(currentCase());
  proteccionRepository.create.mockResolvedValue(route());
  const response = await request(app).post(`/api/casos/${caseId}/rutas-proteccion`).set("Authorization", auth()).send({ tipoVulneracion: "MALTRATO", descripcion: "Posible vulneración por valorar" });
  expect(response.status).toBe(201);
  expect(response.body.protectionRoute.caso.estado).toBe("SEGUIMIENTO_ACTIVO");
});

it("permite activar protección aunque la ruta de salud mental esté cerrada", async () => {
  casosRepository.findById.mockResolvedValue(currentCase({ estado: "CASO_CERRADO" }));
  proteccionRepository.create.mockResolvedValue(route({ caso: currentCase({ estado: "CASO_CERRADO" }) }));
  const response = await request(app).post(`/api/casos/${caseId}/rutas-proteccion`).set("Authorization", auth()).send({ tipoVulneracion: "ABUSO", descripcion: "Ruta independiente" });
  expect(response.status).toBe(201);
  expect(response.body.protectionRoute.estado).toBe("ACTIVA");
});

it("cierra solamente protección y conserva abierto el caso", async () => {
  proteccionRepository.findById.mockResolvedValue(route());
  casosRepository.findById.mockResolvedValue(currentCase());
  proteccionRepository.close.mockResolvedValue({ outcome: "CLOSED", route: route({ estado: "CERRADA" }) });
  const response = await request(app).patch(`/api/rutas-proteccion/${routeId}/cerrar`).set("Authorization", auth()).send({ motivoCierre: "Protección verificada" });
  expect(response.status).toBe(200);
  expect(response.body.protectionRoute.estado).toBe("CERRADA");
  expect(response.body.protectionRoute.caso.estado).toBe("SEGUIMIENTO_ACTIVO");
});

it("hace idempotente el cierre repetido", async () => {
  proteccionRepository.findById.mockResolvedValue(route({ estado: "CERRADA" }));
  casosRepository.findById.mockResolvedValue(currentCase());
  proteccionRepository.close.mockResolvedValue({ outcome: "ALREADY_CLOSED", route: route({ estado: "CERRADA" }) });
  const response = await request(app).patch(`/api/rutas-proteccion/${routeId}/cerrar`).set("Authorization", auth()).send({ motivoCierre: "Protección verificada" });
  expect(response.status).toBe(200);
  expect(response.body.idempotent).toBe(true);
});

it("impide a secretaría activar rutas", async () => {
  const response = await request(app).post(`/api/casos/${caseId}/rutas-proteccion`).set("Authorization", auth("SECRETARIA_SALUD")).send({ tipoVulneracion: "MALTRATO", descripcion: "Posible vulneración" });
  expect(response.status).toBe(403);
});
