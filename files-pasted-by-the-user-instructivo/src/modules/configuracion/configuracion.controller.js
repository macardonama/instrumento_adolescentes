import { uuidParamSchema } from "../../utils/validation.js";
import { createConfiguracion, getConfiguracion, listConfiguraciones, updateConfiguracion } from "./configuracion.service.js";
import { createConfiguracionSchema, listConfiguracionSchema, updateConfiguracionSchema } from "./configuracion.validation.js";

export async function listController(req, res) { res.json({ configurations: await listConfiguraciones(listConfiguracionSchema.parse(req.query)) }); }
export async function getController(req, res) { res.json({ configuration: await getConfiguracion(uuidParamSchema.parse(req.params).id) }); }
export async function createController(req, res) { res.status(201).json({ configuration: await createConfiguracion(createConfiguracionSchema.parse(req.body), req.user, { ip: req.ip, userAgent: req.get("user-agent") ?? null }) }); }
export async function updateController(req, res) { res.json({ configuration: await updateConfiguracion(uuidParamSchema.parse(req.params).id, updateConfiguracionSchema.parse(req.body), req.user, { ip: req.ip, userAgent: req.get("user-agent") ?? null }) }); }
