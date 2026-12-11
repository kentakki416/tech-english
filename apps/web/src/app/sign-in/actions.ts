"use server"

import { randomBytes } from "node:crypto"

import { redirect } from "next/navigation"

import { saveOAuthSession } from "@/libs/auth"
import { buildGitHubAuthorizeUrl, buildGitHubCallbackUrl, createPkcePair } from "@/libs/github-oauth"

const TIMEZONE_MAX_LENGTH = 64

/**
 * GitHub のログインを始める。state と PKCE の組を作って、端末のタイムゾーン（フォームの値。64 文字まで）と一緒に cookie に保存し、GitHub の認可画面へ移す
 */
export const startGitHubOAuthAction = async (formData: FormData) => {
  const timezone = formData.get("timezone")
  const state = randomBytes(16).toString("hex")
  const { codeChallenge, codeVerifier } = createPkcePair()
  await saveOAuthSession({
    codeVerifier,
    state,
    /**
     * タイムゾーンの妥当性は api が検証する（通らなければ既定値で作られる）
     */
    timezone: typeof timezone === "string" && timezone.length > 0 && timezone.length <= TIMEZONE_MAX_LENGTH ? timezone : null,
  })
  redirect(buildGitHubAuthorizeUrl({ codeChallenge, redirectUri: buildGitHubCallbackUrl(), state }))
}
