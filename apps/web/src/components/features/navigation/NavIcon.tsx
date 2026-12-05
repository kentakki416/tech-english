import type { NavItemKey } from "./nav-items"

const ICON_PATHS: Record<NavItemKey, string> = {
  design: "M10 5c.7 4.6 2.4 6.3 7 7-4.6.7-6.3 2.4-7 7-.7-4.6-2.4-6.3-7-7 4.6-.7 6.3-2.4 7-7zM18.5 3v5M16 5.5h5",
  home: "M4 10.5 12 4l8 6.5v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM10 20.5V16a2 2 0 0 1 4 0v4.5",
  passages: "M7.5 3.5 3.5 7.5l4 4M12.5 3.5l4 4-4 4M3.5 15.5h17M3.5 20h11",
  progress: "M4 4v14a2 2 0 0 0 2 2h14M7.5 16l3-3.5 2.5 2 2.75-4M16.5 6a2.25 2.25 0 1 0 4.5 0 2.25 2.25 0 1 0-4.5 0",
  vocabulary: "M7.33 6.5 7.72 4.66A2 2 0 0 1 10.09 3.12l9.29 1.97a2 2 0 0 1 1.54 2.37l-.42 2M3 11.5a2 2 0 0 1 2-2h10.5a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM7.75 17.75l2.5-5 2.5 5M8.85 16h2.8",
}

export function NavIcon({ name }: { name: NavItemKey }) {
  return (
    <svg aria-hidden className="size-6 shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
      <path d={ICON_PATHS[name]} />
    </svg>
  )
}
