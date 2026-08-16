import { uuidParamSchema } from "../../utils/validation.js";
import { addProtectionAction, closeProtectionRoute, createProtectionRoute, getProtectionRoute, listProtectionRoutes } from "./proteccion.service.js";
import { closeProtectionRouteSchema, createProtectionActionSchema, createProtectionRouteSchema } from "./proteccion.validation.js";

const metadata = (req) => ({ ip: req.ip, userAgent: req.get("user-agent") ?? null });
export async function listController(req, res) { res.json({ protectionRoutes: await listProtectionRoutes(uuidParamSchema.parse(req.params).id, req.user) }); }
export async function getController(req, res) { res.json({ protectionRoute: await getProtectionRoute(uuidParamSchema.parse(req.params).id, req.user) }); }
export async function createController(req, res) { res.status(201).json({ protectionRoute: await createProtectionRoute(uuidParamSchema.parse(req.params).id, createProtectionRouteSchema.parse(req.body), req.user, metadata(req)) }); }
export async function actionController(req, res) { res.status(201).json({ action: await addProtectionAction(uuidParamSchema.parse(req.params).id, createProtectionActionSchema.parse(req.body), req.user, metadata(req)) }); }
export async function closeController(req, res) { const data = closeProtectionRouteSchema.parse(req.body); res.json(await closeProtectionRoute(uuidParamSchema.parse(req.params).id, data.motivoCierre, req.user, metadata(req))); }
