import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/prisma.js", () => ({ prisma: {} }));
vi.mock("../src/modules/auth/auth.repository.js", () => ({ authRepository: { findUserByEmail: vi.fn(), findSafeUserById: vi.fn() } }));
vi.mock("../src/modules/casos/casos.repository.js", () => ({
  casosRepository: { findById: vi.fn(), list: vi.fn(), transition: vi.fn(), auditNominalRead: vi.fn(), assignResponsible: vi.fn() },
}));

const { app } = await import("../src/app.js");
const { casosRepository } = await import("../src/modules/casos/casos.repository.js");

const userId = "5e4e6733-4ea1-4478-837f-11ce781c3406";
const caseId = "d7201280-430f-4763-809d-0c763276e113";
const institutionA = "cab852a0-6d2e-47a5-a0de-957893af47b7";
const institutionB = "959992b8-d1db-4838-962f-fcb370af088b";

function auth(role, institutionId) {
  const claims = { role };
  if (institutionId) claims.institutionId = institutionId;
  return `Bearer ${jwt.sign(claims, process.env.JWT_SECRET, { subject: userId })}`;
}

function currentCase(overrides = {}) {
  return {
    id: caseId,
    institucionId: institutionA,
    responsableActualId: userId,
    estado: "VALORACION_SEGURIDAD_EN_CURSO",
    cierreHabilitado: false,
    ...overrides,
  };
}

beforeEach(() => vi.clearAllMocks());

describe("máquina de estados de casos", () => {
  it("permite una transición definida y delega una actualización condicional", async () => {
    casosRepository.findById.mockResolvedValue(currentCase());
    casosRepository.transition.mockResolvedValue({ outcome: "UPDATED", case: currentCase({ estado: "RUTA_ABIERTA" }) });
    const response = await request(app).post(`/api/casos/${caseId}/transiciones`).set("Authorization", auth("PROFESIONAL_SEGURIDAD")).send({ estado: "RUTA_ABIERTA" });
    expect(response.status).toBe(200);
    expect(casosRepository.transition).toHaveBeenCalledWith(caseId, "VALORACION_SEGURIDAD_EN_CURSO", "RUTA_ABIERTA", "REALIZAR_CONTACTO_INICIAL", expect.anything(), expect.anything());
  });

  it("CP-09 bloquea cierre directo después de una remisión", async () => {
    casosRepository.findById.mockResolvedValue(currentCase({ estado: "REMISION_REALIZADA" }));
    const response = await request(app).post(`/api/casos/${caseId}/transiciones`).set("Authorization", auth("ADMIN")).send({ estado: "CASO_CERRADO" });
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("CASE_TRANSITION_NOT_ALLOWED");
  });

  it("bloquea cierre desde CIERRE_PENDIENTE sin evidencia habilitante", async () => {
    casosRepository.findById.mockResolvedValue(currentCase({ estado: "CIERRE_PENDIENTE", cierreHabilitado: false }));
    const response = await request(app).post(`/api/casos/${caseId}/transiciones`).set("Authorization", auth("ADMIN")).send({ estado: "CASO_CERRADO" });
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("CASE_CLOSURE_REQUIREMENTS_NOT_MET");
  });

  it("reserva la identificación de emergencia al profesional", async () => {
    casosRepository.findById.mockResolvedValue(currentCase());
    const response = await request(app).post(`/api/casos/${caseId}/transiciones`).set("Authorization", auth("RESPONSABLE_INSTITUCIONAL", institutionA)).send({ estado: "EMERGENCIA_IDENTIFICADA" });
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("EMERGENCY_ROLE_REQUIRED");
  });

  it("impide acceso cruzado entre instituciones", async () => {
    casosRepository.findById.mockResolvedValue(currentCase({ institucionId: institutionB }));
    const response = await request(app).get(`/api/casos/${caseId}`).set("Authorization", auth("RESPONSABLE_INSTITUCIONAL", institutionA));
    expect(response.status).toBe(403);
  });
});

describe("listado de casos", () => {
  it("audita la consulta nominal después de validar el alcance", async () => {
    casosRepository.findById.mockResolvedValue(currentCase());
    const response = await request(app).get(`/api/casos/${caseId}`).set("Authorization", auth("ADMIN"));
    expect(response.status).toBe(200);
    expect(casosRepository.auditNominalRead).toHaveBeenCalledWith(expect.objectContaining({ id: caseId }), expect.objectContaining({ id: userId }), expect.anything());
  });

  it("audita el cambio de responsable sin modificar el estado", async () => {
    casosRepository.findById.mockResolvedValue(currentCase());
    casosRepository.assignResponsible.mockResolvedValue({ outcome: "UPDATED", case: currentCase({ responsableActualId: institutionB }) });
    const response = await request(app).patch(`/api/casos/${caseId}/responsable`).set("Authorization", auth("ADMIN")).send({ responsableId: institutionB });
    expect(response.status).toBe(200);
    expect(response.body.case.estado).toBe("VALORACION_SEGURIDAD_EN_CURSO");
  });

  it("fuerza el filtro de institución", async () => {
    casosRepository.list.mockResolvedValue([]);
    const response = await request(app).get("/api/casos").set("Authorization", auth("RESPONSABLE_INSTITUCIONAL", institutionA));
    expect(response.status).toBe(200);
    expect(casosRepository.list).toHaveBeenCalledWith({ institucionId: institutionA });
  });
});
