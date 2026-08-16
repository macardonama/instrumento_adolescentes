import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { env } from "./env.js";

const globalForPrisma = globalThis;
const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });

export const prisma = globalForPrisma.__prisma ?? new PrismaClient({ adapter });

if (env.NODE_ENV !== "production") globalForPrisma.__prisma = prisma;
