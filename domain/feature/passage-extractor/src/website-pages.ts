import type { WebsiteSource } from "@repo/domain"

import { extractDocument, type ExtractedDocument } from "./document"
import { isTargetPath } from "./path-filter"
import { isFetchablePath } from "./url"

/**
 * 取得したページ（リダイレクトの行き先）から本文候補を作ってよいかを判定する。行き先の pathname が取得してよいパスで、ソースの対象パス・除外パスにも合えば true
 */
export const isPassageTargetUrl = (url: string, source: WebsiteSource): boolean => {
  const { pathname } = new URL(url)
  /**
   * 除外パスへリダイレクトされたページの本文を、元のパスの出典で保存しないため、行き先の pathname でも確かめる
   */
  return isFetchablePath(pathname) && isTargetPath(pathname, source)
}

/**
 * サイトから取得したページの HTML から本文を抽出し、本文候補に切り分ける。ソースの本文・除外の CSS セレクタを使い、タイトルが無ければ path にする。
 * 不正な CSS セレクタは throw する
 */
export const extractWebPage = (
  source: WebsiteSource,
  page: { body: string; finalUrl: string; path: string },
): ExtractedDocument =>
  extractDocument({
    content: page.body,
    contentSelector: source.contentSelector,
    excludeSelectors: source.excludeSelectors,
    fallbackTitle: page.path,
    format: "html",
    url: page.finalUrl,
  })
