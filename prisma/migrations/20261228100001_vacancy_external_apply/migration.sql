-- AlterTable
ALTER TABLE "Vacancy" ADD COLUMN     "externalApply" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "applyEmail" TEXT,
ADD COLUMN     "applyInstructions" TEXT;
