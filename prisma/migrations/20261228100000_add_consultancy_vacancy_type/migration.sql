-- AlterEnum
-- Added in its own migration so the new value is committed before it could be
-- referenced elsewhere (Postgres forbids using a new enum value in the same
-- transaction it is added).
ALTER TYPE "VacancyType" ADD VALUE 'CONSULTANCY';
