import { ALLOWED_LICENSES, SOURCE_FETCH_TYPES, SOURCE_KINDS } from "../const/source"
import type { AllowedLicense, Source, SourceCollectability, SourceFetchType, SourceKind } from "../types/source"

/**
 * 文字列がソースの種類（SOURCE_KINDS）のどれかかを判定し、SourceKind に絞り込む
 */
export const isSourceKind = (value: string): value is SourceKind =>
  (SOURCE_KINDS as readonly string[]).includes(value)

/**
 * 文字列がソースの取得の方法（SOURCE_FETCH_TYPES）のどれかかを判定し、SourceFetchType に絞り込む
 */
export const isSourceFetchType = (value: string): value is SourceFetchType =>
  (SOURCE_FETCH_TYPES as readonly string[]).includes(value)

/**
 * 文字列が収集してよいライセンス（ALLOWED_LICENSES）のどれかかを判定し、AllowedLicense に絞り込む
 */
export const isAllowedLicense = (value: string): value is AllowedLicense =>
  (ALLOWED_LICENSES as readonly string[]).includes(value)

/**
 * 英文のソースを収集できるかを確かめる。ソースが無い（not_found）・取得の方法がサイト（website）・無効（disabled）なら収集できない理由を返し、
 * 収集できればソースを返す
 */
export const checkSourceCollectability = (source: Source | null): SourceCollectability => {
  if (source === null) return { isCollectable: false, reason: "not_found" }
  if (source.fetchType === "website") return { isCollectable: false, reason: "website" }
  if (!source.isEnabled) return { isCollectable: false, reason: "disabled" }
  return { isCollectable: true, source }
}
