"use client"

import Link from "next/link"

import { useRememberedPassageListPath } from "./use-remembered-passage-list-path"

/**
 * 最後に開いた読解の一覧（同じ絞り込みと並べ替え）へのリンクを表示する
 */
export function PassageListLink({ children, className }: { children: React.ReactNode, className: string }) {
  const passageListPath = useRememberedPassageListPath()
  return <Link className={className} href={passageListPath}>{children}</Link>
}
