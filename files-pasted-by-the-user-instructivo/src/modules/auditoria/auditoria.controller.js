import { uuidParamSchema } from "../../utils/validation.js";
import { getAudit, listAudit } from "./auditoria.service.js";
import { listAuditSchema } from "./auditoria.validation.js";

export async function listController(req, res) { res.json({ audit: await listAudit(listAuditSchema.parse(req.query)) }); }
export async function getController(req, res) { res.json({ auditEntry: await getAudit(uuidParamSchema.parse(req.params).id) }); }
