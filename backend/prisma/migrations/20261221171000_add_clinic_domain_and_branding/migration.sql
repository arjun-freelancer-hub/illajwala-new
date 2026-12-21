-- AlterTable
ALTER TABLE "Clinic"
ADD COLUMN "customDomain" TEXT,
ADD COLUMN "customDomainVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "branding" JSONB;

-- CreateIndex
CREATE UNIQUE INDEX "Clinic_customDomain_key" ON "Clinic"("customDomain");
