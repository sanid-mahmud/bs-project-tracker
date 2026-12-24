-- CreateTable
CREATE TABLE "Project" (
    "nameKey" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "startDate" DATE NOT NULL,
    "lastDate" DATE NOT NULL,
    "gitLink" TEXT NOT NULL,
    "invitedEmails" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("nameKey")
);
