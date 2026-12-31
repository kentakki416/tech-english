import { type Credentials, OAuth2Client } from "google-auth-library"
import { z } from "zod"

import { logger } from "@repo/logger"

export type GoogleUserInfo = {
  email: string
  /**
   * userinfo に verified_email が無いときは false（未確認として扱う）
   */
  emailVerified: boolean
  id: string
  name: string
  picture?: string
}

/**
 * 外部 API のレスポンスはキャストせずに検証し、想定外の形（id / email の欠落、エラーの JSON など）を
 * 後続の処理へ流さない
 */
const googleUserInfoResponseSchema = z.object({
  email: z.string().email(),
  id: z.string().min(1),
  name: z.string(),
  picture: z.string().optional(),
  /**
   * 必須にすると、Google が項目を返さなかったときに一般ユーザーのサインインまで 500 になるので任意にする
   */
  verified_email: z.boolean().optional(),
})

/**
 * getToken が投げる GaxiosError のうち、Google が code を invalid_grant で拒んだもの（期限切れ・使用済み・不正な code）。
 * GaxiosError は google-auth-library から export されていないので、instanceof ではなく形で見分ける
 */
const googleInvalidGrantErrorSchema = z.object({
  response: z.object({
    data: z.object({
      error: z.literal("invalid_grant"),
    }),
  }),
})

export interface IGoogleOAuthClient {
  /**
   * 認可の code を、redirectUri を付けて Google の token に交換し、Google のユーザー情報（id・メール・メールが確認済みか・名前・画像）を返す。
   * Google が code を invalid_grant で拒んだとき（期限切れ・使用済み・不正な code）は null を返す。
   * ほかの交換・取得の失敗と、ユーザー情報が想定外の形のときは throw する
   */
  getUserInfo(code: string, redirectUri: string): Promise<GoogleUserInfo | null>
}

export class GoogleOAuthClient implements IGoogleOAuthClient {
  private _clientId: string
  private _clientSecret: string

  constructor(clientId: string, clientSecret: string) {
    this._clientId = clientId
    this._clientSecret = clientSecret
  }

  public async getUserInfo(code: string, redirectUri: string): Promise<GoogleUserInfo | null> {
    // code を token に交換するときの redirect_uri は、認証のときの URL と一致させる必要があり、呼び出しごとに違いうるので、
    // OAuth2Client は呼び出しごとに作る
    const oauth2Client = new OAuth2Client(this._clientId, this._clientSecret, redirectUri)
    let tokens: Credentials
    try {
      const tokenResponse = await oauth2Client.getToken(code)
      tokens = tokenResponse.tokens
    } catch (error) {
      const invalidGrantParseResult = googleInvalidGrantErrorSchema.safeParse(error)
      // 期限切れ・使い回しの code は障害ではなく利用者の操作で起きるので、投げずに null を返す。code は秘密情報なので出さず、Google のエラー種別だけを残す
      if (invalidGrantParseResult.success) {
        logger.info("GoogleOAuthClient: Authorization code was rejected", { error: invalidGrantParseResult.data.response.data.error })
        return null
      }
      throw error
    }
    oauth2Client.setCredentials(tokens)

    const response = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: {
        Authorization: `Bearer ${tokens.access_token}`
      }
    })

    if (!response.ok) {
      throw new Error(`Google userinfo request failed: ${response.status}`)
    }

    const userInfoResponse = googleUserInfoResponseSchema.parse(await response.json())

    return {
      email: userInfoResponse.email,
      emailVerified: userInfoResponse.verified_email === true,
      id: userInfoResponse.id,
      name: userInfoResponse.name,
      picture: userInfoResponse.picture
    }
  }
}
