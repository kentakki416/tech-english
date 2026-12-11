"use client"

import { usePathname } from "next/navigation"

import { isCompactNavPath } from "./nav-items"

/**
 * children を囲む外枠を出し、今のパスが isCompactNavPath のページなら data-nav-compact を true にする
 */
export function AppShellFrame({ children, className }: { children: React.ReactNode, className: string }) {
  const pathname = usePathname()
  return (
    <div className={className} data-nav-compact={isCompactNavPath(pathname)}>
      {children}
    </div>
  )
}
