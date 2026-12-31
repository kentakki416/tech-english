/**
 * ログに出すエラーの名前（`TimeoutError`・`ZodError` など。Error でなければ typeof の値）を返す。
 * message や中身には、送った値や api の応答（token・code・cookie・email）が入りうるので、ログには名前だけを出す
 */
export const getErrorName = (error: unknown): string =>
  error instanceof Error ? error.name : typeof error
