import { populationDashboard, routesDashboard, securityDashboard } from "./dashboard.service.js";
import { dashboardFiltersSchema } from "./dashboard.validation.js";

export async function populationController(req, res) { res.json(await populationDashboard(dashboardFiltersSchema.parse(req.query), req.user)); }
export async function securityController(req, res) { res.json(await securityDashboard(dashboardFiltersSchema.parse(req.query), req.user)); }
export async function routesController(req, res) { res.json(await routesDashboard(dashboardFiltersSchema.parse(req.query), req.user)); }
