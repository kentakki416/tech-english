import type { PassageAttributionResponse } from "@repo/api-schema"

import type { PassageAttribution } from "../../lib/build-attribution"

/**
 * 問題の出典（ソースの名前・ライセンス・元のページやコミットの URL・取得した日時）を API のレスポンスの形にする
 */
export const convertAttributionToResponse = (attribution: PassageAttribution): PassageAttributionResponse => ({
  commit_sha: attribution.commitSha,
  license_spdx: attribution.licenseSpdx,
  license_url: attribution.licenseUrl,
  page_url: attribution.pageUrl,
  permalink_url: attribution.permalinkUrl,
  retrieved_at: attribution.retrievedAt.toISOString(),
  source_kind: attribution.sourceKind,
  source_name: attribution.sourceName,
})
