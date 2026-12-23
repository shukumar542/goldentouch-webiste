-- AlterTable
ALTER TABLE "clients" ADD COLUMN     "custom_fields" JSONB NOT NULL DEFAULT '{}';

-- AlterTable
ALTER TABLE "estimates" ADD COLUMN     "custom_fields" JSONB NOT NULL DEFAULT '{}';
