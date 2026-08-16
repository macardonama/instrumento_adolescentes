import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/prisma.js", () => ({ prisma: {} }));
vi.mock("../src/modules/auth/auth.repository.js", () => ({ authRepository: { findUserByEmail: vi.fn(), findSafeUserById: vi.fn() } }));
vi.mock("../src/modules/alertas/alertas.repository.js", () => ({
  alertasRepository: { findById: vi.fn(), list: vi.fn(), assume: vi.fn() },
}));

const { app } = await import("../src/app.js");
const { alertasRepository } = await import("../src/modules/alertas/alertas.repository.js");

const professionalId = "5e4e6733-4ea1-4478-837f-11ce781c3406";
const alertId = "d7201280-430f-4763-809d-0c763276e113";
const institutionA = "cab852a0-6d2e-47a5-a0de-957893af47b7";
const institutionB = "959992b8-d1db-4838-962f-fcb370af088b";

function auth(role, institutionId) {
  const claims = { role };
  if (institutionId) claims.institutionId = institutionId;
  return `Bearer ${jwt.sign(claims, process.env.JWT_SECRET, { subject: professionalId })}`;
}

const alert = {
  id: alertId,
  estado: "PENDIENTE_VALORACION",
  responsableId: professionalId,
  proximaAccion: "REALIZAR_VALORACION_SEGURIDAD",
  aplicacion: { institucionId: institutionA },
};

beforeEach(() => vi.clearAllMocks());

describe("POST /api/alertas/:id/asumir", () => {
  it("permite al profesional asumir una alerta", async () => {
    alertasRepository.assume.mockResolvedValue({ outcome: "ASSIGNED", alert });
    const response = await request(app).post(`/api/alertas/${alertId}/asumir`).set("Authorization", auth("PROFESIONAL_SEGURIDAD"));
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ alert: { responsableId: professionalId }, idempotent: false });
    expect(alertasRepository.assume.mock.calls[0][2]).toHaveProperty("ip");
  });

  it("es idempotente para el mismo profesional", async () => {
    alertasRepository.assume.mockResolvedValue({ outcome: "ALREADY_ASSIGNED_TO_USER", alert });
    const response = await request(app).post(`/api/alertas/${alertId}/asumir`).set("Authorization", auth("PROFESIONAL_SEGURIDAD"));
    expect(response.status).toBe(200);
    expect(response.body.idempotent).toBe(true);
  });

  it("devuelve conflicto si otro profesional ya la asumió", async () => {
    alertasRepository.assume.mockResolvedValue({ outcome: "ASSIGNED_TO_OTHER", alert: { ...alert, responsableId: institutionB } });
    const response = await request(app).post(`/api/alertas/${alertId}/asumir`).set("Authorization", auth("PROFESIONAL_SEGURIDAD"));
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("ALERT_ALREADY_ASSIGNED");
  });

  it("rechaza a un responsable institucional", async () => {
    const response = await request(app).post(`/api/alertas/${alertId}/asumir`).set("Authorization", auth("RESPONSABLE_INSTITUCIONAL", institutionA));
    expect(response.status).toBe(403);
    expect(alertasRepository.assume).not.toHaveBeenCalled();
  });
});

describe("GET /api/alertas", () => {
  it("fuerza alcance institucional al responsable", async () => {
    alertasRepository.list.mockResolvedValue([]);
    const response = await request(app).get("/api/alertas").set("Authorization", auth("RESPONSABLE_INSTITUCIONAL", institutionA));
    expect(response.status).toBe(200);
    expect(alertasRepository.list).toHaveBeenCalledWith({ aplicacion: { institucionId: institutionA } });
  });
});
