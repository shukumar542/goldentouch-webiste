-- AlterTable
ALTER TABLE "estimates" ADD COLUMN     "service_type" TEXT;

-- CreateTable
CREATE TABLE "job_payments" (
    "id" UUID NOT NULL,
    "job_id" UUID NOT NULL,
    "service_type" TEXT NOT NULL,
    "installment" INTEGER,
    "amount" DECIMAL(12,2) NOT NULL,
    "cheque_number" TEXT NOT NULL DEFAULT '',
    "cheque_date" DATE,
    "payer" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "file_name" TEXT,
    "storage_key" TEXT,
    "file_type" TEXT,
    "file_hash" TEXT,
    "created_by" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_payment_services" (
    "id" UUID NOT NULL,
    "job_id" UUID NOT NULL,
    "service_type" TEXT NOT NULL,
    "amount_due" DECIMAL(12,2),
    "notes" TEXT NOT NULL DEFAULT '',
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_payment_services_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "job_payments_job_id_idx" ON "job_payments"("job_id");

-- CreateIndex
CREATE INDEX "job_payments_file_hash_idx" ON "job_payments"("file_hash");

-- CreateIndex
CREATE INDEX "job_payments_cheque_number_idx" ON "job_payments"("cheque_number");

-- CreateIndex
CREATE UNIQUE INDEX "job_payment_services_job_id_service_type_key" ON "job_payment_services"("job_id", "service_type");

-- AddForeignKey
ALTER TABLE "job_payments" ADD CONSTRAINT "job_payments_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_payment_services" ADD CONSTRAINT "job_payment_services_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
