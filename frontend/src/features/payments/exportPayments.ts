import { downloadExcelSheets, isoToDate } from "@/lib/excel"
import type { JobPayments } from "@/types/payments"

const MONEY = "$#,##0.00"

/** The job's payment tracker as an Excel file: services, Rebuild installments and every cheque. */
export function exportPayments(data: JobPayments) {
  const rebuild = data.services.find((row) => row.serviceType === "Rebuild")!
  const rebuildPayments = data.payments.filter((payment) => payment.serviceType === "Rebuild")
  const columns = Math.max(5, ...rebuildPayments.map((payment) => payment.installment ?? 0))
  const byInstallment = (number: number) =>
    rebuildPayments.filter((payment) => payment.installment === number).reduce((sum, payment) => sum + payment.amount, 0) || null

  return downloadExcelSheets(`${data.jobNumber}-payment-tracker.xlsx`, [
    {
      name: "Payment tracker",
      columns: [
        { header: "Service Provided", width: 20 },
        { header: "Amount to Be Paid", width: 18, format: MONEY },
        { header: "Payment Received", width: 18, format: MONEY },
        { header: "Remaining Balance", width: 18, format: MONEY },
        { header: "Notes", width: 50 },
      ],
      rows: data.services
        .filter((row) => row.serviceType !== "Rebuild")
        .map((row) => [row.serviceType, row.amountDue, row.received, row.remaining, row.notes]),
    },
    {
      name: "Rebuild",
      columns: [
        { header: "Service Provided", width: 18 },
        { header: "Amount to Be Paid", width: 18, format: MONEY },
        ...Array.from({ length: columns }, (_, index) => ({ header: `Payment ${index + 1}`, width: 14, format: MONEY })),
        { header: "Total Received", width: 16, format: MONEY },
        { header: "Remaining Balance", width: 18, format: MONEY },
        { header: "Notes", width: 50 },
      ],
      rows: [
        [
          "Rebuild",
          rebuild.amountDue,
          ...Array.from({ length: columns }, (_, index) => byInstallment(index + 1)),
          rebuild.received,
          rebuild.remaining,
          rebuild.notes,
        ],
      ],
    },
    {
      name: "Cheques",
      columns: [
        { header: "Recorded", width: 12, format: "yyyy-mm-dd" },
        { header: "Service", width: 16 },
        { header: "Rebuild payment", width: 15 },
        { header: "Amount", width: 14, format: MONEY },
        { header: "Cheque number", width: 15 },
        { header: "Cheque date", width: 12, format: "yyyy-mm-dd" },
        { header: "Paid by", width: 26 },
        { header: "Notes", width: 40 },
        { header: "File", width: 28 },
      ],
      rows: data.payments.map((payment) => [
        isoToDate(payment.createdAt.slice(0, 10)),
        payment.serviceType,
        payment.installment ? `Payment ${payment.installment}` : "",
        payment.amount,
        payment.chequeNumber,
        payment.chequeDate ? isoToDate(payment.chequeDate) : null,
        payment.payer,
        payment.notes,
        payment.fileName ?? "",
      ]),
    },
  ])
}
