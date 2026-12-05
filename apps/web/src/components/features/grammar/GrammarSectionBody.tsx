import { notFound } from "next/navigation"

import { grammarContentApi } from "@/features/grammar/grammar-content.api"
import { ApiClientError } from "@/libs/api-client"

import { GrammarBlocks } from "./GrammarBlocks"

/**
 * 目次の取得と本文の取得の間に教材が変わり、節が消えたときは 404 の画面にする
 */
const loadSectionOrNotFound = async (sectionKey: string) => {
  try {
    return await grammarContentApi.getSection(sectionKey)
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) notFound()
    throw error
  }
}

export async function GrammarSectionBody({ sectionKey }: { sectionKey: string }) {
  const section = await loadSectionOrNotFound(sectionKey)
  return <GrammarBlocks blocks={section.blocks} />
}
