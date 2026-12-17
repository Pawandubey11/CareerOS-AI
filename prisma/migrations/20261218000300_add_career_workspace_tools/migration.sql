CREATE TABLE "CareerContact" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "company" TEXT,
  "role" TEXT,
  "email" TEXT,
  "profileUrl" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CareerContact_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "CareerTask" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "dueAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CareerTask_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "CareerNote" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CareerNote_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "InterviewStory" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "situation" TEXT NOT NULL,
  "task" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "result" TEXT NOT NULL,
  "skills" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "InterviewStory_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CareerContact_userId_updatedAt_idx" ON "CareerContact"("userId","updatedAt");
CREATE INDEX "CareerTask_userId_dueAt_idx" ON "CareerTask"("userId","dueAt");
CREATE INDEX "CareerNote_userId_updatedAt_idx" ON "CareerNote"("userId","updatedAt");
CREATE INDEX "InterviewStory_userId_updatedAt_idx" ON "InterviewStory"("userId","updatedAt");
ALTER TABLE "CareerContact" ADD CONSTRAINT "CareerContact_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CareerTask" ADD CONSTRAINT "CareerTask_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CareerNote" ADD CONSTRAINT "CareerNote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InterviewStory" ADD CONSTRAINT "InterviewStory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
