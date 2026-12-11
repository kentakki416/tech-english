import type { Request } from "express"

import type { AuthRequest } from "../middleware/auth"

/**
 * リクエストのログイン中のユーザーの ID（req.userId）を返す。トークンが無い・検証できない公開パスのリクエストなら undefined を返す
 */
export const findUserId = (req: Request): number | undefined =>
  (req as AuthRequest).userId
