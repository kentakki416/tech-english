import PageBreadcrumb from "@/components/layout/PageBreadCrumb"
import { MOCK_SOURCES } from "@/libs/mock-data"

import { MockStatePanel } from "../../_components/MockStatePanel"

import { SourceForm } from "./SourceForm"

const STATES = [
  { href: "/mock/sources/new", key: "new-github", label: "新規（GitHub）" },
  { href: "/mock/sources/new?state=website", key: "new-website", label: "新規（サイト）" },
  { href: "/mock/sources/1", key: "edit-github", label: "編集（GitHub）" },
  { href: "/mock/sources/7", key: "edit-website", label: "編集（サイト）" },
]

/**
 * ソースの登録・編集のフォームのモックを表示する。URL の id のソースがあれば編集、無ければ登録（`?state=website` ならサイト）にし、
 * 右下のパネルで切り替える
 */
export default async function MockSourceFormPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ state?: string }>
}) {
  const { id } = await params
  const { state } = await searchParams
  const source = MOCK_SOURCES.find(item => String(item.id) === id) ?? null
  const mockState = source
    ? source.fetchType === "website" ? "edit-website" : "edit-github"
    : state === "website" ? "new-website" : "new-github"

  return (
    <>
      <PageBreadcrumb pageTitle={source ? `ソースの編集：${source.name}` : "ソースの登録"} />
      <SourceForm key={mockState} initialFetchType={state === "website" ? "website" : "github_repository"} source={source} />
      <MockStatePanel current={mockState} states={STATES} />
    </>
  )
}
