import { uuidParamSchema } from "../../utils/validation.js";
import { cancelSeguimiento, completeSeguimiento, createSeguimiento, getSeguimiento, listOverdue, listSeguimientos } from "./seguimientos.service.js";
import { cancelSeguimientoSchema, completeSeguimientoSchema, createSeguimientoSchema } from "./seguimientos.validation.js";

const metadata = (req) => ({ ip: req.ip, userAgent: req.get("user-agent") ?? null });
export async function listController(req, res) { res.json({ followups: await listSeguimientos(uuidParamSchema.parse(req.params).id, req.user) }); }
export async function overdueController(req, res) { res.json({ followups: await listOverdue(req.user) }); }
export async function getController(req, res) { res.json({ followup: await getSeguimiento(uuidParamSchema.parse(req.params).id, req.user) }); }
export async function createController(req, res) { res.status(201).json({ followup: await createSeguimiento(uuidParamSchema.parse(req.params).id, createSeguimientoSchema.parse(req.body), req.user, metadata(req)) }); }
export async function completeController(req, res) { res.json(await completeSeguimiento(uuidParamSchema.parse(req.params).id, completeSeguimientoSchema.parse(req.body), req.user, metadata(req))); }
export async function cancelController(req, res) { const data = cancelSeguimientoSchema.parse(req.body); res.json(await cancelSeguimiento(uuidParamSchema.parse(req.params).id, data.motivo, req.user, metadata(req))); }
