/**
 * 業務エラーの詳細の 1 項目（どの入力・どの条件が原因か）
 */
export type ApiErrorDetail = {
  /**
   * 原因の種類を識別するコード（例: "evidence_not_found"）
   */
  code: string
  /**
   * 利用者向けの説明
   */
  message: string
  /**
   * 原因に付く値（例: 上限の数と、次に使えるようになる時刻）。無ければ省略する
   */
  meta?: Record<string, number | string>
  /**
   * 原因の場所（例: ["questions", 1, "evidence"]）。全体に関わるものは空配列
   */
  path: (number | string)[]
}

/**
 * サービス層が呼び出し元に返す「業務エラー」の型
 * 例外 (throw) ではなく、戻り値として返すことで呼び出し側が型安全に扱える
 */
export type ApiError = {
  /**
   * 原因の詳細。無ければ省略する
   */
  details?: ApiErrorDetail[]
  /**
   * HTTP ステータスコード（4xx 系と、機能を使えない環境の 503）
   */
  statusCode: number
  type: ApiErrorType
  /**
   * ユーザー向けのエラーメッセージ
   */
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

/**
 * 成功の Result（value を持つ）を作る
 */
export const ok = <T>(value: T): Result<T> => ({ ok: true, value })

/**
 * 業務エラーの Result（error を持つ）を作る
 */
export const err = <T = never>(error: ApiError): Result<T> => ({ error, ok: false })

/**
 * 入力が不正な業務エラー（400 BAD_REQUEST）を作る。details を渡すとレスポンスにも含める（渡さなければキー自体を持たない）
 */
export const badRequestError = (message: string, details?: ApiErrorDetail[]): ApiError => ({
  ...(details === undefined ? {} : { details }),
  message,
  statusCode: 400,
  type: "BAD_REQUEST",
})

/**
 * 対象が見つからない業務エラー（404 NOT_FOUND）を作る
 */
export const notFoundError = (message: string): ApiError => ({
  message,
  statusCode: 404,
  type: "NOT_FOUND",
})

/**
 * 今の状態と食い違う業務エラー（409 CONFLICT）を作る。details を渡すとレスポンスにも含める（渡さなければキー自体を持たない）
 */
export const conflictError = (message: string, details?: ApiErrorDetail[]): ApiError => ({
  ...(details === undefined ? {} : { details }),
  message,
  statusCode: 409,
  type: "CONFLICT",
})

/**
 * リクエストの body が上限より大きいエラー（413 PAYLOAD_TOO_LARGE）を作る
 */
export const payloadTooLargeError = (message: string): ApiError => ({
  message,
  statusCode: 413,
  type: "PAYLOAD_TOO_LARGE",
})

/**
 * その環境では機能を使えない業務エラー（503 SERVICE_UNAVAILABLE）を作る（外部サービスの鍵を設定していない環境など）
 */
export const serviceUnavailableError = (message: string): ApiError => ({
  message,
  statusCode: 503,
  type: "SERVICE_UNAVAILABLE",
})

/**
 * リクエストの body の形式（charset・Content-Encoding など）に対応しないエラー（415 UNSUPPORTED_MEDIA_TYPE）を作る
 */
export const unsupportedMediaTypeError = (message: string): ApiError => ({
  message,
  statusCode: 415,
  type: "UNSUPPORTED_MEDIA_TYPE",
})

/**
 * 認証されていない業務エラー（401 UNAUTHORIZED）を作る
 */
export const unauthorizedError = (message: string): ApiError => ({
  message,
  statusCode: 401,
  type: "UNAUTHORIZED",
})

/**
 * 権限の無い業務エラー（403 FORBIDDEN）を作る。details を渡すとレスポンスにも含める（渡さなければキー自体を持たない）
 */
export const forbiddenError = (message: string, details?: ApiErrorDetail[]): ApiError => ({
  ...(details === undefined ? {} : { details }),
  message,
  statusCode: 403,
  type: "FORBIDDEN",
})
