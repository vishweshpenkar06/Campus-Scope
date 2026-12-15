-- IMP3.0 Wave 3 (partial): bare inserts must not look trusted; Cutoff gains a
-- real uniqueness contract + quarantine fields.
ALTER TABLE "College" ALTER COLUMN "confidence" SET DEFAULT 0.5;
ALTER TABLE "Placement" ALTER COLUMN "confidence" SET DEFAULT 0.5;
ALTER TABLE "Cutoff" ALTER COLUMN "confidence" SET DEFAULT 0.5;
ALTER TABLE "CapRoundTrend" ALTER COLUMN "confidence" SET DEFAULT 0.5;
ALTER TABLE "SeatMatrix" ALTER COLUMN "confidence" SET DEFAULT 0.5;

ALTER TABLE "Cutoff" ADD COLUMN "hiddenAt" TIMESTAMP(3);
ALTER TABLE "Cutoff" ADD COLUMN "hiddenReason" TEXT;

-- Dedupe before the unique index: keep the lowest id per IDENTITY-key group
-- (IS NOT DISTINCT FROM so NULL branchCode/categoryCode/stage/level/seatType match).
DELETE FROM "Cutoff" a USING "Cutoff" b
WHERE a."id" > b."id"
  AND a."collegeId" = b."collegeId"
  AND a."exam" = b."exam"
  AND a."capRound" = b."capRound"
  AND a."category" = b."category"
  AND a."categoryCode" IS NOT DISTINCT FROM b."categoryCode"
  AND a."branch" = b."branch"
  AND a."branchCode" IS NOT DISTINCT FROM b."branchCode"
  AND a."stage" IS NOT DISTINCT FROM b."stage"
  AND a."level" IS NOT DISTINCT FROM b."level"
  AND a."seatType" IS NOT DISTINCT FROM b."seatType"
  AND a."year" = b."year";

CREATE UNIQUE INDEX "Cutoff_collegeId_exam_capRound_category_categoryCode_branch_bra_key"
  ON "Cutoff"("collegeId", "exam", "capRound", "category", "categoryCode", "branch", "branchCode", "stage", "level", "seatType", "year");
