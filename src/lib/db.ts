import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// the driver already treats "require" as "verify-full"; saying so stops its warning
const connectionString = process.env.DATABASE_URL?.replace("sslmode=require", "sslmode=verify-full");

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
