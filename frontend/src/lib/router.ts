import { useEffect, useState } from "react"

/**
 * Tiny URL router: the page you are on lives in the address bar, so reloading,
 * sharing a link and the browser's Back/Forward buttons all keep you in place.
 * Paths look like /clients, /jobs/GTR-1048?tab=dry-log, /schedule.
 * (Vercel serves index.html for every path; see frontend/vercel.json.)
 */

const NAVIGATE_EVENT = "app:navigate"

/** "Clients & Claims" → "clients-and-claims" */
export const slugify = (label: string) =>
  label
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

const here = () => `${window.location.pathname}${window.location.search}`

/** Goes to a path; `replace` swaps the current history entry (for small changes like tabs). */
export function navigate(path: string, replace = false) {
  if (path === here()) return
  window.history[replace ? "replaceState" : "pushState"](null, "", path)
  window.dispatchEvent(new Event(NAVIGATE_EVENT))
}

/** The current path and query, updated on navigate() and Back/Forward. */
export function useLocation() {
  const [location, setLocation] = useState(here)
  useEffect(() => {
    const update = () => setLocation(here())
    window.addEventListener("popstate", update)
    window.addEventListener(NAVIGATE_EVENT, update)
    return () => {
      window.removeEventListener("popstate", update)
      window.removeEventListener(NAVIGATE_EVENT, update)
    }
  }, [])
  const [path, search = ""] = location.split("?")
  return { path, segments: path.split("/").filter(Boolean), params: new URLSearchParams(search) }
}

/** Which of `labels` the first path segment names (fallback for "/" or anything unknown). */
export const labelFromSlug = (labels: readonly string[], slug: string | undefined, fallback: string) =>
  labels.find((label) => slugify(label) === slug) ?? fallback

/**
 * A page-level tab kept in the first path segment (portals: /schedule, /photos …).
 * The fallback tab is the plain "/" address.
 */
export function usePathTab(labels: readonly string[], fallback: string) {
  const { segments } = useLocation()
  const active = labelFromSlug(labels, segments[0], fallback)
  const setActive = (label: string) => navigate(label === fallback ? "/" : `/${slugify(label)}`)
  return [active, setActive] as const
}

/** A tab or view inside a page, kept in a query parameter (?section=users). */
export function useQueryTab<T extends string>(name: string, labels: readonly T[], fallback: NoInfer<T>) {
  const { path, params } = useLocation()
  const active = labelFromSlug(labels, params.get(name) ?? undefined, fallback) as T
  const setActive = (label: T) => {
    const next = new URLSearchParams(window.location.search)
    if (label === fallback) next.delete(name)
    else next.set(name, slugify(label))
    const query = next.toString()
    navigate(`${path}${query ? `?${query}` : ""}`, true)
  }
  return [active, setActive] as const
}
