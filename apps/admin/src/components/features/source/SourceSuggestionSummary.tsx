import type { SuggestSourceResponse } from "@repo/api-schema"

import { LICENSE_NOTE } from "@/components/features/source/SourceFormParts"
import { isLicenseResolved } from "@/features/source/source.form"
import { formatLicenseLabel } from "@/features/source/source.labels"

type DetectedLicense = Extract<SuggestSourceResponse, { fetch_type: "github_repository" }>["detected_license"]

/**
 * GitHub で検出したライセンスの表示の文を返す。確認できない・ドキュメントに別のライセンスがある・許可リストに無いときは登録できない理由を、
 * 登録できるときは SPDX と、確認済みか GitHub の検出のままかを返す
 */
const describeDetectedLicense = ({ conflict_url: conflictUrl, is_allowed: isAllowed, is_verified: isVerified, license_spdx: licenseSpdx, license_url: licenseUrl }: DetectedLicense): string => {
  if (licenseSpdx === null || licenseUrl === null) return "ライセンスを確認できませんでした"
  if (conflictUrl !== null) return `${licenseSpdx}：ドキュメントに別のライセンスがあるので登録できません`
  if (!isAllowed) return `${licenseSpdx}：許可リストに無いライセンスです`
  return `${licenseSpdx}（${isVerified ? "確認済みのライセンス" : "GitHub が検出したライセンス"}）`
}

/**
 * 読み込んだ内容の 1 行。左に項目名、右に値を出す
 */
function SummaryRow({ children, label }: { children: React.ReactNode, label: string }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="min-w-0 break-words text-gray-800 dark:text-white/90">{children}</dd>
    </div>
  )
}

/**
 * ライセンスの記載がある URL を、新しいタブで開くリンクにする。URL が無ければ「―」を出す
 */
function LicenseUrlLink({ url }: { url: string | null }) {
  if (url === null) return <>―</>
  return <a className="font-mono text-brand-500 hover:text-brand-600" href={url} rel="noreferrer" target="_blank">{url}</a>
}

/**
 * ソースの登録で URL を読み込んだ内容（取得元・対象パス・除外パス・ライセンスとその URL）を、「詳細」で直す前の値で出す。登録できないライセンスは赤で出す
 */
export function SourceSuggestionSummary({ suggestion }: { suggestion: SuggestSourceResponse }) {
  const isGitHub = suggestion.fetch_type === "github_repository"
  const isResolved = isLicenseResolved(suggestion)
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm dark:border-gray-800 dark:bg-white/3">
      <dl className="space-y-3">
        <SummaryRow label="取得元">
          {isGitHub ? (
            <>
              <span className="font-mono">{suggestion.repository}</span>（ブランチ <span className="font-mono">{suggestion.branch}</span>）
              {suggestion.branch !== suggestion.default_branch && (
                <span className="mt-1 block text-theme-xs text-warning-600 dark:text-warning-500">
                  default branch（<span className="font-mono">{suggestion.default_branch}</span>）ではありません。違っていれば URL を直して読み込み直してください
                </span>
              )}
            </>
          ) : (
            <span className="font-mono">{suggestion.site_url}</span>
          )}
        </SummaryRow>
        <SummaryRow label="対象パス"><span className="font-mono">{suggestion.include_globs.join(", ")}</span></SummaryRow>
        {isGitHub && suggestion.exclude_globs.length > 0 && (
          <SummaryRow label="除外パス">
            変更履歴・翻訳・ブログ・貢献者向けの文書など {suggestion.exclude_globs.length} 件（「詳細」で直せます）
          </SummaryRow>
        )}
        <SummaryRow label="ライセンス">
          <span className={isResolved ? undefined : "text-error-500"}>
            {isGitHub ? describeDetectedLicense(suggestion.detected_license) : formatLicenseLabel(suggestion.license_spdx)}
          </span>
        </SummaryRow>
        <SummaryRow label="ライセンスの記載がある URL">
          <LicenseUrlLink url={isGitHub ? suggestion.detected_license.license_url : suggestion.license_url} />
        </SummaryRow>
        {isGitHub && suggestion.detected_license.conflict_url !== null && (
          <SummaryRow label="別のライセンス"><LicenseUrlLink url={suggestion.detected_license.conflict_url} /></SummaryRow>
        )}
      </dl>
      {isGitHub && isResolved && !suggestion.detected_license.is_verified && <p className="mt-3 text-theme-xs text-gray-500 dark:text-gray-400">{LICENSE_NOTE}</p>}
    </div>
  )
}
