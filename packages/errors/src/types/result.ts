/**
 * 業務エラーの詳細の 1 項目（どの入力・どの条件が原因か）
 */
export type ApiErrorDetail = {
  /**
   * 原因の種類を識別するコード（例: "evidence_not_found"）
   */
  code: string
  message: string
  /**
   * 原因に付く値（例: 上限の数と、次に使えるようになる時刻）
   */
  meta?: Record<string, number | string>
  /**
   * 原因の場所（例: ["questions", 1, "evidence"]）。全体に関わるものは空配列
   */
  path: (number | string)[]
}

/**
 * `Result` の `ok: false` で返す業務エラー
 */
export type ApiError = {
  details?: ApiErrorDetail[]
  /**
   * HTTP ステータスコード（4xx 系と、機能を使えない環境の 503）
   */
  statusCode: number
  type: ApiErrorType
  message: string
}

export type ApiErrorType =
  | "BAD_REQUEST"
  | "CONFLICT"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "PAYLOAD_TOO_LARGE"
  | "SERVICE_UNAVAILABLE"
  | "UNAUTHORIZED"
  | "UNSUPPORTED_MEDIA_TYPE"

/**
 * `ok: false` で返すのは業務エラーだけ。DB 障害などの予期しないエラーは例外として throw する
 */
export type Result<T> =
  | { ok: true; value: T }
  | { error: ApiError; ok: false }
