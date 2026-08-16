import { uuidParamSchema } from "../../utils/validation.js";
import { createUsuario, getUsuario, listUsuarios, updateUsuario } from "./usuarios.service.js";
import { createUsuarioSchema, listUsuariosSchema, updateUsuarioSchema } from "./usuarios.validation.js";

export async function listController(req, res) { res.json({ users: await listUsuarios(listUsuariosSchema.parse(req.query)) }); }
export async function getController(req, res) { res.json({ user: await getUsuario(uuidParamSchema.parse(req.params).id) }); }
export async function createController(req, res) { res.status(201).json({ user: await createUsuario(createUsuarioSchema.parse(req.body)) }); }
export async function updateController(req, res) { res.json({ user: await updateUsuario(uuidParamSchema.parse(req.params).id, updateUsuarioSchema.parse(req.body), req.user) }); }
