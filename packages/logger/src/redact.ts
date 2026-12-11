import type { LogMetadata } from "./interface"

/**
 * ログ出力時にマスクする機密キー。
 * accessToken / refreshToken / password などをうっかり metadata に含めても
 * 平文で出力されないようにするためのデフォルトの除外キー集合。
 */
export const REDACT_KEYS = [
  "accessToken",
  "authorization",
  "password",
  "refreshToken",
  "secret",
  "token",
] as const

const REDACTED = "[REDACTED]"

const REDACT_KEYS_LOWER = new Set<string>(
  REDACT_KEYS.map((key) => key.toLowerCase()),
)

/**
 * pino の redact に渡す、機密キー（REDACT_KEYS）のパスを作る。top-level（例: `password`）と 1 階層ネスト（例: `*.password`）の両方をカバーする
 */
export const buildPinoRedactPaths = (): string[] =>
  REDACT_KEYS.flatMap((key) => [key, `*.${key}`])

/**
 * 値の中の機密キー（REDACT_KEYS。大文字小文字を区別しない）の値を、配列・オブジェクトの中までたどって `[REDACTED]` にした写しを返す
 */
const redactValue = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item))
  }
  if (value !== null && typeof value === "object") {
    const redactedObject: Record<string, unknown> = {}
    for (const [key, child] of Object.entries(value)) {
      redactedObject[key] = REDACT_KEYS_LOWER.has(key.toLowerCase())
        ? REDACTED
        : redactValue(child)
    }
    return redactedObject
  }
  return value
}

/**
 * metadata の中の機密キーをマスクしたコピーを返す。metadata が無ければそのまま返す
 */
export const redactMetadata = (
  metadata?: LogMetadata,
): LogMetadata | undefined => {
  if (!metadata) {
    return metadata
  }
  return redactValue(metadata) as LogMetadata
}
