-- AlterTable
ALTER TABLE "Appointment"
ADD COLUMN "queueOrder" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "feePaid" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "paidAmount" INTEGER;

-- Initialize queueOrder to match existing tokenNumber
UPDATE "Appointment" SET "queueOrder" = "tokenNumber" WHERE "queueOrder" = 0;
