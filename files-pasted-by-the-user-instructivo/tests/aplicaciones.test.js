import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/prisma.js", () => ({ prisma: {} }));
vi.mock("../src/modules/auth/auth.repository.js", () => ({ authRepository: { findUserByEmail: vi.fn(), findSafeUserById: vi.fn() } }));
vi.mock("../src/modules/instituciones/instituciones.repository.js", () => ({
  institucionesRepository: { findById: vi.fn(), findByCode: vi.fn(), list: vi.fn(), create: vi.fn(), update: vi.fn() },
}));
vi.mock("../src/modules/aplicaciones/aplicaciones.repository.js", () => ({
  aplicacionesRepository: { createWithResponses: vi.fn(), findById: vi.fn(), list: vi.fn() },
}));
vi.mock("../src/modules/adolescentes/adolescentes.repository.js", () => ({
  adolescentesRepository: { findById: vi.fn(), list: vi.fn() },
}));

const { app } = await import("../src/app.js");
const { institucionesRepository } = await import("../src/modules/instituciones/instituciones.repository.js");
const { aplicacionesRepository } = await import("../src/modules/aplicaciones/aplicaciones.repository.js");

const userId = "5e4e6733-4ea1-4478-837f-11ce781c3406";
const institutionA = "cab852a0-6d2e-47a5-a0de-957893af47b7";
const institutionB = "959992b8-d1db-4838-962f-fcb370af088b";

function auth(role, institutionId) {
  const claims = { role };
  if (institutionId) claims.institutionId = institutionId;
  return `Bearer ${jwt.sign(claims, process.env.JWT_SECRET, { subject: userId })}`;
}

function validAnswers() {
  return Array.from({ length: 20 }, (_, index) => ({ pregunta: index + 1, valor: index < 6 ? 3 : 4 }));
}

function payload(overrides = {}) {
  return {
    codigoAdolescente: "A-00123",
    edad: 15,
    institucionId: institutionA,
    lugarAplicacion: "INSTITUCION_EDUCATIVA",
    respuestas: validAnswers(),
    ...overrides,
  };
}

beforeEach(() => vi.clearAllMocks());

describe("POST /api/aplicaciones", () => {
  it("registra una aplicación completa con versión explícita por defecto", async () => {
    institucionesRepository.findById.mockResolvedValue({ id: institutionA, activa: true });
    aplicacionesRepository.createWithResponses.mockImplementation(async (data) => ({
      id: "d7201280-430f-4763-809d-0c763276e113", estado: "RECIBIDA_COMPLETA", versionInstrumento: data.versionInstrumento,
      adolescente: { codigo: data.codigoAdolescente, edad: data.edad }, respuestas: data.respuestas,
    }));
    const response = await request(app).post("/api/aplicaciones").set("Authorization", auth("ADMIN")).send(payload());
    expect(response.status).toBe(201);
    expect(response.body.application.estado).toBe("RECIBIDA_COMPLETA");
    expect(response.body.application.versionInstrumento).toBe("IPBAM-20-1.0");
    expect(aplicacionesRepository.createWithResponses).toHaveBeenCalledOnce();
    expect(aplicacionesRepository.createWithResponses.mock.calls[0][0].ruleResult).toMatchObject({
      profile: "VULNERABILIDAD_GLOBAL",
      versionAlgoritmo: "RULES-1.0",
      safety: { active: true },
    });
  });

  it("guarda explícitamente el estado parcial de una aplicación incompleta", async () => {
    institucionesRepository.findById.mockResolvedValue({ id: institutionA, activa: true });
    aplicacionesRepository.createWithResponses.mockResolvedValue({ id: "d7201280-430f-4763-809d-0c763276e113", estado: "RECIBIDA_INCOMPLETA", resultado: null });
    const response = await request(app).post("/api/aplicaciones").set("Authorization", auth("ADMIN")).send(payload({ respuestas: validAnswers().slice(0, 19) }));
    expect(response.status).toBe(201);
    expect(aplicacionesRepository.createWithResponses.mock.calls[0][0].ruleResult).toMatchObject({
      contextDistress: { status: "INCOMPLETO", score: null, band: null },
      missingQuestions: [20],
    });
  });

  it("rechaza P1-P6 fuera de 0-3", async () => {
    const respuestas = validAnswers();
    respuestas[0].valor = 4;
    const response = await request(app).post("/api/aplicaciones").set("Authorization", auth("ADMIN")).send(payload({ respuestas }));
    expect(response.status).toBe(400);
    expect(aplicacionesRepository.createWithResponses).not.toHaveBeenCalled();
  });

  it("rechaza P7-P20 fuera de 0-4", async () => {
    const respuestas = validAnswers();
    respuestas[6].valor = 5;
    const response = await request(app).post("/api/aplicaciones").set("Authorization", auth("ADMIN")).send(payload({ respuestas }));
    expect(response.status).toBe(400);
  });

  it("rechaza preguntas duplicadas", async () => {
    const respuestas = validAnswers();
    respuestas[19].pregunta = 19;
    const response = await request(app).post("/api/aplicaciones").set("Authorization", auth("ADMIN")).send(payload({ respuestas }));
    expect(response.status).toBe(400);
  });

  it("impide registrar aplicaciones en otra institución", async () => {
    const response = await request(app).post("/api/aplicaciones").set("Authorization", auth("RESPONSABLE_INSTITUCIONAL", institutionA)).send(payload({ institucionId: institutionB }));
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("CROSS_INSTITUTION_ACCESS");
    expect(institucionesRepository.findById).not.toHaveBeenCalled();
  });
});

describe("GET /api/aplicaciones", () => {
  it("fuerza el filtro institucional para responsables", async () => {
    aplicacionesRepository.list.mockResolvedValue([]);
    const response = await request(app).get("/api/aplicaciones").set("Authorization", auth("RESPONSABLE_INSTITUCIONAL", institutionA));
    expect(response.status).toBe(200);
    expect(aplicacionesRepository.list).toHaveBeenCalledWith({ institucionId: institutionA });
  });
});
