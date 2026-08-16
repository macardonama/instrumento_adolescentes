import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Role } from "@prisma/client";
import { z } from "zod";

const seedEnv = z.object({
  DATABASE_URL: z.string().startsWith("postgresql://"),
  ADMIN_NAME: z.string().min(1),
  ADMIN_EMAIL: z.string().email(),
  ADMIN_PASSWORD: z.string().min(12),
}).parse(process.env);

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: seedEnv.DATABASE_URL }) });

try {
  const passwordHash = await bcrypt.hash(seedEnv.ADMIN_PASSWORD, 12);
  await prisma.user.upsert({
    where: { email: seedEnv.ADMIN_EMAIL.toLowerCase() },
    update: { nombre: seedEnv.ADMIN_NAME, passwordHash, rol: Role.ADMIN, activo: true },
    create: { nombre: seedEnv.ADMIN_NAME, email: seedEnv.ADMIN_EMAIL.toLowerCase(), passwordHash, rol: Role.ADMIN },
  });
  console.info("Administrador inicial creado o actualizado");
} finally {
  await prisma.$disconnect();
}
