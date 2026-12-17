CREATE TYPE "WorkspaceRole" AS ENUM ('OWNER', 'ADMIN', 'MEMBER');
CREATE TYPE "FactSourceType" AS ENUM ('USER_INPUT', 'RESUME', 'DOCUMENT', 'IMPORT');
CREATE TYPE "JobSource" AS ENUM ('MANUAL', 'COMPANY_SITE', 'ATS_PROVIDER', 'REFERRAL');
CREATE TYPE "JobStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'CLOSED', 'UNKNOWN');
CREATE TYPE "ApplicationStatus" AS ENUM ('SAVED', 'PLANNING', 'APPLIED', 'ASSESSMENT', 'INTERVIEW', 'OFFER', 'REJECTED', 'WITHDRAWN');
CREATE TYPE "DocumentKind" AS ENUM ('RESUME', 'COVER_LETTER', 'PORTFOLIO', 'OTHER');
CREATE TYPE "InterviewType" AS ENUM ('RECRUITER', 'TECHNICAL', 'BEHAVIORAL', 'CASE', 'OTHER');
CREATE TYPE "AuditAction" AS ENUM ('CREATE', 'UPDATE', 'DELETE', 'EXPORT', 'LOGIN');

CREATE TABLE "User" (
  "id" TEXT NOT NULL, "email" TEXT NOT NULL, "name" TEXT, "passwordHash" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

CREATE TABLE "Workspace" (
  "id" TEXT NOT NULL, "name" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Workspace_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "WorkspaceMember" (
  "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "workspaceId" TEXT NOT NULL,
  "role" "WorkspaceRole" NOT NULL DEFAULT 'MEMBER', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WorkspaceMember_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "WorkspaceMember_userId_workspaceId_key" ON "WorkspaceMember"("userId", "workspaceId");
CREATE INDEX "WorkspaceMember_workspaceId_role_idx" ON "WorkspaceMember"("workspaceId", "role");

CREATE TABLE "CandidateFact" (
  "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "category" TEXT NOT NULL, "value" JSONB NOT NULL,
  "sourceType" "FactSourceType" NOT NULL DEFAULT 'USER_INPUT', "sourceLabel" TEXT,
  "verified" BOOLEAN NOT NULL DEFAULT false, "verifiedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CandidateFact_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CandidateFact_userId_category_idx" ON "CandidateFact"("userId", "category");

CREATE TABLE "JobPosting" (
  "id" TEXT NOT NULL, "workspaceId" TEXT NOT NULL, "source" "JobSource" NOT NULL DEFAULT 'MANUAL',
  "sourceKey" TEXT, "canonicalUrl" TEXT, "company" TEXT NOT NULL, "title" TEXT NOT NULL,
  "description" TEXT NOT NULL, "location" TEXT, "employmentType" TEXT, "salaryMin" INTEGER, "salaryMax" INTEGER,
  "currency" TEXT NOT NULL DEFAULT 'INR', "status" "JobStatus" NOT NULL DEFAULT 'UNKNOWN',
  "postedAt" TIMESTAMP(3), "expiresAt" TIMESTAMP(3), "contentHash" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "JobPosting_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "JobPosting_workspaceId_source_sourceKey_key" ON "JobPosting"("workspaceId", "source", "sourceKey");
CREATE INDEX "JobPosting_workspaceId_status_updatedAt_idx" ON "JobPosting"("workspaceId", "status", "updatedAt");
CREATE INDEX "JobPosting_company_title_idx" ON "JobPosting"("company", "title");

CREATE TABLE "JobRequirement" (
  "id" TEXT NOT NULL, "jobId" TEXT NOT NULL, "label" TEXT NOT NULL, "category" TEXT NOT NULL,
  "required" BOOLEAN NOT NULL DEFAULT false, "importance" INTEGER NOT NULL DEFAULT 3,
  CONSTRAINT "JobRequirement_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "JobRequirement_jobId_required_idx" ON "JobRequirement"("jobId", "required");

CREATE TABLE "MatchAssessment" (
  "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "jobId" TEXT NOT NULL, "score" INTEGER NOT NULL,
  "explanation" JSONB NOT NULL, "assessedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MatchAssessment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MatchAssessment_userId_jobId_key" ON "MatchAssessment"("userId", "jobId");
CREATE INDEX "MatchAssessment_userId_score_idx" ON "MatchAssessment"("userId", "score");

CREATE TABLE "CareerDocument" (
  "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "kind" "DocumentKind" NOT NULL, "title" TEXT NOT NULL,
  "storageKey" TEXT, "mimeType" TEXT, "version" INTEGER NOT NULL DEFAULT 1, "contentText" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CareerDocument_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CareerDocument_userId_kind_updatedAt_idx" ON "CareerDocument"("userId", "kind", "updatedAt");

CREATE TABLE "Application" (
  "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "jobId" TEXT, "company" TEXT NOT NULL, "roleTitle" TEXT NOT NULL,
  "jobUrl" TEXT, "status" "ApplicationStatus" NOT NULL DEFAULT 'SAVED', "appliedAt" TIMESTAMP(3),
  "nextAction" TEXT, "nextActionAt" TIMESTAMP(3), "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Application_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Application_userId_status_updatedAt_idx" ON "Application"("userId", "status", "updatedAt");

CREATE TABLE "ApplicationEvent" (
  "id" TEXT NOT NULL, "applicationId" TEXT NOT NULL, "fromStatus" "ApplicationStatus",
  "toStatus" "ApplicationStatus" NOT NULL, "note" TEXT, "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ApplicationEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ApplicationEvent_applicationId_occurredAt_idx" ON "ApplicationEvent"("applicationId", "occurredAt");

CREATE TABLE "Interview" (
  "id" TEXT NOT NULL, "applicationId" TEXT NOT NULL, "type" "InterviewType" NOT NULL DEFAULT 'OTHER',
  "scheduledAt" TIMESTAMP(3), "location" TEXT, "notes" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Interview_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Interview_applicationId_scheduledAt_idx" ON "Interview"("applicationId", "scheduledAt");

CREATE TABLE "AiUsage" (
  "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "provider" TEXT NOT NULL, "model" TEXT, "task" TEXT NOT NULL,
  "inputTokens" INTEGER NOT NULL DEFAULT 0, "outputTokens" INTEGER NOT NULL DEFAULT 0,
  "estimatedCost" DECIMAL(12,6), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AiUsage_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AiUsage_userId_createdAt_idx" ON "AiUsage"("userId", "createdAt");

CREATE TABLE "BackgroundTask" (
  "id" TEXT NOT NULL, "taskType" TEXT NOT NULL, "idempotencyKey" TEXT NOT NULL, "payload" JSONB NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING', "attempts" INTEGER NOT NULL DEFAULT 0,
  "runAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BackgroundTask_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "BackgroundTask_idempotencyKey_key" ON "BackgroundTask"("idempotencyKey");
CREATE INDEX "BackgroundTask_status_runAt_idx" ON "BackgroundTask"("status", "runAt");

CREATE TABLE "AuditEvent" (
  "id" TEXT NOT NULL, "userId" TEXT, "action" "AuditAction" NOT NULL, "entityType" TEXT NOT NULL,
  "entityId" TEXT, "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AuditEvent_userId_createdAt_idx" ON "AuditEvent"("userId", "createdAt");

ALTER TABLE "WorkspaceMember" ADD CONSTRAINT "WorkspaceMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WorkspaceMember" ADD CONSTRAINT "WorkspaceMember_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CandidateFact" ADD CONSTRAINT "CandidateFact_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "JobPosting" ADD CONSTRAINT "JobPosting_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "JobRequirement" ADD CONSTRAINT "JobRequirement_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "JobPosting"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MatchAssessment" ADD CONSTRAINT "MatchAssessment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MatchAssessment" ADD CONSTRAINT "MatchAssessment_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "JobPosting"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CareerDocument" ADD CONSTRAINT "CareerDocument_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Application" ADD CONSTRAINT "Application_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Application" ADD CONSTRAINT "Application_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "JobPosting"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ApplicationEvent" ADD CONSTRAINT "ApplicationEvent_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Interview" ADD CONSTRAINT "Interview_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AiUsage" ADD CONSTRAINT "AiUsage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
