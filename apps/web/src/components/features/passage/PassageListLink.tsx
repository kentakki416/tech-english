"use client"

import Link from "next/link"

import { usePassageListPath } from "./use-passage-list-path"

/**
 * 最後に開いた問題一覧（同じ絞り込みと並べ替え）へのリンクを表示する
 */
export function PassageListLink({ children, className }: { children: React.ReactNode, className: string }) {
  const passageListPath = usePassageListPath()
  return <Link className={className} href={passageListPath}>{children}</Link>
}
