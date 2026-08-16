import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/prisma.js", () => ({ prisma: {} }));
vi.mock("../src/modules/auth/auth.repository.js", () => ({ authRepository: { findUserByEmail: vi.fn(), findSafeUserById: vi.fn() } }));
vi.mock("../src/modules/valoracionesSeguridad/valoracionesSeguridad.repository.js", () => ({
  valoracionesSeguridadRepository: { createForAlert: vi.fn() },
}));

const { app } = await import("../src/app.js");
const { valoracionesSeguridadRepository } = await import("../src/modules/valoracionesSeguridad/valoracionesSeguridad.repository.js");

const professionalId = "5e4e6733-4ea1-4478-837f-11ce781c3406";
const alertId = "d7201280-430f-4763-809d-0c763276e113";

function auth(role) {
  return `Bearer ${jwt.sign({ role }, process.env.JWT_SECRET, { subject: professionalId })}`;
}

function payload() {
  return {
    ideacionActual: false,
    intencion: false,
    plan: false,
    accesoMedios: false,
    intentoReciente: false,
    autolesionReciente: false,
    consumoRelevante: false,
    agitacion: false,
    desesperanza: false,
    adultoProtector: true,
    condicionesSeguridad: "Valoración ingresada manualmente por el profesional",
    observaciones: null,
  };
}

beforeEach(() => vi.clearAllMocks());

describe("POST /api/alertas/:id/valoracion", () => {
  it("registra los datos humanos sin derivarlos de P5/P6", async () => {
    valoracionesSeguridadRepository.createForAlert.mockImplementation(async (_id, data) => ({
      outcome: "CREATED",
      valuation: { id: professionalId, ...data, profesionalId: professionalId, alerta: { estado: "EN_VALORACION" } },
    }));
    const input = payload();
    const response = await request(app).post(`/api/alertas/${alertId}/valoracion`).set("Authorization", auth("PROFESIONAL_SEGURIDAD")).send(input);
    expect(response.status).toBe(201);
    expect(response.body.valuation).toMatchObject(input);
    expect(valoracionesSeguridadRepository.createForAlert.mock.calls[0][1]).toEqual(input);
  });

  it("exige todos los campos profesionales", async () => {
    const input = payload();
    delete input.plan;
    const response = await request(app).post(`/api/alertas/${alertId}/valoracion`).set("Authorization", auth("PROFESIONAL_SEGURIDAD")).send(input);
    expect(response.status).toBe(400);
    expect(valoracionesSeguridadRepository.createForAlert).not.toHaveBeenCalled();
  });

  it("rechaza roles sin permiso profesional", async () => {
    const response = await request(app).post(`/api/alertas/${alertId}/valoracion`).set("Authorization", auth("RESPONSABLE_INSTITUCIONAL")).send(payload());
    expect(response.status).toBe(403);
  });

  it("exige que el usuario sea responsable de la alerta", async () => {
    valoracionesSeguridadRepository.createForAlert.mockResolvedValue({ outcome: "NOT_RESPONSIBLE" });
    const response = await request(app).post(`/api/alertas/${alertId}/valoracion`).set("Authorization", auth("PROFESIONAL_SEGURIDAD")).send(payload());
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("ALERT_RESPONSIBILITY_REQUIRED");
  });

  it("bloquea una segunda valoración inicial", async () => {
    valoracionesSeguridadRepository.createForAlert.mockResolvedValue({ outcome: "ALREADY_EXISTS" });
    const response = await request(app).post(`/api/alertas/${alertId}/valoracion`).set("Authorization", auth("PROFESIONAL_SEGURIDAD")).send(payload());
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("VALUATION_ALREADY_EXISTS");
  });
});
