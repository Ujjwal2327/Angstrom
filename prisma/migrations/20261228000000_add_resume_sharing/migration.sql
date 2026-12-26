-- AlterTable
ALTER TABLE "Resume" ADD COLUMN "shareId" TEXT,
ADD COLUMN "onPortfolio" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE UNIQUE INDEX "Resume_shareId_key" ON "Resume"("shareId");
