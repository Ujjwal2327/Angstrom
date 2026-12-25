-- Adds one new table. Nothing existing is changed or removed.
CREATE TABLE "Highlight" (
    "id" SERIAL NOT NULL,
    "order" INTEGER NOT NULL,
    "label" TEXT,
    "figure" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "userId" INTEGER NOT NULL,
    CONSTRAINT "Highlight_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Highlight_userId_idx" ON "Highlight"("userId");
ALTER TABLE "Highlight" ADD CONSTRAINT "Highlight_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
