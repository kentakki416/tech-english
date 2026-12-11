import { notFound } from "next/navigation"

import { grammarContentApi } from "@/features/grammar/grammar-content.api"
import { ApiClientError } from "@/libs/api-client"

import { GrammarBlocks } from "./GrammarBlocks"

/**
 * 文法の節の本文を api から取る。節が無い（api が 404）ときは 404 の画面にし、ほかの失敗はそのまま投げる
 */
const loadSectionOrNotFound = async (sectionKey: string) => {
  try {
    return await grammarContentApi.getSection(sectionKey)
  } catch (error) {
    /**
     * 目次の取得と本文の取得の間に教材が変わると、節が消えていることがある
     */
    if (error instanceof ApiClientError && error.status === 404) notFound()
    throw error
  }
}

/**
 * 文法の節の本文を api から取り、教材のブロックで描く
 */
export async function GrammarSectionBody({ sectionKey }: { sectionKey: string }) {
  const section = await loadSectionOrNotFound(sectionKey)
  return <GrammarBlocks blocks={section.blocks} />
}
