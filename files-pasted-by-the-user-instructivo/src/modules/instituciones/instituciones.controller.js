import { uuidParamSchema } from "../../utils/validation.js";
import { createInstitucion, getInstitucion, listInstituciones, updateInstitucion } from "./instituciones.service.js";
import { createInstitucionSchema, listInstitucionesSchema, updateInstitucionSchema } from "./instituciones.validation.js";

export async function listController(req, res) {
  res.json({ institutions: await listInstituciones(listInstitucionesSchema.parse(req.query), req.user) });
}
export async function getController(req, res) {
  res.json({ institution: await getInstitucion(uuidParamSchema.parse(req.params).id, req.user) });
}
export async function createController(req, res) {
  res.status(201).json({ institution: await createInstitucion(createInstitucionSchema.parse(req.body)) });
}
export async function updateController(req, res) {
  res.json({ institution: await updateInstitucion(uuidParamSchema.parse(req.params).id, updateInstitucionSchema.parse(req.body)) });
}
