import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/prisma.js", () => ({ prisma: {} }));
vi.mock("../src/modules/auth/auth.repository.js", () => ({ authRepository: { findUserByEmail: vi.fn(), findSafeUserById: vi.fn() } }));
vi.mock("../src/modules/casos/casos.repository.js", () => ({ casosRepository: { findById: vi.fn(), list: vi.fn(), transition: vi.fn() } }));
vi.mock("../src/modules/rutas/rutas.repository.js", () => ({ rutasRepository: { listActions: vi.fn(), recordAction: vi.fn() } }));

const { app } = await import("../src/app.js");
const { casosRepository } = await import("../src/modules/casos/casos.repository.js");
const { rutasRepository } = await import("../src/modules/rutas/rutas.repository.js");

const userId = "5e4e6733-4ea1-4478-837f-11ce781c3406";
const caseId = "d7201280-430f-4763-809d-0c763276e113";
const institutionId = "cab852a0-6d2e-47a5-a0de-957893af47b7";

function auth(role = "ADMIN") {
  return `Bearer ${jwt.sign({ role }, process.env.JWT_SECRET, { subject: userId })}`;
}

function currentCase(overrides = {}) {
  return { id: caseId, institucionId: institutionId, responsableActualId: userId, estado: "RUTA_ABIERTA", proximaAccion: "REALIZAR_CONTACTO_INICIAL", cierreHabilitado: false, ...overrides };
}

beforeEach(() => vi.clearAllMocks());

describe("POST /api/casos/:id/acciones", () => {
  it("registra una acción sin cambiar el estado", async () => {
    const existing = currentCase();
    casosRepository.findById.mockResolvedValue(existing);
    rutasRepository.recordAction.mockResolvedValue({ outcome: "CREATED", action: { id: userId, tipo: "CONTACTO_TELEFONICO", estadoAnterior: existing.estado, estadoPosterior: existing.estado }, case: existing });
    const response = await request(app).post(`/api/casos/${caseId}/acciones`).set("Authorization", auth()).send({ tipo: "CONTACTO_TELEFONICO", descripcion: "Se documentó el intento de contacto." });
    expect(response.status).toBe(201);
    expect(rutasRepository.recordAction.mock.calls[0][2]).toBe("REALIZAR_CONTACTO_INICIAL");
  });

  it("registra acción y transición permitida como una sola operación", async () => {
    const existing = currentCase();
    casosRepository.findById.mockResolvedValue(existing);
    rutasRepository.recordAction.mockResolvedValue({ outcome: "CREATED", action: { id: userId }, case: currentCase({ estado: "CONTACTO_INICIAL_REALIZADO" }) });
    const response = await request(app).post(`/api/casos/${caseId}/acciones`).set("Authorization", auth()).send({
      tipo: "CONTACTO_INICIAL", descripcion: "Contacto documentado.", estadoPosterior: "CONTACTO_INICIAL_REALIZADO",
    });
    expect(response.status).toBe(201);
    expect(rutasRepository.recordAction.mock.calls[0][2]).toBe("DEFINIR_REMISION_O_SEGUIMIENTO");
  });

  it("mantiene bloqueado el cierre directo desde remisión", async () => {
    casosRepository.findById.mockResolvedValue(currentCase({ estado: "REMISION_REALIZADA" }));
    const response = await request(app).post(`/api/casos/${caseId}/acciones`).set("Authorization", auth()).send({
      tipo: "CIERRE", descripcion: "Intento de cierre.", estadoPosterior: "CASO_CERRADO",
    });
    expect(response.status).toBe(422);
    expect(rutasRepository.recordAction).not.toHaveBeenCalled();
  });

  it("detecta modificación concurrente del caso", async () => {
    casosRepository.findById.mockResolvedValue(currentCase());
    rutasRepository.recordAction.mockResolvedValue({ outcome: "CONCURRENT_CONFLICT" });
    const response = await request(app).post(`/api/casos/${caseId}/acciones`).set("Authorization", auth()).send({ tipo: "NOTA_OPERATIVA", descripcion: "Nota." });
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("CASE_CONCURRENT_CONFLICT");
  });
});

describe("GET /api/casos/:id/acciones", () => {
  it("devuelve la bitácora después de validar acceso al caso", async () => {
    casosRepository.findById.mockResolvedValue(currentCase());
    rutasRepository.listActions.mockResolvedValue([{ id: userId, tipo: "NOTA_OPERATIVA" }]);
    const response = await request(app).get(`/api/casos/${caseId}/acciones`).set("Authorization", auth("SECRETARIA_SALUD"));
    expect(response.status).toBe(200);
    expect(response.body.actions).toHaveLength(1);
  });
});
