import { uuidParamSchema } from "../../utils/validation.js";
import { assumeAlerta, getAlerta, listAlertas } from "./alertas.service.js";
import { listAlertasSchema } from "./alertas.validation.js";

export async function listController(req, res) {
  res.json({ alerts: await listAlertas(listAlertasSchema.parse(req.query), req.user) });
}
export async function getController(req, res) {
  res.json({ alert: await getAlerta(uuidParamSchema.parse(req.params).id, req.user) });
}
export async function assumeController(req, res) {
  const result = await assumeAlerta(uuidParamSchema.parse(req.params).id, req.user, {
    ip: req.ip,
    userAgent: req.get("user-agent") ?? null,
  });
  res.json(result);
}
