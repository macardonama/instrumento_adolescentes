import { z } from "zod";
import { uuidParamSchema } from "../../utils/validation.js";
import { getAdolescente, listAdolescentes } from "./adolescentes.service.js";

const listSchema = z.object({ institucionId: z.string().uuid().optional() }).strict();
export async function getController(req, res) { res.json({ adolescent: await getAdolescente(uuidParamSchema.parse(req.params).id, req.user) }); }
export async function listController(req, res) { res.json({ adolescents: await listAdolescentes(listSchema.parse(req.query), req.user) }); }
