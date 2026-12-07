import { BRAND_LOGO_URL } from "@/constants/brand"

/** The client's logo as a rounded badge; size it with the className. */
export function BrandLogo({ className = "" }: { className?: string }) {
  return (
    <img
      src={BRAND_LOGO_URL}
      alt="Golden Touch Restoration Specialist"
      className={`brand-logo ${className}`.trim()}
    />
  )
}
