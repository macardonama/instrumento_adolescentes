import { uuidParamSchema } from "../../utils/validation.js";
import { createServicio, getServicio, listServicios, updateServicio } from "./directorio.service.js";
import { createServicioSchema, listServiciosSchema, updateServicioSchema } from "./directorio.validation.js";

export async function listController(req, res) { res.json({ services: await listServicios(listServiciosSchema.parse(req.query)) }); }
export async function getController(req, res) { res.json({ service: await getServicio(uuidParamSchema.parse(req.params).id) }); }
export async function createController(req, res) { res.status(201).json({ service: await createServicio(createServicioSchema.parse(req.body), req.user, { ip: req.ip, userAgent: req.get("user-agent") ?? null }) }); }
export async function updateController(req, res) { res.json({ service: await updateServicio(uuidParamSchema.parse(req.params).id, updateServicioSchema.parse(req.body), req.user, { ip: req.ip, userAgent: req.get("user-agent") ?? null }) }); }
