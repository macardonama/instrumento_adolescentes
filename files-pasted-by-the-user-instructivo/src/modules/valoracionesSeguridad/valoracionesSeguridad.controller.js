import { uuidParamSchema } from "../../utils/validation.js";
import { createValoracion } from "./valoracionesSeguridad.service.js";
import { createValoracionSchema } from "./valoracionesSeguridad.validation.js";

export async function createController(req, res) {
  const valuation = await createValoracion(
    uuidParamSchema.parse(req.params).id,
    createValoracionSchema.parse(req.body),
    req.user,
    { ip: req.ip, userAgent: req.get("user-agent") ?? null },
  );
  res.status(201).json({ valuation });
}
