import { NAV_ICON_PATHS } from "./nav-icon-paths"
import type { NavItemKey } from "./nav-items"

export function NavIcon({ name }: { name: NavItemKey }) {
  return (
    <svg aria-hidden className="size-6 shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
      <path d={NAV_ICON_PATHS[name]} />
    </svg>
  )
}
