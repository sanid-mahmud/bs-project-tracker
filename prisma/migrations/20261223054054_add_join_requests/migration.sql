-- CreateEnum
CREATE TYPE "RequestStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'JOINED');

-- CreateTable
CREATE TABLE "JoinRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "projectName" TEXT NOT NULL,
    "projectNameKey" TEXT NOT NULL,
    "projectRole" "ProjectRole" NOT NULL,
    "roleText" TEXT,
    "work" TEXT,
    "status" "RequestStatus" NOT NULL DEFAULT 'PENDING',
    "seenByPm" BOOLEAN NOT NULL DEFAULT false,
    "seenByUser" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JoinRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "JoinRequest_userId_projectNameKey_key" ON "JoinRequest"("userId", "projectNameKey");

-- AddForeignKey
ALTER TABLE "JoinRequest" ADD CONSTRAINT "JoinRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
