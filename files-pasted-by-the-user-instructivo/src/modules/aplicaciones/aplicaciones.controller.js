import { uuidParamSchema } from "../../utils/validation.js";
import { createAplicacion, getAplicacion, listAplicaciones } from "./aplicaciones.service.js";
import { createAplicacionSchema, listAplicacionesSchema } from "./aplicaciones.validation.js";

export async function createController(req, res) {
  res.status(201).json({ application: await createAplicacion(createAplicacionSchema.parse(req.body), req.user) });
}
export async function getController(req, res) {
  res.json({ application: await getAplicacion(uuidParamSchema.parse(req.params).id, req.user) });
}
export async function listController(req, res) {
  res.json({ applications: await listAplicaciones(listAplicacionesSchema.parse(req.query), req.user) });
}
