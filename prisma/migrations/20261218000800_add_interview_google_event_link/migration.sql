ALTER TABLE "Interview"
ADD COLUMN "googleEventId" TEXT,
ADD COLUMN "googleEventUrl" TEXT;

CREATE UNIQUE INDEX "Interview_googleEventId_key" ON "Interview"("googleEventId");
