import { uuidParamSchema } from "../../utils/validation.js";
import { assignCaseResponsible, getCaseWithAudit, listCases, transitionCase } from "./casos.service.js";
import { assignResponsibleSchema, listCasesSchema, transitionSchema } from "./casos.validation.js";

export async function listController(req, res) { res.json({ cases: await listCases(listCasesSchema.parse(req.query), req.user) }); }
export async function getController(req, res) { res.json({ case: await getCaseWithAudit(uuidParamSchema.parse(req.params).id, req.user, { ip: req.ip, userAgent: req.get("user-agent") ?? null }) }); }
export async function assignController(req, res) { const data = assignResponsibleSchema.parse(req.body); res.json(await assignCaseResponsible(uuidParamSchema.parse(req.params).id, data.responsableId, req.user, { ip: req.ip, userAgent: req.get("user-agent") ?? null })); }
export async function transitionController(req, res) {
  const currentCase = await transitionCase(uuidParamSchema.parse(req.params).id, transitionSchema.parse(req.body).estado, req.user, {
    ip: req.ip, userAgent: req.get("user-agent") ?? null,
  });
  res.json({ case: currentCase });
}
