import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/prisma.js", () => ({ prisma: {} }));
vi.mock("../src/modules/auth/auth.repository.js", () => ({ authRepository: { findUserByEmail: vi.fn(), findSafeUserById: vi.fn() } }));
vi.mock("../src/modules/casos/casos.repository.js", () => ({ casosRepository: { findById: vi.fn(), list: vi.fn(), transition: vi.fn() } }));
vi.mock("../src/modules/remisiones/remisiones.repository.js", () => ({
  remisionesRepository: { findById: vi.fn(), listByCase: vi.fn(), create: vi.fn(), confirm: vi.fn() },
}));

const { app } = await import("../src/app.js");
const { casosRepository } = await import("../src/modules/casos/casos.repository.js");
const { remisionesRepository } = await import("../src/modules/remisiones/remisiones.repository.js");

const userId = "5e4e6733-4ea1-4478-837f-11ce781c3406";
const caseId = "d7201280-430f-4763-809d-0c763276e113";
const referralId = "a80890d5-6e3c-4b16-8993-174a7b53a1e7";
const serviceId = "cab852a0-6d2e-47a5-a0de-957893af47b7";

function auth(role = "ADMIN") { return `Bearer ${jwt.sign({ role }, process.env.JWT_SECRET, { subject: userId })}`; }
function currentCase(overrides = {}) { return { id: caseId, institucionId: serviceId, responsableActualId: userId, estado: "CONTACTO_INICIAL_REALIZADO", ...overrides }; }
function referral(overrides = {}) { return { id: referralId, casoId: caseId, recepcionConfirmada: false, caso: currentCase({ estado: "REMISION_REALIZADA" }), ...overrides }; }

beforeEach(() => vi.clearAllMocks());

describe("POST /api/casos/:id/remisiones", () => {
  it("registra una remisión y mantiene el caso abierto", async () => {
    casosRepository.findById.mockResolvedValue(currentCase());
    remisionesRepository.create.mockResolvedValue({ outcome: "CREATED", remision: referral() });
    const response = await request(app).post(`/api/casos/${caseId}/remisiones`).set("Authorization", auth()).send({
      servicioId: serviceId, institucionReceptora: "Hospital receptor",
    });
    expect(response.status).toBe(201);
    expect(response.body.referral.recepcionConfirmada).toBe(false);
  });

  it("rechaza servicios inexistentes o inactivos", async () => {
    casosRepository.findById.mockResolvedValue(currentCase());
    remisionesRepository.create.mockResolvedValue({ outcome: "SERVICE_UNAVAILABLE" });
    const response = await request(app).post(`/api/casos/${caseId}/remisiones`).set("Authorization", auth()).send({ servicioId: serviceId, institucionReceptora: "Hospital" });
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("DIRECTORY_SERVICE_UNAVAILABLE");
  });

  it("no permite mutaciones a SECRETARIA_SALUD", async () => {
    const response = await request(app).post(`/api/casos/${caseId}/remisiones`).set("Authorization", auth("SECRETARIA_SALUD")).send({ servicioId: serviceId, institucionReceptora: "Hospital" });
    expect(response.status).toBe(403);
  });
});

describe("PATCH /api/remisiones/:id/confirmar-recepcion", () => {
  it("confirma recepción sin cerrar automáticamente el caso", async () => {
    remisionesRepository.findById.mockResolvedValue(referral());
    casosRepository.findById.mockResolvedValue(currentCase({ estado: "REMISION_REALIZADA" }));
    remisionesRepository.confirm.mockResolvedValue({ outcome: "CONFIRMED", remision: referral({ recepcionConfirmada: true, caso: currentCase({ estado: "CONTACTO_RECEPTOR_CONFIRMADO" }) }) });
    const response = await request(app).patch(`/api/remisiones/${referralId}/confirmar-recepcion`).set("Authorization", auth()).send({});
    expect(response.status).toBe(200);
    expect(response.body.referral.caso.estado).toBe("CONTACTO_RECEPTOR_CONFIRMADO");
    expect(response.body.referral.caso.estado).not.toBe("CASO_CERRADO");
  });

  it("es idempotente si la recepción ya estaba confirmada", async () => {
    remisionesRepository.findById.mockResolvedValue(referral({ recepcionConfirmada: true }));
    casosRepository.findById.mockResolvedValue(currentCase({ estado: "CONTACTO_RECEPTOR_CONFIRMADO" }));
    remisionesRepository.confirm.mockResolvedValue({ outcome: "ALREADY_CONFIRMED", remision: referral({ recepcionConfirmada: true }) });
    const response = await request(app).patch(`/api/remisiones/${referralId}/confirmar-recepcion`).set("Authorization", auth()).send({});
    expect(response.status).toBe(200);
    expect(response.body.idempotent).toBe(true);
  });
});
