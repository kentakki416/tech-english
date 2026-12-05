"use client"

import { usePathname } from "next/navigation"

import { isCompactNavPath } from "./nav-items"

/**
 * AppShell は Server Component で今のパスを知らないので、パスを見る外枠だけを Client にする。中身（children）は Server のまま
 */
export function AppShellFrame({ children, className }: { children: React.ReactNode, className: string }) {
  const pathname = usePathname()
  return (
    <div className={className} data-nav-compact={isCompactNavPath(pathname)}>
      {children}
    </div>
  )
}
