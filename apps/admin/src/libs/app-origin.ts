import "server-only"

import { env } from "../env"

/**
 * NEXT_PUBLIC_APP_URL から末尾の / やパスを落とした、admin の origin（`https://admin.example.com`）。
 * 末尾に / が残ると、戻り先の origin の比較が必ず失敗し、redirect_uri も Google の登録と一致しなくなる
 */
export const APP_ORIGIN = new URL(env.NEXT_PUBLIC_APP_URL).origin

/**
 * Google Cloud の「承認済みのリダイレクト URI」に登録する値と一致させる
 */
export const GOOGLE_REDIRECT_URI = `${APP_ORIGIN}/api/auth/callback/google`
