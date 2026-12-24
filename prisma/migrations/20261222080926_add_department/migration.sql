-- CreateEnum
CREATE TYPE "Department" AS ENUM ('SBU', 'TRAINEE', 'LND', 'OTHER');

-- AlterTable
ALTER TABLE "ProjectEntry" ADD COLUMN     "department" "Department" NOT NULL DEFAULT 'OTHER';
