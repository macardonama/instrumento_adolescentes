import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, expect, it, vi } from "vitest";

vi.mock("../src/config/prisma.js", () => ({ prisma: {} }));
vi.mock("../src/modules/auth/auth.repository.js", () => ({ authRepository: { findUserByEmail: vi.fn(), findSafeUserById: vi.fn(), recordSuccessfulLogin: vi.fn() } }));
vi.mock("../src/modules/auditoria/auditoria.repository.js", () => ({ auditoriaRepository: { findById: vi.fn(), list: vi.fn() }, createAudit: vi.fn() }));

const { app } = await import("../src/app.js");
const { auditoriaRepository } = await import("../src/modules/auditoria/auditoria.repository.js");
const userId = "5e4e6733-4ea1-4478-837f-11ce781c3406";
const auditId = "d7201280-430f-4763-809d-0c763276e113";
function auth(role = "ADMIN") { return `Bearer ${jwt.sign({ role }, process.env.JWT_SECRET, { subject: userId })}`; }
beforeEach(() => vi.clearAllMocks());

it("permite a ADMIN consultar auditoría con límite acotado", async () => {
  auditoriaRepository.list.mockResolvedValue([{ id: auditId, accion: "LOGIN_EXITOSO" }]);
  const response = await request(app).get("/api/auditoria?limite=25&accion=LOGIN_EXITOSO").set("Authorization", auth());
  expect(response.status).toBe(200);
  expect(auditoriaRepository.list).toHaveBeenCalledWith({ accion: "LOGIN_EXITOSO" }, 25);
});

it("impide consultar auditoría a roles no administrativos", async () => {
  const response = await request(app).get("/api/auditoria").set("Authorization", auth("SECRETARIA_SALUD"));
  expect(response.status).toBe(403);
});

it("no ofrece edición ni eliminación de auditoría", async () => {
  const patchResponse = await request(app).patch(`/api/auditoria/${auditId}`).set("Authorization", auth()).send({ accion: "ALTERADA" });
  const deleteResponse = await request(app).delete(`/api/auditoria/${auditId}`).set("Authorization", auth());
  expect(patchResponse.status).toBe(404);
  expect(deleteResponse.status).toBe(404);
});
