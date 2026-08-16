import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/prisma.js", () => ({ prisma: {} }));
vi.mock("../src/modules/instituciones/instituciones.repository.js", () => ({
  institucionesRepository: { findById: vi.fn(), findByCode: vi.fn(), list: vi.fn(), create: vi.fn(), update: vi.fn() },
}));
vi.mock("../src/modules/usuarios/usuarios.repository.js", () => ({
  usuariosRepository: { findById: vi.fn(), findByEmail: vi.fn(), list: vi.fn(), create: vi.fn(), update: vi.fn() },
}));
vi.mock("../src/modules/configuracion/configuracion.repository.js", () => ({
  configuracionRepository: { findById: vi.fn(), findByKey: vi.fn(), list: vi.fn(), create: vi.fn(), update: vi.fn() },
}));
vi.mock("../src/modules/directorio/directorio.repository.js", () => ({
  directorioRepository: { findById: vi.fn(), list: vi.fn(), create: vi.fn(), update: vi.fn() },
}));
vi.mock("../src/modules/auth/auth.repository.js", () => ({
  authRepository: { findUserByEmail: vi.fn(), findSafeUserById: vi.fn() },
}));

const { app } = await import("../src/app.js");
const { institucionesRepository } = await import("../src/modules/instituciones/instituciones.repository.js");
const { usuariosRepository } = await import("../src/modules/usuarios/usuarios.repository.js");
const { configuracionRepository } = await import("../src/modules/configuracion/configuracion.repository.js");
const { directorioRepository } = await import("../src/modules/directorio/directorio.repository.js");

const adminId = "5e4e6733-4ea1-4478-837f-11ce781c3406";
const institutionA = "cab852a0-6d2e-47a5-a0de-957893af47b7";
const institutionB = "959992b8-d1db-4838-962f-fcb370af088b";

function token(role, institutionId) {
  const claims = { role };
  if (institutionId) claims.institutionId = institutionId;
  return jwt.sign(claims, process.env.JWT_SECRET, { subject: adminId });
}

function auth(role, institutionId) {
  return `Bearer ${token(role, institutionId)}`;
}

beforeEach(() => vi.clearAllMocks());

describe("instituciones", () => {
  it("permite a ADMIN crear una institución", async () => {
    const institution = { id: institutionA, nombre: "Colegio Central", codigo: "COL-01", tipo: "EDUCATIVA", municipio: "Bogotá", activa: true };
    institucionesRepository.findByCode.mockResolvedValue(null);
    institucionesRepository.create.mockResolvedValue(institution);
    const response = await request(app).post("/api/instituciones").set("Authorization", auth("ADMIN")).send({
      nombre: institution.nombre, codigo: institution.codigo, tipo: institution.tipo, municipio: institution.municipio,
    });
    expect(response.status).toBe(201);
    expect(response.body.institution.codigo).toBe("COL-01");
  });

  it("impide que un responsable consulte otra institución", async () => {
    const response = await request(app).get(`/api/instituciones/${institutionB}`).set("Authorization", auth("RESPONSABLE_INSTITUCIONAL", institutionA));
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("CROSS_INSTITUTION_ACCESS");
    expect(institucionesRepository.findById).not.toHaveBeenCalled();
  });
});

describe("usuarios", () => {
  it("impide administrar usuarios a un rol no ADMIN", async () => {
    const response = await request(app).get("/api/usuarios").set("Authorization", auth("SECRETARIA_SALUD"));
    expect(response.status).toBe(403);
  });

  it("crea usuarios sin devolver contraseña ni hash", async () => {
    usuariosRepository.findByEmail.mockResolvedValue(null);
    usuariosRepository.create.mockImplementation(async (data) => ({ id: institutionB, nombre: data.nombre, email: data.email, rol: data.rol, activo: true }));
    const response = await request(app).post("/api/usuarios").set("Authorization", auth("ADMIN")).send({
      nombre: "Secretaría", email: "secretaria@example.com", password: "Strong-password-2026!", rol: "SECRETARIA_SALUD",
    });
    expect(response.status).toBe(201);
    expect(response.body.user).not.toHaveProperty("password");
    expect(response.body.user).not.toHaveProperty("passwordHash");
    expect(usuariosRepository.create.mock.calls[0][0].passwordHash).toMatch(/^\$2/);
  });
});

describe("configuración", () => {
  it("rechaza valores incompatibles con el tipo declarado", async () => {
    const response = await request(app).post("/api/configuracion").set("Authorization", auth("ADMIN")).send({
      clave: "ALERTA_TIEMPO_ESCALAMIENTO", tipo: "NUMBER", valor: "quince",
    });
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("CONFIG_VALUE_TYPE_MISMATCH");
    expect(configuracionRepository.create).not.toHaveBeenCalled();
  });
});

describe("directorio", () => {
  it("guarda datos operativos enviados y actualiza su fecha", async () => {
    directorioRepository.create.mockImplementation(async (data) => ({ id: institutionB, ...data }));
    const response = await request(app).post("/api/directorio").set("Authorization", auth("ADMIN")).send({
      nombre: "Servicio municipal", tipo: "SALUD", usoPrincipal: "Orientación", formaAcceso: "Cita", territorio: "Bogotá", telefono: "1234567",
    });
    expect(response.status).toBe(201);
    expect(response.body.service.telefono).toBe("1234567");
    expect(directorioRepository.create.mock.calls[0][0].fechaUltimaActualizacion).toBeInstanceOf(Date);
  });
});
