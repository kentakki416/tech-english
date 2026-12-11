import { buildCollectorUserAgent, type PassageChunk, type UrlImportErrorCode, type WebsiteSource } from "@repo/domain"
import type { ExtractedDocument } from "@repo/passage-extractor"

import type { FetchPageResult, IWebPageClient } from "./web-page"

/**
 * 取得を始めてから打ち切るまで。API Gateway と Lambda の 29 秒に、抽出・DB・コールドスタートの分を残して収める
 * （抽出は HTML の上限の 2MB で手元 2.6 秒かかり、Lambda ではその数倍かかる）
 */
const URL_IMPORT_FETCH_DEADLINE_MS = 15_000

/**
 * robots.txt の Crawl-delay の上限。`web-page/const.ts` の既定の上限（30 秒）だと、1 回待つだけで取得の期限を過ぎる
 */
const URL_IMPORT_MAX_CRAWL_DELAY_SECONDS = 10

/**
 * 同じサイトへのリクエストの間隔（礼儀正しい取得の間隔）
 */
const URL_IMPORT_REQUEST_INTERVAL_MS = 1000

export type FetchedPage = {
  /**
   * 条件を満たさない塊も含む（rejectReasons で見分ける）
   */
  chunks: PassageChunk[]
  contentHash: string
  extractionVersion: string
  /**
   * 入れた URL からクエリとフラグメントを除いたもの（リダイレクトの前）。出典のパスはこの pathname
   */
  normalizedUrl: string
  path: string
  title: string
  wordCount: number
}

/**
 * 取得・抽出で分かる取り込めない理由（ソースの決め方で分かるものを除く）
 */
export type PageFetchErrorCode = Exclude<UrlImportErrorCode, "github_source" | "source_not_found">

export type PageFetchResult =
  | { kind: "ok"; page: FetchedPage }
  /**
   * detail は admin に出す補足（HTTP のステータス・エラーのメッセージ・対象パスに合わなかったソースの表示名）
   */
  | { code: PageFetchErrorCode; detail: string | null; kind: "failed" }

export interface IPageFetcher {
  /**
   * サイトのソースの 1 ページを取得して本文の候補の塊に切り分け、ページの内容（塊・タイトル・語数・ハッシュ・パス）を返す。
   * 取り込めない理由（対象パスの外・robots.txt で禁止・HTTP のエラーなど）は failed で返す。それ以外の想定外のエラーは throw する
   */
  fetchAndExtractPage(input: { now: Date; source: WebsiteSource; url: string }): Promise<PageFetchResult>
}

type WebPageModule = typeof import("./web-page")

type PageFetchFailure = Extract<PageFetchResult, { kind: "failed" }>

/**
 * 取り込めない理由のコードと、admin に出す補足から、取り込めなかった結果を作る
 */
const buildFailure = (code: PageFetchErrorCode, detail: string | null): PageFetchFailure => ({ code, detail, kind: "failed" })

/**
 * 投げられた値のメッセージを返す。Error でなければ文字列にして返す
 */
const convertErrorToMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error))

/**
 * サイトの取得が投げたエラーを、取り込めない理由のコード（取得先の制限・Crawl-delay が長すぎる・期限切れ・サイトに断られた）にする。
 * どれにも当たらなければ null を返す
 */
const findThrownErrorCode = (error: unknown, webPage: WebPageModule): PageFetchErrorCode | null => {
  if (error instanceof webPage.BlockedUrlError) return "blocked_url"
  if (error instanceof webPage.CrawlDelayTooLongError) return "crawl_delay_too_long"
  if (error instanceof webPage.WebDeadlineExceededError) return "deadline_exceeded"
  if (error instanceof webPage.WebSourceThrottledError) return "throttled"
  return null
}

/**
 * サイトの robots.txt を読み込む。読めたら null を返し、読めなければ取り込めなかった結果を返す。
 * 理由は投げられたエラーに当たるコード、どれにも当たらない（5xx・ネットワークエラーなど）なら robots_unavailable にする
 */
const loadRobotsOrFailure = async (
  client: IWebPageClient,
  webPage: WebPageModule,
): Promise<PageFetchFailure | null> => {
  try {
    await client.loadRobots()
    return null
  } catch (error) {
    return buildFailure(findThrownErrorCode(error, webPage) ?? "robots_unavailable", convertErrorToMessage(error))
  }
}

/**
 * ページを取得して、取得の結果を返す。投げられたエラーが取り込めない理由に当たれば取り込めなかった結果にし、当たらなければ throw し直す
 */
const fetchPageOrFailure = async (
  client: IWebPageClient,
  url: string,
  webPage: WebPageModule,
): Promise<FetchPageResult | PageFetchFailure> => {
  try {
    return await client.fetchPage(url)
  } catch (error) {
    const code = findThrownErrorCode(error, webPage)
    if (code === null) throw error
    return buildFailure(code, convertErrorToMessage(error))
  }
}

/**
 * サイトのソースの 1 ページを取得して抽出する（取得先の制限・robots.txt は `./web-page`、本文の抽出は `@repo/passage-extractor` の規則）
 */
export class PageFetcher implements IPageFetcher {
  private _contactUrl: string | undefined

  constructor(contactUrl: string | undefined) {
    this._contactUrl = contactUrl
  }

  public async fetchAndExtractPage(input: { now: Date; source: WebsiteSource; url: string }): Promise<PageFetchResult> {
    /**
     * 本文の抽出（jsdom）とサイトの取得（undici）は使うときに import() で読む。重く、ほかの API のコールドスタートを遅くしないため
     */
    const [extractor, webPage] = await Promise.all([import("@repo/passage-extractor"), import("./web-page/index.js")])
    const { source } = input
    const normalizedUrl = extractor.normalizePageUrl(input.url, source.siteUrl)
    if (normalizedUrl === null) return buildFailure("blocked_url", null)
    if (!extractor.isPassageTargetUrl(normalizedUrl, source)) return buildFailure("out_of_target_path", source.name)

    const client = new webPage.WebPageClient({
      allowedOrigin: source.siteUrl,
      deadlineAt: input.now.getTime() + URL_IMPORT_FETCH_DEADLINE_MS,
      maxCrawlDelaySeconds: URL_IMPORT_MAX_CRAWL_DELAY_SECONDS,
      requestIntervalMs: URL_IMPORT_REQUEST_INTERVAL_MS,
      userAgent: buildCollectorUserAgent(this._contactUrl),
    })
    const robotsFailure = await loadRobotsOrFailure(client, webPage)
    if (robotsFailure !== null) return robotsFailure
    if (!client.isAllowedByRobots(normalizedUrl)) return buildFailure("robots_disallowed", null)

    const fetched = await fetchPageOrFailure(client, normalizedUrl, webPage)
    switch (fetched.kind) {
    case "failed":
      return fetched
    case "http_error":
      return buildFailure("http_error", String(fetched.status))
    case "network_error":
      return buildFailure("network_error", fetched.errorMessage)
    case "skipped":
      return buildFailure(fetched.reason, null)
    case "ok":
      break
    }
    if (!extractor.isPassageTargetUrl(fetched.finalUrl, source)) return buildFailure("redirected_out_of_target", fetched.finalUrl)

    const path = new URL(normalizedUrl).pathname
    let extracted: ExtractedDocument
    try {
      extracted = extractor.extractWebPage(source, { body: fetched.body, finalUrl: fetched.finalUrl, path })
    } catch (error) {
      return buildFailure("extraction_failed", convertErrorToMessage(error))
    }
    return {
      kind: "ok",
      page: {
        chunks: extracted.chunks,
        contentHash: extracted.contentHash,
        extractionVersion: extractor.EXTRACTION_VERSION,
        normalizedUrl,
        path,
        title: extracted.title,
        wordCount: extracted.wordCount,
      },
    }
  }
}
