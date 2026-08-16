import { getCurrentUser, login } from "./auth.service.js";
import { loginSchema } from "./auth.validation.js";

export async function loginController(req, res) {
  const credentials = loginSchema.parse(req.body);
  const result = await login(credentials, { ip: req.ip, userAgent: req.get("user-agent") ?? null });
  res.status(200).json(result);
}

export async function meController(req, res) {
  const user = await getCurrentUser(req.user.id);
  res.status(200).json({ user });
}
