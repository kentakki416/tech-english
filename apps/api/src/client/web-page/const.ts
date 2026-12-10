/**
 * robots.txt の Crawl-delay（秒）の既定の上限（この値ちょうどは従う）。これを超える値を返すサイトは、loadRobots が CrawlDelayTooLongError を throw する。
 * 極端に大きい値（3600 など）にそのまま従うと、取得が何時間も止まるため
 */
export const MAX_CRAWL_DELAY_SECONDS = 30

export const WEB_REQUEST_TIMEOUT_MS = 10_000

/**
 * 受け取るページ（text/html）のサイズの上限（バイト）。超えたら読むのをやめて取得しない
 */
export const MAX_HTML_BYTES = 2 * 1024 * 1024

/**
 * たどるリダイレクトの回数の上限（同じオリジンの中だけ）
 */
export const MAX_REDIRECTS = 3
