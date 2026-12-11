import type { SuggestSourceResponse } from "@repo/api-schema"

/**
 * ソースの登録・編集フォームの FormData を、API のリクエストの形（snake_case）に変換する。
 * 検証は呼び出し側（Server Action）が @repo/api-schema のスキーマで行うので、ここでは形を整えるだけにする
 */

/**
 * formData の key の値を文字列で返す。未送信（null）とファイルは空文字にする
 */
const getText = (formData: FormData, key: string): string => {
  const value = formData.get(key)
  return typeof value === "string" ? value : ""
}

/**
 * 必須の選択肢（セレクト・hidden）の値を返す。未選択（空文字・未送信）なら undefined にして、Zod に「Required」を出させる
 */
const getChoice = (formData: FormData, key: string): string | undefined => {
  const value = formData.get(key)
  return typeof value === "string" && value !== "" ? value : undefined
}

/**
 * 任意の 1 行の項目の値を、前後の空白を除いて返す。空なら null
 */
const getNullableText = (formData: FormData, key: string): string | null => {
  const value = getText(formData, key).trim()
  return value === "" ? null : value
}

/**
 * 1 行に 1 つ書くテキストエリアの値を、改行で分けて trim し、空行を捨てた配列で返す
 */
const splitLines = (formData: FormData, key: string): string[] =>
  getText(formData, key)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "")

/**
 * 同じ name の hidden の input（タグの選択）の値を、id の数値の配列で返す。数値にできない値は NaN のまま残し、Zod に弾かせる
 */
const getIds = (formData: FormData, key: string): number[] =>
  formData.getAll(key).map((value) => (typeof value === "string" && value !== "" ? Number(value) : Number.NaN))

/**
 * ソースの登録・編集フォームの FormData を、API のリクエストの形のオブジェクトにする。共通の項目に、取得方法（fetch_type）の項目だけを足し、
 * もう一方の取得方法の項目は入れない。編集のフォームに無い欄（取得元・GitHub のライセンス）の項目は空の値で入るが、更新のスキーマが捨てる
 */
export const convertFormDataToSourceRequest = (formData: FormData): Record<string, unknown> => {
  const fetchType = getText(formData, "fetch_type")
  const common = {
    exclude_globs: splitLines(formData, "exclude_globs"),
    fetch_type: fetchType,
    include_globs: splitLines(formData, "include_globs"),
    license_spdx: getChoice(formData, "license_spdx"),
    license_url: getText(formData, "license_url").trim(),
    name: getText(formData, "name"),
    tag_ids: getIds(formData, "tag_ids"),
  }

  if (fetchType === "github_repository") {
    return {
      ...common,
      branch: getText(formData, "branch"),
      is_enabled: getText(formData, "is_enabled") === "true",
      repository: getText(formData, "repository").trim(),
    }
  }

  if (fetchType === "website") {
    return {
      ...common,
      content_selector: getNullableText(formData, "content_selector"),
      exclude_selectors: splitLines(formData, "exclude_selectors"),
      site_url: getText(formData, "site_url").trim(),
    }
  }

  /**
   * 取得方法が不正なら、そのまま Zod の検証で fetch_type のエラーにする
   */
  return common
}

/**
 * 登録の初期値（suggestion）のライセンスを確かめられたかを返す。GitHub は、検出か確認済みの一覧のライセンスが許可リストにあり、
 * そのファイルの URL があり、対象パスに別のライセンス（conflict_url）が無いときに true。サイトは常に true
 */
export const isLicenseResolved = (suggestion: SuggestSourceResponse): boolean =>
  suggestion.fetch_type === "website"
  || (suggestion.detected_license.is_allowed && suggestion.detected_license.license_url !== null && suggestion.detected_license.conflict_url === null)
