-- Additive participant identity fields for the AH Valentine's 2027 experience.
-- This migration is intentionally NOT applied to any database by this commit.
ALTER TABLE "Profile"
  ADD COLUMN "anonymousDisplayName" TEXT,
  ADD COLUMN "anonymousIdentifier" TEXT,
  ADD COLUMN "introduction" TEXT,
  ADD COLUMN "isEligible" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "isVerified" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "withdrawalRequestedAt" TIMESTAMP(3),
  ADD COLUMN "suspendedAt" TIMESTAMP(3),
  ADD COLUMN "suspensionReason" TEXT;

CREATE UNIQUE INDEX "Profile_anonymousDisplayName_key" ON "Profile"("anonymousDisplayName");
CREATE UNIQUE INDEX "Profile_anonymousIdentifier_key" ON "Profile"("anonymousIdentifier");
