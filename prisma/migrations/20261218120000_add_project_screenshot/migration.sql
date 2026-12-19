-- CreateTable
CREATE TABLE
  "ProjectScreenshot" (
    "projectId" INTEGER NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "image" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProjectScreenshot_pkey" PRIMARY KEY ("projectId")
  );

-- AddForeignKey
ALTER TABLE "ProjectScreenshot" ADD CONSTRAINT "ProjectScreenshot_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE;