import type { Subcontractor } from "@/types/subcontractor"

/** Splits a subcontractor contract into per-tier amounts (rounded to cents). */
export function getTierTotals(sub: Subcontractor) {
  const amounts = sub.tiers.map((tier, index) =>
    index === sub.tiers.length - 1
      ? sub.contractTotal -
        sub.tiers
          .slice(0, -1)
          .reduce(
            (sum, item) =>
              sum +
              Math.round(((sub.contractTotal * item.percent) / 100) * 100) /
                100,
            0,
          )
      : Math.round(((sub.contractTotal * tier.percent) / 100) * 100) / 100,
  )
  const paid = amounts.reduce(
    (sum, amount, index) => sum + (sub.tiers[index].paid ? amount : 0),
    0,
  )
  return { amounts, paid, remaining: Math.max(0, sub.contractTotal - paid) }
}
