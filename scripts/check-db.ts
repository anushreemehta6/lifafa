import { config } from "dotenv";
import { getPrisma } from "../lib/db/client";

config({ path: [".env.local", ".env"], quiet: true });

async function main(): Promise<void> {
  const prisma = getPrisma();
  try {
    const envelopes = await prisma.envelope.count();
    console.log(`Database connected. Envelopes stored: ${envelopes}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
