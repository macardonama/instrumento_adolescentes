import { uuidParamSchema } from "../../utils/validation.js";
import { confirmRemision, createRemision, getRemision, listRemisiones } from "./remisiones.service.js";
import { confirmRemisionSchema, createRemisionSchema } from "./remisiones.validation.js";

const metadata = (req) => ({ ip: req.ip, userAgent: req.get("user-agent") ?? null });
export async function listController(req, res) { res.json({ referrals: await listRemisiones(uuidParamSchema.parse(req.params).id, req.user) }); }
export async function getController(req, res) { res.json({ referral: await getRemision(uuidParamSchema.parse(req.params).id, req.user) }); }
export async function createController(req, res) {
  res.status(201).json({ referral: await createRemision(uuidParamSchema.parse(req.params).id, createRemisionSchema.parse(req.body), req.user, metadata(req)) });
}
export async function confirmController(req, res) {
  res.json(await confirmRemision(uuidParamSchema.parse(req.params).id, confirmRemisionSchema.parse(req.body), req.user, metadata(req)));
}
