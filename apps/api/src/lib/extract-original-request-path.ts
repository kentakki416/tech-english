import type { Request } from "express"

/**
 * リクエストのパスを、クエリ文字列を除いて返す。req.path と違い、router の中で読んでも mount 先（/api/attempt など）を含む
 */
export const extractOriginalRequestPath = (req: Request): string => req.originalUrl.split("?")[0]
