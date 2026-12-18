CREATE TABLE "JobSourceSubscription" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "board" TEXT NOT NULL DEFAULT '',
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "JobSourceSubscription_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "JobSourceSubscription_userId_provider_board_key"
ON "JobSourceSubscription"("userId", "provider", "board");
CREATE INDEX "JobSourceSubscription_enabled_provider_idx"
ON "JobSourceSubscription"("enabled", "provider");

ALTER TABLE "JobSourceSubscription"
ADD CONSTRAINT "JobSourceSubscription_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
