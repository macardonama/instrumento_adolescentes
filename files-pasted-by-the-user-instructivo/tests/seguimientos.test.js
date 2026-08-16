import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/prisma.js", () => ({ prisma: {} }));
vi.mock("../src/modules/auth/auth.repository.js", () => ({ authRepository: { findUserByEmail: vi.fn(), findSafeUserById: vi.fn() } }));
vi.mock("../src/modules/casos/casos.repository.js", () => ({ casosRepository: { findById: vi.fn(), list: vi.fn(), transition: vi.fn() } }));
vi.mock("../src/modules/seguimientos/seguimientos.repository.js", () => ({
  seguimientosRepository: { findById: vi.fn(), listByCase: vi.fn(), listOverdue: vi.fn(), create: vi.fn(), complete: vi.fn(), cancel: vi.fn() },
}));

const { app } = await import("../src/app.js");
const { casosRepository } = await import("../src/modules/casos/casos.repository.js");
const { seguimientosRepository } = await import("../src/modules/seguimientos/seguimientos.repository.js");

const userId = "5e4e6733-4ea1-4478-837f-11ce781c3406";
const caseId = "d7201280-430f-4763-809d-0c763276e113";
const followupId = "a80890d5-6e3c-4b16-8993-174a7b53a1e7";
const future = () => new Date(Date.now() + 86_400_000).toISOString();
function auth(role = "ADMIN") { return `Bearer ${jwt.sign({ role }, process.env.JWT_SECRET, { subject: userId })}`; }
function currentCase(overrides = {}) { return { id: caseId, institucionId: userId, responsableActualId: userId, estado: "ATENCION_VALORACION_CONFIRMADA", ...overrides }; }
function followup(overrides = {}) { return { id: followupId, casoId: caseId, responsableId: userId, fechaProgramada: new Date(future()), estado: "PROGRAMADO", ...overrides }; }

beforeEach(() => vi.clearAllMocks());

it("programa un seguimiento y activa el seguimiento del caso", async () => {
  casosRepository.findById.mockResolvedValue(currentCase());
  seguimientosRepository.create.mockResolvedValue({ outcome: "CREATED", seguimiento: followup({ caso: currentCase({ estado: "SEGUIMIENTO_ACTIVO" }) }) });
  const response = await request(app).post(`/api/casos/${caseId}/seguimientos`).set("Authorization", auth()).send({ fechaProgramada: future(), responsableId: userId });
  expect(response.status).toBe(201);
  expect(response.body.followup.caso.estado).toBe("SEGUIMIENTO_ACTIVO");
});

it("consulta seguimientos vencidos sin tiempos institucionales hardcodeados", async () => {
  seguimientosRepository.listOverdue.mockResolvedValue([followup({ fechaProgramada: new Date(Date.now() - 1000) })]);
  const response = await request(app).get("/api/seguimientos/vencidos").set("Authorization", auth());
  expect(response.status).toBe(200);
  expect(response.body.followups[0].estado).toBe("VENCIDO");
});

it("marca un seguimiento realizado sin cerrar el caso", async () => {
  seguimientosRepository.findById.mockResolvedValue(followup());
  casosRepository.findById.mockResolvedValue(currentCase({ estado: "SEGUIMIENTO_ACTIVO" }));
  seguimientosRepository.complete.mockResolvedValue({ outcome: "COMPLETED", seguimiento: followup({ estado: "REALIZADO", caso: currentCase({ estado: "SEGUIMIENTO_ACTIVO" }) }) });
  const response = await request(app).patch(`/api/seguimientos/${followupId}/realizar`).set("Authorization", auth()).send({ resultado: "Contacto completado" });
  expect(response.status).toBe(200);
  expect(response.body.followup.caso.estado).toBe("SEGUIMIENTO_ACTIVO");
  expect(response.body.followup.caso.estado).not.toBe("CASO_CERRADO");
});

it("hace idempotente la realización repetida", async () => {
  seguimientosRepository.findById.mockResolvedValue(followup({ estado: "REALIZADO" }));
  casosRepository.findById.mockResolvedValue(currentCase({ estado: "SEGUIMIENTO_ACTIVO" }));
  seguimientosRepository.complete.mockResolvedValue({ outcome: "ALREADY_COMPLETED", seguimiento: followup({ estado: "REALIZADO" }) });
  const response = await request(app).patch(`/api/seguimientos/${followupId}/realizar`).set("Authorization", auth()).send({ resultado: "Contacto completado" });
  expect(response.status).toBe(200);
  expect(response.body.idempotent).toBe(true);
});

it("impide mutaciones a secretaría", async () => {
  const response = await request(app).post(`/api/casos/${caseId}/seguimientos`).set("Authorization", auth("SECRETARIA_SALUD")).send({ fechaProgramada: future(), responsableId: userId });
  expect(response.status).toBe(403);
});
