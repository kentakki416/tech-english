"use client"

import Link from "next/link"
import { type FormEvent, type KeyboardEvent, startTransition, useActionState, useState } from "react"

import type { GetSourceResponse, GetTagListResponse, SuggestSourceResponse } from "@repo/api-schema"

import { createSourceAction, type SourceFormState } from "@/app/(dashboard)/sources/actions"
import {
  CollectionToggle,
  Field,
  GitHubTargetFields,
  errorHintClass,
  Section,
  WebsiteLicenseFields,
  WebsiteTargetFields,
} from "@/components/features/source/SourceFormParts"
import { SourceSuggestionSummary } from "@/components/features/source/SourceSuggestionSummary"
import { TagPicker } from "@/components/features/source/TagPicker"
import { isLicenseResolved } from "@/features/source/source.form"
import { SOURCE_SUGGESTION_FAILURE_MESSAGES, type SourceSuggestionFailureReason } from "@/features/source/source.labels"
import { SOURCE_LIST_PATHS } from "@/features/source/source.paths"
import {
  cardBodyClass,
  cardClass,
  inputClass,
  outlineButtonClass,
  primaryButtonClass,
  titleClass,
} from "@/libs/ui-classes"

type SourceFetchType = GetSourceResponse["source"]["fetch_type"]

type LoadStatus =
  | { status: "idle" }
  | { status: "loading" }
  | { message: string, status: "failed" }

type LoadedSuggestion = { suggestion: SuggestSourceResponse, url: string }

type SuggestionResult =
  | { ok: false, reason: SourceSuggestionFailureReason }
  | { ok: true, suggestion: SuggestSourceResponse }

const detailGroupTitleClass = "text-sm font-medium text-gray-800 dark:text-white/90"

const URL_FIELD_TEXTS: Record<SourceFetchType, { hint: string, placeholder: string }> = {
  github_repository: {
    hint: "GitHub のリポジトリ・ディレクトリ・ファイルの URL。",
    placeholder: "https://github.com/reactjs/react.dev/tree/main/src/content/learn",
  },
  website: {
    hint: "サイトのトップか、取り込みたいページのディレクトリの URL。",
    placeholder: "https://go.dev/doc/",
  },
}

const CHECKLISTS: Record<SourceFetchType, string[]> = {
  github_repository: [
    "自動で入ったライセンスが、ドキュメントの文章に掛かっている（コードだけのライセンスではない）",
    "対象パスが、公式ドキュメントのディレクトリになっている（違っていれば、ディレクトリの URL を入れて読み込み直す）",
  ],
  website: [
    "ローカルでだけ使う（自分で読むためのページ）",
    "robots.txt で対象パスが許可されている",
    "本文が JavaScript で描画されていない（取得した HTML に本文がある）",
  ],
}

/**
 * 登録の結果に、「詳細」の中の欄の入力エラー（表示名のほかの欄のエラー）があるかを判定する
 */
const hasDetailFieldErrors = (state: SourceFormState): boolean =>
  /**
   * 「詳細」の外の欄は表示名だけなので、表示名以外の欄の入力エラーは「詳細」の中にある（読み込んだ値のエラーは欄が無いので読み込んだ内容の下に出す）
   */
  Object.entries(state.errors ?? {}).some(([key, messages]) => key !== "name" && (messages?.length ?? 0) > 0)

/**
 * value が、URL の読み込みの失敗の理由として文言を持つ値（SOURCE_SUGGESTION_FAILURE_MESSAGES のキー）かを判定する
 */
const isSourceSuggestionFailureReason = (value: unknown): value is SourceSuggestionFailureReason =>
  typeof value === "string" && Object.hasOwn(SOURCE_SUGGESTION_FAILURE_MESSAGES, value)

/**
 * URL の読み込みの Route Handler が失敗で返したボディから、失敗の理由を読む。ボディを読めない・知らない理由なら failed を返す
 */
const readFailureReason = async (res: Response): Promise<SourceSuggestionFailureReason> => {
  const body = (await res.json().catch(() => null)) as { reason?: unknown } | null
  return isSourceSuggestionFailureReason(body?.reason) ? body.reason : "failed"
}

/**
 * ソースの URL を Route Handler（/api/sources/suggestion）で読み込み、自動で決めた登録の値を返す。失敗なら理由（セッション切れは unauthorized）を返す
 */
const fetchSourceSuggestion = async (fetchType: SourceFetchType, url: string): Promise<SuggestionResult> => {
  const params = new URLSearchParams({ fetch_type: fetchType, url })
  const res = await fetch(`/api/sources/suggestion?${params.toString()}`)
  /**
   * 401 は proxy（セッション切れで refresh もできない）が Route Handler より先に返すことがあり、そのボディには reason が無いので status で見分ける
   */
  if (res.status === 401) return { ok: false, reason: "unauthorized" }
  if (!res.ok) return { ok: false, reason: await readFailureReason(res) }
  /**
   * Route Handler が @repo/api-schema のスキーマで検証済み
   */
  return { ok: true, suggestion: (await res.json()) as SuggestSourceResponse }
}

/**
 * 読み込んだ取得元を hidden で送る欄。サイトはサイトの URL、GitHub はリポジトリ・ブランチ・ライセンス（SPDX と URL）を送り、画面では直せない（変えるときは URL を読み込み直す）
 */
function SuggestionHiddenFields({ suggestion }: { suggestion: SuggestSourceResponse }) {
  if (suggestion.fetch_type === "website") return <input name="site_url" type="hidden" value={suggestion.site_url} />
  return (
    <>
      {/**
        * ライセンスは読み込んだブランチで検出するので、ブランチだけを直せると確かめていないライセンスで登録できてしまう
        */}
      <input name="branch" type="hidden" value={suggestion.branch} />
      <input name="license_spdx" type="hidden" value={suggestion.detected_license.license_spdx ?? ""} />
      <input name="license_url" type="hidden" value={suggestion.detected_license.license_url ?? ""} />
      <input name="repository" type="hidden" value={suggestion.repository} />
    </>
  )
}

/**
 * ソースの登録の画面のフォーム。表示名と URL を入れて「読み込む」で取得元・対象パス・ライセンスを自動で決め、読み込んだ内容を見て登録する。
 * 技術タグ・取得元・ライセンス・収集は「詳細」を開いて直し、「登録する」で Server Action に送る（入力の検証は Server Action と api が行う）
 */
export function SourceCreateForm({
  allowedLicenses,
  fetchType,
  personalUseLicense,
  tags,
}: {
  /**
   * ライセンス欄の選択肢（@repo/api-schema の許可リスト）。Client Component で Zod のスキーマを import すると bundle に入るため、Server Component から受け取る
   */
  allowedLicenses: readonly string[]
  fetchType: SourceFetchType
  /**
   * サイトのソースだけが選べる個人の学習用の値。allowedLicenses と同じく Server Component から受け取る
   */
  personalUseLicense: string
  tags: GetTagListResponse["tags"]
}) {
  const [state, formAction, isPending] = useActionState<SourceFormState, FormData>(createSourceAction, {})
  const [prevState, setPrevState] = useState(state)
  const [url, setUrl] = useState("")
  const [loadStatus, setLoadStatus] = useState<LoadStatus>({ status: "idle" })
  const [loadedSuggestion, setLoadedSuggestion] = useState<LoadedSuggestion | null>(null)
  const [loadRevision, setLoadRevision] = useState(0)
  const [submission, setSubmission] = useState<{ revision: number, stateAtSubmit: SourceFormState } | null>(null)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)
  const [isEnabled, setIsEnabled] = useState(true)
  const [licenseSpdx, setLicenseSpdx] = useState("")
  const [licenseUrl, setLicenseUrl] = useState("")

  /**
   * 入力エラーが「詳細」の欄にあれば開く。useActionState の state が変わったときだけ判定する（描画中に前の値と比べる）
   */
  if (state !== prevState) {
    setPrevState(state)
    if (hasDetailFieldErrors(state)) setIsDetailsOpen(true)
  }

  const suggestion = loadedSuggestion?.suggestion ?? null
  const isLoadedUrl = loadedSuggestion !== null && loadedSuggestion.url === url.trim()
  /**
   * ライセンスを確かめられないリポジトリは登録させない。ライセンスを手で選べると、確かめていないライセンスの文章を公開できてしまうため
   */
  const canRegister = isLoadedUrl && suggestion !== null && isLicenseResolved(suggestion)
  const urlFieldTexts = URL_FIELD_TEXTS[fetchType]
  /**
   * 登録の結果（入力エラー・重複など）は、いま読み込んでいる内容で送った結果だけを出す。
   * 読み込み直したら前の結果は合わず、送り直している間の state は前の送信の結果のままなので、どちらも出さない
   */
  const formState: SourceFormState = submission?.revision === loadRevision && state !== submission.stateAtSubmit ? state : {}
  /**
   * いま出す登録の結果から、key の欄の最初の入力エラーを返す
   */
  const getFieldError = (key: string): string | undefined => formState.errors?.[key]?.[0]
  const hasFieldErrors = Object.values(formState.errors ?? {}).some((messages) => (messages?.length ?? 0) > 0)
  const loadedValueError = suggestion?.fetch_type === "github_repository"
    ? getFieldError("branch") ?? getFieldError("license_spdx") ?? getFieldError("license_url")
    : undefined

  /**
   * URL の欄の URL を読み込み、自動で決めた取得元・対象パス・ライセンスを読み込んだ内容として持つ。空・失敗のときは理由を URL の欄に出し、
   * 前に読み込んだ内容は消さない（URL の欄が違うので、そのままでは登録できない）。
   * 読み込み直すと、取得元の欄は key を変えて作り直し、サイトのライセンスの欄は読み込んだ値に置き換える。開いている「詳細」は閉じない
   */
  const loadSuggestion = async () => {
    const trimmedUrl = url.trim()
    if (trimmedUrl === "") {
      setLoadStatus({ message: SOURCE_SUGGESTION_FAILURE_MESSAGES.invalid_url, status: "failed" })
      return
    }

    setLoadStatus({ status: "loading" })
    try {
      const result = await fetchSourceSuggestion(fetchType, trimmedUrl)
      if (!result.ok) {
        setLoadStatus({ message: SOURCE_SUGGESTION_FAILURE_MESSAGES[result.reason], status: "failed" })
        return
      }
      setLoadedSuggestion({ suggestion: result.suggestion, url: trimmedUrl })
      setLoadRevision((value) => value + 1)
      if (result.suggestion.fetch_type === "website") {
        setLicenseSpdx(result.suggestion.license_spdx)
        setLicenseUrl(result.suggestion.license_url)
      }
      setLoadStatus({ status: "idle" })
    } catch {
      setLoadStatus({ message: SOURCE_SUGGESTION_FAILURE_MESSAGES.failed, status: "failed" })
    }
  }

  /**
   * URL の欄で Enter を押したら、フォームを送信せずに URL を読み込む。読み込み中なら何もしない
   */
  const loadSuggestionOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return
    event.preventDefault()
    if (loadStatus.status !== "loading") void loadSuggestion()
  }

  /**
   * フォームの入力を登録の Server Action に送る。読み込んだ URL で登録できるときだけ送り、送ったときの読み込みの回数と state を覚えておく
   */
  const submitSourceForm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canRegister) return
    const formData = new FormData(event.currentTarget)
    setSubmission({ revision: loadRevision, stateAtSubmit: state })
    /**
     * `<form action>` に渡すと、React が送信後にフォームをリセットして入力エラーのときに値が消えるので、onSubmit から Server Action を呼ぶ
     */
    startTransition(() => formAction(formData))
  }

  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <form className="space-y-6 xl:col-span-2" noValidate onSubmit={submitSourceForm}>
        <input name="fetch_type" type="hidden" value={fetchType} />
        {suggestion && <SuggestionHiddenFields suggestion={suggestion} />}
        {fetchType === "github_repository" && <input name="is_enabled" type="hidden" value={String(isEnabled)} />}

        {formState.message && (
          <div className="rounded-xl border border-error-500 bg-error-50 p-4 text-sm dark:border-error-500/30 dark:bg-error-500/15" role="alert">
            <p className="font-medium text-gray-800 dark:text-white/90">{formState.message}</p>
          </div>
        )}

        <Section
          desc={fetchType === "website"
            ? "表示名と URL を入れて読み込むと、サイトの URL・対象パス・ライセンスを自動で決めます。"
            : "表示名と URL を入れて読み込むと、リポジトリ・ブランチ・対象パス・ライセンスを自動で決めます。"}
          title="ソース"
        >
          <Field error={getFieldError("name")} htmlFor="name" label="表示名">
            <input className={inputClass} id="name" name="name" placeholder="例：React 公式ドキュメント" />
          </Field>
          <Field
            error={loadStatus.status === "failed" ? loadStatus.message : undefined}
            hint={urlFieldTexts.hint}
            htmlFor="source-url"
            label="URL"
          >
            <div className="flex gap-2">
              <input
                className={`${inputClass} font-mono`}
                id="source-url"
                placeholder={urlFieldTexts.placeholder}
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                onKeyDown={loadSuggestionOnEnter}
              />
              <button className={`${outlineButtonClass} shrink-0`} disabled={loadStatus.status === "loading"} type="button" onClick={loadSuggestion}>
                {loadStatus.status === "loading" ? "読み込んでいます…" : "読み込む"}
              </button>
            </div>
          </Field>
          {suggestion && <SourceSuggestionSummary suggestion={suggestion} />}
          {loadedValueError && <p className={errorHintClass}>{loadedValueError}</p>}
        </Section>

        {/**
          * 登録できないリポジトリでも unmount しない。読み込み直しても、選んだ技術タグを残すため
          */}
        {suggestion && (
          <details className={cardClass} hidden={!isLicenseResolved(suggestion)} open={isDetailsOpen} onToggle={(event) => setIsDetailsOpen(event.currentTarget.open)}>
            <summary className={`cursor-pointer px-6 py-5 ${titleClass}`}>詳細</summary>
            <div className={`${cardBodyClass} space-y-8`}>
              <div className="space-y-5">
                <Field error={getFieldError("tag_ids")} hint="ユーザーの問題一覧の絞り込みに使います。タグはタグの画面で登録します。" label="技術タグ" labelId="source-tags-label">
                  <TagPicker defaultSelectedIds={[]} tags={tags} />
                </Field>
              </div>
              <div className="space-y-5">
                <h4 className={detailGroupTitleClass}>取得元</h4>
                {suggestion.fetch_type === "github_repository" ? (
                  <GitHubTargetFields
                    key={loadRevision}
                    defaults={{
                      excludeGlobs: suggestion.exclude_globs,
                      includeGlobs: suggestion.include_globs,
                    }}
                    getFieldError={getFieldError}
                  />
                ) : (
                  <WebsiteTargetFields
                    key={loadRevision}
                    defaults={{ contentSelector: null, excludeGlobs: [], excludeSelectors: [], includeGlobs: suggestion.include_globs }}
                    getFieldError={getFieldError}
                  />
                )}
              </div>
              {suggestion.fetch_type === "website" && (
                <div className="space-y-5">
                  <h4 className={detailGroupTitleClass}>ライセンス</h4>
                  <WebsiteLicenseFields
                    getFieldError={getFieldError}
                    licenseOptions={[...allowedLicenses, personalUseLicense]}
                    licenseSpdx={licenseSpdx}
                    licenseUrl={licenseUrl}
                    onLicenseSpdxChange={setLicenseSpdx}
                    onLicenseUrlChange={setLicenseUrl}
                  />
                </div>
              )}
              {suggestion.fetch_type === "github_repository" && (
                <div className="space-y-5">
                  <h4 className={detailGroupTitleClass}>収集</h4>
                  <CollectionToggle isEnabled={isEnabled} onToggle={() => setIsEnabled((value) => !value)} />
                </div>
              )}
            </div>
          </details>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3">
          {hasFieldErrors && <p className="mr-auto text-sm text-error-500" role="alert">入力内容を確認してください。各欄の下に理由を表示しています。</p>}
          {!hasFieldErrors && !isLoadedUrl && <p className="mr-auto text-sm text-gray-500 dark:text-gray-400">URL を読み込んでください。</p>}
          {!hasFieldErrors && isLoadedUrl && !canRegister && <p className="mr-auto text-sm text-error-500">このリポジトリは登録できません。</p>}
          <Link className={outlineButtonClass} href={SOURCE_LIST_PATHS[fetchType]}>キャンセル</Link>
          <button className={primaryButtonClass} disabled={!canRegister || isPending} type="submit">登録する</button>
        </div>
      </form>

      <aside className="space-y-6">
        <section className={cardClass}>
          <div className="px-6 py-5">
            <h3 className={titleClass}>登録の前に確認すること</h3>
          </div>
          <ul className={`${cardBodyClass} list-disc space-y-2 pl-10 text-sm text-gray-600 dark:text-gray-300`}>
            {CHECKLISTS[fetchType].map((item) => <li key={item}>{item}</li>)}
          </ul>
        </section>
      </aside>
    </div>
  )
}
