import bcrypt from "bcryptjs";
import express from "express";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/prisma.js", () => ({ prisma: {} }));
vi.mock("../src/modules/auth/auth.repository.js", () => ({
  authRepository: {
    findUserByEmail: vi.fn(),
    findSafeUserById: vi.fn(),
    recordSuccessfulLogin: vi.fn(),
  },
}));

const { app } = await import("../src/app.js");
const { authenticateJWT, authorizeRoles } = await import("../src/middlewares/auth.js");
const { errorHandler } = await import("../src/middlewares/error-handler.js");
const { authRepository } = await import("../src/modules/auth/auth.repository.js");

const baseUser = {
  id: "5e4e6733-4ea1-4478-837f-11ce781c3406",
  nombre: "Admin",
  email: "admin@test.local",
  rol: "ADMIN",
  institucionId: null,
  activo: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

beforeAll(async () => {
  baseUser.passwordHash = await bcrypt.hash("Correct-password-2026!", 4);
});

describe("POST /api/auth/login", () => {
  it("devuelve un JWT mínimo con credenciales correctas", async () => {
    authRepository.findUserByEmail.mockResolvedValue(baseUser);
    const response = await request(app).post("/api/auth/login").send({
      email: "ADMIN@test.local",
      password: "Correct-password-2026!",
    });

    expect(response.status).toBe(200);
    const payload = jwt.verify(response.body.token, process.env.JWT_SECRET);
    expect(payload).toMatchObject({ sub: baseUser.id, role: "ADMIN" });
    expect(payload).not.toHaveProperty("email");
    expect(payload).not.toHaveProperty("passwordHash");
    expect(authRepository.recordSuccessfulLogin).toHaveBeenCalledWith(baseUser.id, expect.objectContaining({ ip: expect.any(String) }));
  });

  it("rechaza una contraseña incorrecta", async () => {
    authRepository.findUserByEmail.mockResolvedValue(baseUser);
    const response = await request(app).post("/api/auth/login").send({ email: baseUser.email, password: "wrong" });
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("no revela si el usuario no existe", async () => {
    authRepository.findUserByEmail.mockResolvedValue(null);
    const response = await request(app).post("/api/auth/login").send({ email: "nobody@test.local", password: "wrong" });
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("rechaza un usuario inactivo", async () => {
    authRepository.findUserByEmail.mockResolvedValue({ ...baseUser, activo: false });
    const response = await request(app).post("/api/auth/login").send({ email: baseUser.email, password: "Correct-password-2026!" });
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("USER_INACTIVE");
  });
});

describe("GET /api/auth/me", () => {
  it("rechaza una solicitud sin token", async () => {
    const response = await request(app).get("/api/auth/me");
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTH_TOKEN_REQUIRED");
  });

  it("rechaza un token inválido", async () => {
    const response = await request(app).get("/api/auth/me").set("Authorization", "Bearer invalid-token");
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTH_TOKEN_INVALID");
  });

  it("devuelve el usuario sin passwordHash", async () => {
    const { passwordHash: _passwordHash, ...safeUser } = baseUser;
    authRepository.findSafeUserById.mockResolvedValue(safeUser);
    const token = jwt.sign({ role: "ADMIN" }, process.env.JWT_SECRET, { subject: baseUser.id });
    const response = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe(baseUser.email);
    expect(response.body.user).not.toHaveProperty("passwordHash");
  });
});

describe("authorizeRoles", () => {
  it("rechaza un rol no autorizado", async () => {
    const protectedApp = express();
    protectedApp.get("/admin", authenticateJWT, authorizeRoles("ADMIN"), (_req, res) => res.sendStatus(204));
    protectedApp.use(errorHandler);
    const token = jwt.sign({ role: "SECRETARIA_SALUD" }, process.env.JWT_SECRET, { subject: baseUser.id });
    const response = await request(protectedApp).get("/admin").set("Authorization", `Bearer ${token}`);
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });
});

describe("CORS para el frontend", () => {
  it("autoriza el origen configurado", async () => {
    const response = await request(app).options("/api/auth/login").set("Origin", "http://localhost:5173").set("Access-Control-Request-Method", "POST");
    expect(response.status).toBe(204);
    expect(response.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
  });

  it("no autoriza orígenes ajenos", async () => {
    const response = await request(app).options("/api/auth/login").set("Origin", "https://origen-no-autorizado.test").set("Access-Control-Request-Method", "POST");
    expect(response.headers).not.toHaveProperty("access-control-allow-origin");
  });
});
