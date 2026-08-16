import { uuidParamSchema } from "../../utils/validation.js";
import { listActions, recordAction } from "./rutas.service.js";
import { createAccionSchema } from "./rutas.validation.js";

export async function listController(req, res) {
  res.json({ actions: await listActions(uuidParamSchema.parse(req.params).id, req.user) });
}
export async function createController(req, res) {
  const result = await recordAction(uuidParamSchema.parse(req.params).id, createAccionSchema.parse(req.body), req.user, {
    ip: req.ip, userAgent: req.get("user-agent") ?? null,
  });
  res.status(201).json(result);
}
