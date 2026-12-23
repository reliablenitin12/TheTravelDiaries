-- AlterTable
ALTER TABLE "Trip" ADD COLUMN     "cancellationPolicy" TEXT,
ADD COLUMN     "highlights" JSONB,
ADD COLUMN     "thingsToCarry" TEXT;
