"use client"

import Tooltip from "@/components/ui/tooltip/Tooltip"
import { formatLicenseLabel } from "@/features/source/source.labels"
import { InfoIcon } from "@/icons"
import {
  cardBodyClass,
  cardClass,
  descClass,
  hintClass,
  inputClass,
  labelClass,
  selectClass,
  textareaClass,
  titleClass,
} from "@/libs/ui-classes"

/**
 * key の欄の最初の入力エラーの文言を返す関数。key はリクエストのフィールド名（snake_case）
 */
export type GetFieldError = (key: string) => string | undefined

export const LICENSE_NOTE = "コードとドキュメントでライセンスが分かれているリポジトリでは、GitHub の検出はコードのライセンスのことがあります。ドキュメントの文章に掛かっているライセンスでなければ、登録しないでください。"

export const errorHintClass = "mt-1.5 text-xs text-error-500"

/**
 * ソースの登録・編集のフォームのカード。見出しと説明（desc があるとき）の下に欄を並べる
 */
export function Section({ children, desc, title }: { children: React.ReactNode, desc?: string, title: string }) {
  return (
    <section className={cardClass}>
      <div className="px-6 py-5">
        <h3 className={titleClass}>{title}</h3>
        {desc && <p className={descClass}>{desc}</p>}
      </div>
      <div className={`${cardBodyClass} space-y-5`}>{children}</div>
    </section>
  )
}

/**
 * ソースの登録・編集のフォームの欄 1 つ。ラベル（tooltip があれば横に説明の吹き出しのアイコン）・入力・補足（hint）・入力エラーを縦に並べる
 */
export function Field({
  children,
  error,
  hint,
  htmlFor,
  label,
  labelId,
  tooltip,
}: {
  children: React.ReactNode
  error?: string
  hint?: string
  htmlFor?: string
  label: string
  labelId?: string
  tooltip?: string
}) {
  return (
    <div>
      <div className="flex gap-1">
        <label className={labelClass} htmlFor={htmlFor} id={labelId}>{label}</label>
        {tooltip && (
          <Tooltip content={tooltip}>
            <span aria-label={`${label}の説明`} className="mt-0.5 inline-flex h-4 text-gray-500 dark:text-gray-400" tabIndex={0}>
              <InfoIcon className="size-4" viewBox="0 0 24 24" />
            </span>
          </Tooltip>
        )}
      </div>
      {children}
      {hint && <p className={hintClass}>{hint}</p>}
      {error && <p className={errorHintClass}>{error}</p>}
    </div>
  )
}

/**
 * GitHub のソースの取得元の欄（対象パスと除外パス。1 行に 1 つのパス）。defaults を初期値にする
 */
export function GitHubTargetFields({
  defaults,
  getFieldError,
}: {
  defaults: {
    excludeGlobs: string[]
    includeGlobs: string[]
  }
  getFieldError: GetFieldError
}) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field error={getFieldError("include_globs")} htmlFor="include" label="対象パス" tooltip="収集するファイルのパスを 1 行に 1 つ書きます。** や * で複数のファイルを指定できます。">
        <textarea className={`${textareaClass} font-mono`} defaultValue={defaults.includeGlobs.join("\n")} id="include" name="include_globs" placeholder="src/content/learn/**/*.md" rows={3} />
      </Field>
      <Field error={getFieldError("exclude_globs")} htmlFor="exclude" label="除外パス" tooltip="収集しないファイルのパスを 1 行に 1 つ書きます。">
        <textarea className={`${textareaClass} font-mono`} defaultValue={defaults.excludeGlobs.join("\n")} id="exclude" name="exclude_globs" placeholder="**/CHANGELOG.md" rows={3} />
      </Field>
    </div>
  )
}

/**
 * サイトのソースの取得元の欄（対象パス・除外パス・本文の CSS セレクタ・除外する CSS セレクタ）。defaults を初期値にする
 */
export function WebsiteTargetFields({
  defaults,
  getFieldError,
}: {
  defaults: {
    contentSelector: string | null
    excludeGlobs: string[]
    excludeSelectors: string[]
    includeGlobs: string[]
  }
  getFieldError: GetFieldError
}) {
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field error={getFieldError("include_globs")} htmlFor="include" label="対象パス" tooltip="取り込むページの URL のパスを 1 行に 1 つ書きます。** や * で複数のページを指定できます。">
          <textarea className={`${textareaClass} font-mono`} defaultValue={defaults.includeGlobs.join("\n")} id="include" name="include_globs" placeholder="/doc/**" rows={3} />
        </Field>
        <Field error={getFieldError("exclude_globs")} htmlFor="exclude" label="除外パス" tooltip="取り込まないページの URL のパスを 1 行に 1 つ書きます。">
          <textarea className={`${textareaClass} font-mono`} defaultValue={defaults.excludeGlobs.join("\n")} id="exclude" name="exclude_globs" placeholder="/doc/devel/**" rows={3} />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field error={getFieldError("content_selector")} hint="未設定なら本文を自動で推定します。" htmlFor="content-selector" label="本文の CSS セレクタ">
          <input className={`${inputClass} font-mono`} defaultValue={defaults.contentSelector ?? undefined} id="content-selector" name="content_selector" placeholder="main article" />
        </Field>
        <Field error={getFieldError("exclude_selectors")} htmlFor="exclude-selectors" label="除外する CSS セレクタ" tooltip="本文から取り除く要素を 1 行に 1 つ書きます。">
          <textarea className={`${textareaClass} font-mono`} defaultValue={defaults.excludeSelectors.join("\n")} id="exclude-selectors" name="exclude_selectors" placeholder=".feedback" rows={2} />
        </Field>
      </div>
    </>
  )
}

/**
 * サイトのソースのライセンスの欄（ライセンスとライセンスの記載がある URL）と、ローカルでだけ使う案内。
 * 値は props で受け取り、変えたら onLicenseSpdxChange・onLicenseUrlChange で返す
 */
export function WebsiteLicenseFields({
  getFieldError,
  licenseOptions,
  licenseSpdx,
  licenseUrl,
  onLicenseSpdxChange,
  onLicenseUrlChange,
}: {
  getFieldError: GetFieldError
  licenseOptions: readonly string[]
  licenseSpdx: string
  licenseUrl: string
  onLicenseSpdxChange: (value: string) => void
  onLicenseUrlChange: (value: string) => void
}) {
  return (
    <>
      <div className="rounded-xl border border-warning-500 bg-warning-50 p-4 text-sm dark:border-warning-500/30 dark:bg-warning-500/15">
        <p className="font-medium text-gray-800 dark:text-white/90">サイトのソースはローカルでだけ使います</p>
        <p className="mt-1 text-gray-500 dark:text-gray-400">
          収集はせず、URL から追加で取り込むページのソースになります。ライセンスの記載があればそのライセンスを、無ければ「個人の学習用」を選んでください。
        </p>
      </div>
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Field error={getFieldError("license_spdx")} htmlFor="license" label="ライセンス">
          <select className={selectClass} id="license" name="license_spdx" value={licenseSpdx} onChange={(event) => onLicenseSpdxChange(event.target.value)}>
            <option disabled value="">選択してください</option>
            {licenseOptions.map((license) => (
              <option key={license} value={license}>{formatLicenseLabel(license)}</option>
            ))}
          </select>
        </Field>
        <Field
          error={getFieldError("license_url")}
          hint="サイトのライセンス、または著作権・利用規約のページ。出典表示に出します。"
          htmlFor="license-url"
          label="ライセンスの記載がある URL"
        >
          <input className={`${inputClass} font-mono`} id="license-url" name="license_url" placeholder="https://..." value={licenseUrl} onChange={(event) => onLicenseUrlChange(event.target.value)} />
        </Field>
      </div>
    </>
  )
}

/**
 * 「このソースを収集する」のスイッチ。isEnabled で入・切を出し、押すと onToggle を呼ぶ（フォームの値は持たない）
 */
export function CollectionToggle({ isEnabled, onToggle }: { isEnabled: boolean, onToggle: () => void }) {
  return (
    <div className="flex items-start justify-between gap-6">
      <div>
        <p className="text-sm font-medium text-gray-800 dark:text-white/90">このソースを収集する</p>
        <p className="mt-1 text-theme-xs text-gray-500 dark:text-gray-400">無効にすると「今すぐ収集」を押せなくなります。公開済みの問題は残ります。</p>
      </div>
      <button
        aria-pressed={isEnabled}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${isEnabled ? "bg-brand-500" : "bg-gray-200 dark:bg-white/10"}`}
        type="button"
        onClick={onToggle}
      >
        <span className="sr-only">このソースを収集する</span>
        <span className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-theme-sm transition-transform ${isEnabled ? "translate-x-5" : ""}`} />
      </button>
    </div>
  )
}
