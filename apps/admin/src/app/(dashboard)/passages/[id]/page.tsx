import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { getAdminPassagePathParamSchema } from "@repo/api-schema"

import { PassageReview } from "@/components/features/passage/PassageReview"
import PageBreadcrumb from "@/components/layout/PageBreadCrumb"
import { passageApi } from "@/features/passage/passage.api"

export const metadata: Metadata = {
  title: "問題の確認・修正",
}

type Props = {
  params: Promise<{ id: string }>
}

/**
 * URL のパスの id の問題の詳細を取得して返す。正の整数でない id（`abc`・`0`・`1e3` など）、DB の ID の上限を超える id と、API が 404 を返す id は notFound にする
 */
const loadPassage = async (id: string) => {
  if (!/^\d+$/.test(id)) notFound()
  const parsed = getAdminPassagePathParamSchema.safeParse({ id })
  if (!parsed.success) notFound()

  const detail = await passageApi.getDetail(parsed.data.id)
  if (!detail) notFound()
  return detail
}

/**
 * 問題の確認・修正の画面を表示する。URL の id の問題の詳細を、確認・修正のフォーム（PassageReview）に渡す
 */
export default async function PassageReviewPage({ params }: Props) {
  const { id } = await params
  const detail = await loadPassage(id)

  return (
    <>
      <PageBreadcrumb pageTitle="問題の確認・修正" />
      <PassageReview detail={detail} />
    </>
  )
}
