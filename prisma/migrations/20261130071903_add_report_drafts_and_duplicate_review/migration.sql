-- CreateEnum
CREATE TYPE "DraftStatus" AS ENUM ('ACTIVE', 'SUBMITTED', 'DISCARDED');

-- AlterTable
ALTER TABLE "Report" ADD COLUMN     "duplicateWarningReviewed" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "ReportDraft" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT,
    "description" TEXT,
    "categoryId" TEXT,
    "categoryName" TEXT,
    "building" TEXT,
    "floor" TEXT,
    "room" TEXT,
    "locationDirections" TEXT,
    "facilityDetails" TEXT,
    "priority" "Priority" NOT NULL DEFAULT 'NORMAL',
    "currentStep" INTEGER NOT NULL DEFAULT 1,
    "status" "DraftStatus" NOT NULL DEFAULT 'ACTIVE',
    "version" INTEGER NOT NULL DEFAULT 1,
    "submittedReportId" TEXT,
    "duplicateWarningReviewed" BOOLEAN NOT NULL DEFAULT false,
    "lastAutosavedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReportDraft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DraftAttachment" (
    "id" TEXT NOT NULL,
    "draftId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DraftAttachment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ReportDraft_submittedReportId_key" ON "ReportDraft"("submittedReportId");

-- CreateIndex
CREATE INDEX "ReportDraft_userId_status_updatedAt_idx" ON "ReportDraft"("userId", "status", "updatedAt");

-- CreateIndex
CREATE INDEX "DraftAttachment_draftId_idx" ON "DraftAttachment"("draftId");

-- AddForeignKey
ALTER TABLE "ReportDraft" ADD CONSTRAINT "ReportDraft_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DraftAttachment" ADD CONSTRAINT "DraftAttachment_draftId_fkey" FOREIGN KEY ("draftId") REFERENCES "ReportDraft"("id") ON DELETE CASCADE ON UPDATE CASCADE;
