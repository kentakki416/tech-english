import { setTimeout as delay } from "node:timers/promises"

import robotsParser from "robots-parser"
import { Agent, type Dispatcher, fetch as undiciFetch, type Response } from "undici"

import { CRAWLER_NAME } from "@repo/domain"
import { logger } from "@repo/logger"

import { MAX_CRAWL_DELAY_SECONDS, MAX_HTML_BYTES, MAX_REDIRECTS, WEB_REQUEST_TIMEOUT_MS } from "./const"
import { BlockedUrlError, CrawlDelayTooLongError, WebDeadlineExceededError, WebSourceThrottledError } from "./errors"
import { createSafeLookup, isBlockedIpLiteral } from "./safe-lookup"

export type FetchPageSkipReason = "not_html" | "redirect_not_allowed" | "robots_disallowed" | "too_large" | "too_many_redirects"

export type FetchPageResult =
  | { body: string; finalUrl: string; kind: "ok"; status: number }
  /**
   * 429 / 503 以外の 4xx・5xx と、リダイレクトでない 3xx（304 など）・Location の無いリダイレクト
   */
  | { kind: "http_error"; status: number }
  /**
   * タイムアウト・接続エラー
   */
  | { errorMessage: string; kind: "network_error" }
  | { kind: "skipped"; reason: FetchPageSkipReason; status: number | null }

export interface IWebPageClient {
  /**
   * ページを取得し、HTML の本文とリダイレクトをたどった後の URL を返す。HTML でない・大きすぎる・robots.txt で禁止・
   * たどれないリダイレクトは skipped、HTTP のエラーは http_error、タイムアウト・接続エラーは network_error で返す。
   * 429 / 503 は WebSourceThrottledError、取得先の制限に掛かった URL は BlockedUrlError、期限（deadlineAt）を過ぎたら WebDeadlineExceededError を throw する
   */
  fetchPage(url: string): Promise<FetchPageResult>
  /**
   * URL が、読み込んだ robots.txt でこのクローラーに許可されているかを判定する。loadRobots の前は false
   */
  isAllowedByRobots(url: string): boolean
  /**
   * サイトの robots.txt を読み、許可の判定とリクエストの間隔（Crawl-delay）に使うために持つ。4xx（robots.txt が無い）なら全部許可にする。
   * 読めない（5xx・ネットワークエラー）なら throw する（読めないまま取得しない）。
   * Crawl-delay が maxCrawlDelaySeconds（既定は MAX_CRAWL_DELAY_SECONDS）を超えていれば CrawlDelayTooLongError、
   * 期限（deadlineAt）を過ぎたら WebDeadlineExceededError を throw する
   */
  loadRobots(): Promise<void>
}

export type WebPageClientOptions = {
  /**
   * ソースのサイトの URL。このオリジンの外には取りに行かない
   */
  allowedOrigin: string
  /**
   * 取得の期限（epoch ミリ秒）。期限を過ぎるリクエストは送らずに WebDeadlineExceededError を throw する。省略時は期限なし
   */
  deadlineAt?: number
  /**
   * テストで差し替える。既定は undici の fetch（undici の Agent を dispatcher に渡すため、グローバルの fetch は使わない）
   */
  fetch?: typeof undiciFetch
  /**
   * robots.txt の Crawl-delay（秒）の上限。省略時は MAX_CRAWL_DELAY_SECONDS
   */
  maxCrawlDelaySeconds?: number
  /**
   * テストで差し替える。既定は Date.now
   */
  now?: () => number
  /**
   * 同じオリジンへのリクエストの間隔（ミリ秒）。robots.txt の Crawl-delay の方が長ければそちらに従う（上限は maxCrawlDelaySeconds）
   */
  requestIntervalMs: number
  /**
   * テストで差し替える。既定は timers/promises の setTimeout
   */
  sleep?: (ms: number) => Promise<void>
  userAgent: string
}

type Robots = ReturnType<typeof robotsParser>

type RequestResult =
  | { finalUrl: string; kind: "response"; response: Response }
  | { errorMessage: string; kind: "network_error" }
  | { kind: "skipped"; reason: "redirect_not_allowed" | "robots_disallowed" | "too_many_redirects"; status: number | null }

type ReadBodyResult =
  | { bytes: Uint8Array; kind: "ok" }
  | { errorMessage: string; kind: "network_error" }
  | { kind: "too_large" }

const HTML_ACCEPT = "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1"

const ROBOTS_ACCEPT = "text/plain,*/*;q=0.1"

/**
 * robots.txt のサイズの上限（Google と同じ 500 KiB）
 */
const MAX_ROBOTS_TXT_BYTES = 500 * 1024

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308])

const THROTTLED_STATUSES = new Set([429, 503])

/**
 * ms ミリ秒待つ
 */
const sleepWithTimer = async (ms: number): Promise<void> => {
  await delay(ms)
}

/**
 * Error の cause を返す
 */
const readCause = (error: Error): unknown =>
  /**
   * tsconfig の lib が ES2020 で cause が型に無いため、型を足して取り出す
   */
  (error as Error & { cause?: unknown }).cause

/**
 * 取得の結果に残すエラーのメッセージを作る。cause が Error なら、そのメッセージを `: ` でつなぐ。Error でなければ文字列にする
 */
const formatErrorMessage = (error: unknown): string => {
  if (!(error instanceof Error)) return String(error)
  const cause = readCause(error)
  return cause instanceof Error ? `${error.message}: ${cause.message}` : error.message
}

/**
 * エラーとその cause を 5 段までたどって BlockedUrlError を探して返す。無ければ null を返す
 */
const findBlockedUrlError = (error: unknown): BlockedUrlError | null => {
  let current: unknown = error
  /**
   * undici は lookup のエラーを `TypeError: fetch failed` の cause に包むので、cause をたどる
   */
  for (let depth = 0; depth < 5 && current instanceof Error; depth += 1) {
    if (current instanceof BlockedUrlError) return current
    current = readCause(current)
  }
  return null
}

/**
 * 読まないレスポンスの本文を捨てる（接続を解放するため）
 */
const discardBody = async (response: Response): Promise<void> => {
  await response.body?.cancel().catch(() => undefined)
}

/**
 * レスポンスの本文を maxBytes まで読んでバイト列を返す。超えたら読むのをやめて too_large、途中で切れたら（タイムアウトなど）network_error を返す
 */
const readBodyWithLimit = async (response: Response, maxBytes: number): Promise<ReadBodyResult> => {
  if (!response.body) return { bytes: new Uint8Array(0), kind: "ok" }
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let totalBytes = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      totalBytes += value.byteLength
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => undefined)
        return { kind: "too_large" }
      }
      chunks.push(value)
    }
  } catch (error) {
    return { errorMessage: formatErrorMessage(error), kind: "network_error" }
  }
  return { bytes: Buffer.concat(chunks), kind: "ok" }
}

/**
 * Content-Type からメディアタイプ（`text/html; charset=utf-8` → `text/html`）を小文字で取り出す。Content-Type が無ければ空文字を返す
 */
const parseMediaType = (contentType: string | null): string => (contentType ?? "").split(";")[0].trim().toLowerCase()

/**
 * 本文のバイト列を、Content-Type の charset（無ければ UTF-8）で文字列に復号する。対応していない charset は UTF-8 にする
 */
const decodeBody = (bytes: Uint8Array, contentType: string | null): string => {
  const charset = /charset\s*=\s*"?([^";\s]+)"?/i.exec(contentType ?? "")?.[1] ?? "utf-8"
  try {
    return new TextDecoder(charset).decode(bytes)
  } catch {
    return new TextDecoder("utf-8").decode(bytes)
  }
}

/**
 * レスポンスの Content-Length が maxBytes を超えるかを判定する。無い・数値でなければ false（読みながら確かめる）
 */
const isDeclaredTooLarge = (response: Response, maxBytes: number): boolean => {
  const contentLength = Number(response.headers.get("content-length") ?? "")
  return Number.isFinite(contentLength) && contentLength > maxBytes
}

/**
 * 1 つのサイト（オリジン）を取得するクライアント。1 ソースにつき 1 つ作り、オリジン・robots.txt・リクエストの間隔をソース単位で持つ。
 *
 * 取得先の制限（SSRF 対策）は 3 層で行う：
 * 1. URL：リクエストの前（リダイレクト先も）に https かつ同じオリジンかを確かめる。IP アドレスのホストはここで範囲も確かめる
 * 2. 接続先の IP：undici の Agent の connect.lookup に createSafeLookup を渡し、接続のときに名前解決した全アドレスを検査する
 * 3. リダイレクト：redirect: "manual" で自分でたどり、最大 MAX_REDIRECTS 回、毎回 1 と robots.txt を検査する
 *
 * すべてのリクエストは直列で、前回の開始から max(requestIntervalMs, Crawl-delay) 空ける。Crawl-delay が maxCrawlDelaySeconds を
 * 超えるサイトは loadRobots で CrawlDelayTooLongError を throw する（従うと処理が長時間止まるため）。
 * deadlineAt を渡したときは、期限を過ぎるリクエストを送らず、各リクエストのタイムアウトも期限までに縮める。env は読まずコンストラクタで受ける
 */
export class WebPageClient implements IWebPageClient {
  private _crawlDelayMs = 0
  private _deadlineAt: number | null
  private _dispatcher: Dispatcher
  private _fetch: typeof undiciFetch
  private _lastRequestStartedAt: number | null = null
  private _maxCrawlDelaySeconds: number
  private _now: () => number
  private _origin: string
  private _requestIntervalMs: number
  private _robots: Robots | null = null
  private _sleep: (ms: number) => Promise<void>
  private _userAgent: string

  constructor(options: WebPageClientOptions) {
    this._origin = new URL(options.allowedOrigin).origin
    this._deadlineAt = options.deadlineAt ?? null
    /**
     * 事前に名前解決してから fetch すると、その間に DNS の応答が変わる DNS rebinding を防げないので、接続のときに名前解決したアドレスを検査する
     */
    this._dispatcher = new Agent({ connect: { lookup: createSafeLookup() } })
    this._fetch = options.fetch ?? undiciFetch
    this._maxCrawlDelaySeconds = options.maxCrawlDelaySeconds ?? MAX_CRAWL_DELAY_SECONDS
    this._now = options.now ?? Date.now
    this._requestIntervalMs = options.requestIntervalMs
    this._sleep = options.sleep ?? sleepWithTimer
    this._userAgent = options.userAgent
  }

  public async fetchPage(url: string): Promise<FetchPageResult> {
    const requestResult = await this._requestFollowingRedirects(url, { accept: HTML_ACCEPT, checkRobots: true })
    if (requestResult.kind !== "response") return requestResult
    const { finalUrl, response } = requestResult
    await this._throwIfThrottled(response, finalUrl)
    if (!response.ok) {
      await discardBody(response)
      return { kind: "http_error", status: response.status }
    }
    const contentType = response.headers.get("content-type")
    if (parseMediaType(contentType) !== "text/html") {
      await discardBody(response)
      return { kind: "skipped", reason: "not_html", status: response.status }
    }
    if (isDeclaredTooLarge(response, MAX_HTML_BYTES)) {
      await discardBody(response)
      return { kind: "skipped", reason: "too_large", status: response.status }
    }
    const bodyReadResult = await readBodyWithLimit(response, MAX_HTML_BYTES)
    if (bodyReadResult.kind === "too_large") return { kind: "skipped", reason: "too_large", status: response.status }
    if (bodyReadResult.kind === "network_error") {
      this._throwIfDeadlinePassed(url)
      return bodyReadResult
    }
    return {
      body: decodeBody(bodyReadResult.bytes, contentType),
      finalUrl,
      kind: "ok",
      status: response.status,
    }
  }

  public isAllowedByRobots(url: string): boolean {
    return this._robots?.isAllowed(url, CRAWLER_NAME) === true
  }

  public async loadRobots(): Promise<void> {
    const robotsUrl = `${this._origin}/robots.txt`
    const requestResult = await this._requestFollowingRedirects(robotsUrl, { accept: ROBOTS_ACCEPT, checkRobots: false })
    if (requestResult.kind === "network_error") throw new Error(`Failed to fetch robots.txt: ${requestResult.errorMessage} (${robotsUrl})`)
    if (requestResult.kind === "skipped") throw new Error(`Failed to fetch robots.txt: ${requestResult.reason} (${robotsUrl})`)

    const { response } = requestResult
    await this._throwIfThrottled(response, robotsUrl)
    /**
     * 4xx（robots.txt が無い）は全許可。5xx などそれ以外の失敗は、読めないまま取得しないよう throw する
     */
    if (response.status >= 400 && response.status < 500) {
      await discardBody(response)
      this._setRobots(robotsUrl, "")
      return
    }
    if (!response.ok) {
      await discardBody(response)
      throw new Error(`Failed to fetch robots.txt: ${response.status} (${robotsUrl})`)
    }
    const bodyReadResult = await readBodyWithLimit(response, MAX_ROBOTS_TXT_BYTES)
    if (bodyReadResult.kind === "network_error") throw new Error(`Failed to fetch robots.txt: ${bodyReadResult.errorMessage} (${robotsUrl})`)
    if (bodyReadResult.kind === "too_large") throw new Error(`robots.txt is too large (${robotsUrl})`)
    this._setRobots(robotsUrl, new TextDecoder("utf-8").decode(bodyReadResult.bytes))
  }

  /**
   * URL が取得してよいもの（https で、ソースのサイトと同じオリジンで、接続しない範囲の IP アドレスのホストでない）かを確かめる。
   * そうでなければ BlockedUrlError を throw する
   */
  private _assertAllowedUrl(url: string): void {
    let parsedUrl: URL
    try {
      parsedUrl = new URL(url)
    } catch {
      throw new BlockedUrlError(url)
    }
    /**
     * IP アドレスのホストには net.connect が lookup を呼ばない（createSafeLookup を通らない）ので、ここで範囲を確かめる
     */
    if (parsedUrl.protocol !== "https:" || parsedUrl.origin !== this._origin || isBlockedIpLiteral(parsedUrl.hostname)) {
      throw new BlockedUrlError(url)
    }
  }

  /**
   * リクエストのヘッダー（Accept と User-Agent）を作る
   */
  private _buildHeaders(accept: string): Record<string, string> {
    return { Accept: accept, "User-Agent": this._userAgent }
  }

  /**
   * URL を検査してリクエストを送り、リダイレクトを同じオリジンの中で最大 MAX_REDIRECTS 回たどって、最後のレスポンスとその URL を返す。
   * checkRobots なら送る前に毎回 robots.txt の許可を確かめ、禁止なら robots_disallowed で止める。最初の URL が制限に掛かれば BlockedUrlError を throw し、リダイレクト先が掛かれば redirect_not_allowed で止める
   */
  private async _requestFollowingRedirects(
    url: string,
    options: { accept: string; checkRobots: boolean },
  ): Promise<RequestResult> {
    this._assertAllowedUrl(url)
    let currentUrl = url
    for (let redirectCount = 0; ; redirectCount += 1) {
      if (options.checkRobots && !this.isAllowedByRobots(currentUrl)) {
        return { kind: "skipped", reason: "robots_disallowed", status: null }
      }
      const sendResult = await this._send(currentUrl, this._buildHeaders(options.accept))
      if (sendResult.kind === "network_error") return sendResult
      const location = REDIRECT_STATUSES.has(sendResult.value.status) ? sendResult.value.headers.get("location") : null
      if (location === null) return { finalUrl: currentUrl, kind: "response", response: sendResult.value }

      await discardBody(sendResult.value)
      if (redirectCount >= MAX_REDIRECTS) {
        return { kind: "skipped", reason: "too_many_redirects", status: sendResult.value.status }
      }
      const nextUrl = this._resolveRedirectUrl(location, currentUrl)
      if (nextUrl === null) return { kind: "skipped", reason: "redirect_not_allowed", status: sendResult.value.status }
      currentUrl = nextUrl
    }
  }

  /**
   * リダイレクトの Location を、今の URL を基準に絶対 URL にして返す。https で、ソースのサイトと同じオリジンで、
   * 接続しない範囲の IP アドレスのホストでないときだけ返し、それ以外と URL として読めないときは null を返す
   */
  private _resolveRedirectUrl(location: string, base: string): string | null {
    try {
      const redirectUrl = new URL(location, base)
      return redirectUrl.protocol === "https:" && redirectUrl.origin === this._origin && !isBlockedIpLiteral(redirectUrl.hostname)
        ? redirectUrl.toString()
        : null
    } catch {
      return null
    }
  }

  /**
   * 間隔を空けてから 1 リクエストを送り、レスポンスを返す（リダイレクトはたどらない）。
   * タイムアウト・接続エラーは network_error にし、取得先の制限（lookup の BlockedUrlError）は throw する
   */
  private async _send(
    url: string,
    headers: Record<string, string>,
  ): Promise<{ kind: "response"; value: Response } | { errorMessage: string; kind: "network_error" }> {
    await this._waitForTurn(url)
    logger.debug("web request", { url })
    try {
      const response = await this._fetch(url, {
        dispatcher: this._dispatcher,
        headers,
        redirect: "manual",
        signal: AbortSignal.timeout(this._calculateTimeoutMs()),
      })
      return { kind: "response", value: response }
    } catch (error) {
      const blockedUrlError = findBlockedUrlError(error)
      if (blockedUrlError) throw blockedUrlError
      this._throwIfDeadlinePassed(url)
      return { errorMessage: formatErrorMessage(error), kind: "network_error" }
    }
  }

  /**
   * 1 リクエストのタイムアウト。期限があれば期限までの残りに縮める
   */
  private _calculateTimeoutMs(): number {
    return this._deadlineAt === null
      ? WEB_REQUEST_TIMEOUT_MS
      : Math.max(1, Math.min(WEB_REQUEST_TIMEOUT_MS, this._deadlineAt - this._now()))
  }

  /**
   * 期限を過ぎていれば WebDeadlineExceededError を throw する（期限までに縮めたタイムアウトで止まったリクエストを、ネットワークエラーと分けるため）
   */
  private _throwIfDeadlinePassed(url: string): void {
    if (this._deadlineAt !== null && this._now() >= this._deadlineAt) {
      throw new WebDeadlineExceededError({ deadlineAt: this._deadlineAt, url })
    }
  }

  /**
   * robots.txt の内容を読み、許可の判定とリクエストの間隔（Crawl-delay）に使うために持つ。Crawl-delay が maxCrawlDelaySeconds を超えていれば CrawlDelayTooLongError を throw する
   */
  private _setRobots(robotsUrl: string, content: string): void {
    const robots = robotsParser(robotsUrl, content)
    const crawlDelay = robots.getCrawlDelay(CRAWLER_NAME)
    if (crawlDelay !== undefined && crawlDelay > this._maxCrawlDelaySeconds) {
      throw new CrawlDelayTooLongError({ crawlDelaySeconds: crawlDelay, maxCrawlDelaySeconds: this._maxCrawlDelaySeconds, url: robotsUrl })
    }
    this._robots = robots
    this._crawlDelayMs = crawlDelay !== undefined && Number.isFinite(crawlDelay) && crawlDelay > 0 ? crawlDelay * 1000 : 0
  }

  /**
   * レスポンスが 429 / 503 なら、本文を捨てて WebSourceThrottledError を throw する
   */
  private async _throwIfThrottled(response: Response, url: string): Promise<void> {
    if (!THROTTLED_STATUSES.has(response.status)) return
    await discardBody(response)
    throw new WebSourceThrottledError({ retryAfter: response.headers.get("retry-after"), status: response.status, url })
  }

  /**
   * 前回のリクエストの開始から max(requestIntervalMs, Crawl-delay) 経つまで待つ。
   * 待った後に送る時刻が期限を過ぎるなら、待たずに WebDeadlineExceededError を throw する
   */
  private async _waitForTurn(url: string): Promise<void> {
    const waitMs = this._lastRequestStartedAt === null
      ? 0
      : this._lastRequestStartedAt + Math.max(this._requestIntervalMs, this._crawlDelayMs) - this._now()
    if (this._deadlineAt !== null && this._now() + Math.max(waitMs, 0) >= this._deadlineAt) {
      throw new WebDeadlineExceededError({ deadlineAt: this._deadlineAt, url })
    }
    if (waitMs > 0) await this._sleep(waitMs)
    this._lastRequestStartedAt = this._now()
  }
}
