import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "./generated/client";

const globalForPrisma = globalThis as typeof globalThis & { lifafaPrisma?: PrismaClient };

function createClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env and add the Neon pooled connection.");
  }
  return new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });
}

/** One client per process. Next.js reloads modules in development, so it is kept on globalThis. */
export function getPrisma(): PrismaClient {
  globalForPrisma.lifafaPrisma ??= createClient();
  return globalForPrisma.lifafaPrisma;
}
