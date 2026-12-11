import PageBreadcrumb from "@/components/layout/PageBreadCrumb"

import { MockStatePanel } from "../_components/MockStatePanel"

import { PassageTable } from "./PassageTable"

const STATES = [
  { href: "/mock/passages", key: "draft", label: "下書き（初期表示）" },
  { href: "/mock/passages?state=published", key: "published", label: "公開" },
  { href: "/mock/passages?state=empty", key: "empty", label: "絞り込み結果が 0 件" },
]

/**
 * 問題一覧のモックを表示する。右下のパネルで、下書き・公開・絞り込み結果が 0 件の状態を切り替える
 */
export default async function MockPassagesPage({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const { state } = await searchParams
  const mockState = state === "published" || state === "empty" ? state : "draft"

  return (
    <>
      <PageBreadcrumb pageTitle="問題" />
      <PassageTable
        key={mockState}
        initialStatus={mockState === "published" ? "published" : "draft"}
        isEmpty={mockState === "empty"}
      />
      <MockStatePanel current={mockState} states={STATES} />
    </>
  )
}
