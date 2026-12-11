import { calculateQuestionCount } from "@repo/domain"
import { logger } from "@repo/logger"

import {
  type ILlmClient,
  isFatalLlmError,
  type LlmEffort,
  LlmInvalidJsonError,
  LlmOutputTruncatedError,
  type LlmUsage,
} from "../../client/anthropic"
import {
  buildDraftContent,
  findVerificationMismatches,
  type GeneratedDraft,
  validateGeneratedOutput,
} from "../../lib/question-generation"
import {
  buildGenerateQuestionsUserContent,
  buildVerifyQuestionsUserContent,
  GENERATE_QUESTIONS_OUTPUT_JSON_SCHEMA,
  GENERATE_QUESTIONS_SYSTEM_PROMPT,
  type GenerateQuestionsOutput,
  PROMPT_VERSION,
  VERIFY_QUESTIONS_OUTPUT_JSON_SCHEMA,
  VERIFY_QUESTIONS_SYSTEM_PROMPT,
  verifyQuestionsOutputSchema,
} from "../../prompt"
import type { ClaimedPassage, PassageClaim, PassageRepository } from "../../repository"

/**
 * generating のままこの分数を超えた行は、前回の実行が途中で落ちたものとして collected に戻す
 */
const STALE_GENERATING_MINUTES = 30

/**
 * 失敗がこの回数に達したら failed にする
 */
const MAX_GENERATION_ATTEMPTS = 3

/**
 * 1 件の生成で LLM を呼ぶ回数の上限（検証に不合格なら理由を付けて 1 回だけ再生成する）
 */
const MAX_GENERATION_CALLS = 2

/**
 * 生成の出力の上限（思考のトークンを含む）。非ストリーミングで SDK のタイムアウト（10 分）に収まる目安
 */
const GENERATION_MAX_TOKENS = 16000

/**
 * 生成の effort。adaptive thinking と一緒に明示して送る。Claude Sonnet 5.5 の既定（high）と同じ値だが、明示しておくと
 * GENERATION_MODEL を既定の違うモデル（Claude Opus 5.5 は medium）に変えても下がらない。
 * structured output では low / medium のときに思考が max_tokens まで続くことがあり、high 以上ではほぼ起きない（Anthropic のドキュメント）。
 * max_tokens は SDK の非ストリーミングの上限に近く上げられないので、effort を下げずに出力の予算を確保する
 */
const GENERATION_EFFORT: LlmEffort = "high"

/**
 * 検証の出力の上限。設問番号と選択肢の index だけを返させる
 */
const VERIFICATION_MAX_TOKENS = 2000

const MILLIS_PER_MINUTE = 60 * 1000

const DEFAULT_UNSUITABLE_REASON = "LLM が題材に不向きと判定"

const VERIFICATION_FAILED_REASON = "検証モデルでの確認に失敗しました"

export type GenerateQuestionsInput = {
  generationModel: string
  maxPassagesPerRun: number
  /**
   * 確認待ちの下書きがこの件数以上なら生成しない（passageId の指定時は見ない）
   */
  maxPendingDrafts: number
  now: () => Date
  /**
   * 指定があればその 1 件だけ（collected でなければ throw）
   */
  passageId?: number
  random: () => number
  verificationModel: string
}

export type GenerateQuestionsResult = {
  draftCount: number
  /**
   * 失敗が上限に達して failed にした件数
   */
  failedCount: number
  rejectedCount: number
  /**
   * 失敗したが上限に達していないので collected に戻した件数（次回の実行でやり直す。出力が max_tokens で切れたものを含む）
   */
  retryLaterCount: number
  skippedReason: "pending_drafts_limit" | null
}

type GenerateQuestionsRepo = {
  passageRepository: PassageRepository
}

type GenerateQuestionsDeps = {
  llmClient: ILlmClient
}

/**
 * stale は claim が古く（別の実行に回収・再取得されて）保存できなかったもの
 */
type PassageOutcome = "draft" | "failed" | "rejected" | "retry_later" | "stale"

/**
 * 生成の結果。不合格（invalid）のときは最後の不合格の理由、出力が上限で切れた（truncated）ときはそのエラーを持つ
 */
type GenerationResult =
  | { model: string; ok: true; output: GenerateQuestionsOutput; usage: LlmUsage }
  | { errors: string[]; ok: false; reason: "invalid"; usage: LlmUsage }
  | { error: LlmOutputTruncatedError; ok: false; reason: "truncated"; usage: LlmUsage }

/**
 * 解答キーを見ない検証の結果。fatalError は API キーやモデル ID の誤り
 */
type VerificationResult = {
  attentionReasons: string[]
  fatalError: unknown
  usage: LlmUsage | null
  verificationChoiceIndexes: (number | null)[]
}

const EMPTY_USAGE: LlmUsage = { cacheCreationInputTokens: 0, cacheReadInputTokens: 0, inputTokens: 0, outputTokens: 0 }

/**
 * 2 つのトークン数を項目ごとに足す
 */
const sumUsage = (left: LlmUsage, right: LlmUsage): LlmUsage => ({
  cacheCreationInputTokens: left.cacheCreationInputTokens + right.cacheCreationInputTokens,
  cacheReadInputTokens: left.cacheReadInputTokens + right.cacheReadInputTokens,
  inputTokens: left.inputTokens + right.inputTokens,
  outputTokens: left.outputTokens + right.outputTokens,
})

/**
 * 失敗を、記録とログに残す `エラーの種類: message` の文字列にする。name が Error のままならクラス名を種類にし、Error でない値は String にする
 */
const describeError = (error: unknown): string => {
  if (!(error instanceof Error)) return String(error)
  const kind = error.name === "Error" ? error.constructor.name : error.name
  return `${kind}: ${error.message}`
}

/**
 * 生成して検証し、合格した出力を返す。不合格（JSON でない出力を含む）なら不合格の理由を付けて 1 回だけ再生成し、それでも不合格なら最後の理由を返す。
 * 出力が max_tokens で切れたら再生成せずに truncated を返す。API エラー・拒否はそのまま throw する
 */
const generateValidOutput = async (
  passage: ClaimedPassage,
  input: GenerateQuestionsInput,
  deps: GenerateQuestionsDeps,
): Promise<GenerationResult> => {
  let retryErrors: string[] = []
  let usage = EMPTY_USAGE
  for (let call = 1; call <= MAX_GENERATION_CALLS; call++) {
    try {
      const response = await deps.llmClient.createStructuredMessage({
        adaptiveThinking: { effort: GENERATION_EFFORT },
        jsonSchema: GENERATE_QUESTIONS_OUTPUT_JSON_SCHEMA,
        maxTokens: GENERATION_MAX_TOKENS,
        model: input.generationModel,
        system: GENERATE_QUESTIONS_SYSTEM_PROMPT,
        userContent: buildGenerateQuestionsUserContent({
          blocks: passage.blocks,
          questionCount: calculateQuestionCount(passage.wordCount),
          retryErrors,
          title: passage.title,
          wordCount: passage.wordCount,
        }),
      })
      usage = sumUsage(usage, response.usage)
      const validation = validateGeneratedOutput(response.json, passage)
      if (validation.ok) return { model: response.model, ok: true, output: validation.output, usage }
      retryErrors = validation.errors
    } catch (error) {
      /**
       * 思考のトークンも上限に含まれるので、同じ上限ですぐに作り直しても切れやすく、費用だけが増える。一時的な失敗として次の実行に回す
       */
      if (error instanceof LlmOutputTruncatedError) return { error, ok: false, reason: "truncated", usage }
      if (!(error instanceof LlmInvalidJsonError)) throw error
      retryErrors = [error.message]
    }
    logger.info("generated output was rejected by validation", { call, errors: retryErrors, passageId: passage.id })
  }
  return { errors: retryErrors, ok: false, reason: "invalid", usage }
}

/**
 * 検証の回答が、1〜questionCount の設問番号に 1 つずつ答えているかを判定する
 */
const hasOneAnswerPerQuestion = (answers: { questionNumber: number }[], questionCount: number): boolean => {
  const questionNumbers = new Set(answers.map((answer) => answer.questionNumber))
  return (
    answers.length === questionCount &&
    questionNumbers.size === questionCount &&
    [...questionNumbers].every((questionNumber) => questionNumber >= 1 && questionNumber <= questionCount)
  )
}

/**
 * 解答キーを見ない検証をする。本文とシャッフル後の設問・選択肢だけを検証モデルに渡し、正解と食い違った設問を要確認にする。
 * API エラー・出力の不備では生成を捨てず、検証なし（verificationChoiceIndex = null）で要確認の理由を返す
 */
const verifyDraft = async (
  passage: ClaimedPassage,
  draft: GeneratedDraft,
  input: GenerateQuestionsInput,
  deps: GenerateQuestionsDeps,
): Promise<VerificationResult> => {
  /**
   * 検証できなかったときの結果（全設問の verificationChoiceIndex が null で、要確認の理由つき）を作る
   */
  const buildUnverifiedResult = (usage: LlmUsage | null, fatalError: unknown = null): VerificationResult => ({
    attentionReasons: [VERIFICATION_FAILED_REASON],
    fatalError,
    usage,
    verificationChoiceIndexes: draft.questions.map(() => null),
  })
  try {
    const response = await deps.llmClient.createStructuredMessage({
      jsonSchema: VERIFY_QUESTIONS_OUTPUT_JSON_SCHEMA,
      maxTokens: VERIFICATION_MAX_TOKENS,
      model: input.verificationModel,
      system: VERIFY_QUESTIONS_SYSTEM_PROMPT,
      userContent: buildVerifyQuestionsUserContent({
        blocks: passage.blocks,
        questions: draft.questions.map((question) => ({ choices: question.choices, prompt: question.prompt })),
        title: passage.title,
        wordCount: passage.wordCount,
      }),
    })
    const parsed = verifyQuestionsOutputSchema.safeParse(response.json)
    if (!parsed.success || !hasOneAnswerPerQuestion(parsed.data.answers, draft.questions.length)) {
      logger.warn("verification output does not answer each question once; saved without verification", {
        passageId: passage.id,
      })
      return buildUnverifiedResult(response.usage)
    }
    const mismatches = findVerificationMismatches(draft.questions, parsed.data.answers)
    return { ...mismatches, fatalError: null, usage: response.usage }
  } catch (error) {
    logger.warn("verification failed; saved without verification", { error: describeError(error), passageId: passage.id })
    return buildUnverifiedResult(null, isFatalLlmError(error) ? error : null)
  }
}

/**
 * 生成の失敗を記録し、失敗回数が上限に達したら failed、それ以外は retry_later を返す。確保が古く書けなければ stale
 */
const recordFailure = async (
  claim: PassageClaim,
  error: string,
  repo: GenerateQuestionsRepo,
): Promise<PassageOutcome> => {
  const passageStatus = await repo.passageRepository.recordGenerationFailure(claim, { error, maxAttempts: MAX_GENERATION_ATTEMPTS })
  if (passageStatus === null) return "stale"
  return passageStatus === "failed" ? "failed" : "retry_later"
}

/**
 * 1 件の本文候補から設問・和訳・用語集を生成して下書きに保存し、結果（draft・rejected・失敗など）を返す。
 * 生成 → 検証と後処理 → 解答キーを見ない検証 → 保存の順に進め、題材に不向きと判定されたら rejected にする。生成の API エラー・拒否などは throw する
 */
const generatePassageDraft = async (
  passage: ClaimedPassage,
  claim: PassageClaim,
  input: GenerateQuestionsInput,
  repo: GenerateQuestionsRepo,
  deps: GenerateQuestionsDeps,
): Promise<PassageOutcome> => {
  const generation = await generateValidOutput(passage, input, deps)
  if (!generation.ok && generation.reason === "truncated") {
    const errorDescription = describeError(generation.error)
    const outcome = await recordFailure(claim, errorDescription, repo)
    /**
     * 出力が上限で切れた（思考が長引いたか、出力が長すぎる）。output_tokens と上限を出して頻度を追えるようにする
     */
    logger.warn("passage generation failed", {
      error: errorDescription,
      generationUsage: generation.usage,
      maxTokens: GENERATION_MAX_TOKENS,
      outcome,
      outputTokens: generation.error.outputTokens,
      passageId: passage.id,
      stopReason: generation.error.stopReason,
    })
    return outcome
  }
  if (!generation.ok) {
    const outcome = await recordFailure(claim, `validation failed: ${generation.errors.join("; ")}`, repo)
    logger.warn("passage generation failed", {
      errors: generation.errors,
      generationUsage: generation.usage,
      outcome,
      passageId: passage.id,
    })
    return outcome
  }

  if (!generation.output.isSuitable) {
    const unsuitableReason = generation.output.unsuitableReason?.trim()
    const isUpdated = await repo.passageRepository.markRejectedByLlm(
      claim,
      {
        generationModel: generation.model,
        generationPromptVersion: PROMPT_VERSION,
        reason: unsuitableReason ? unsuitableReason : DEFAULT_UNSUITABLE_REASON,
      },
      input.now(),
    )
    const outcome: PassageOutcome = isUpdated ? "rejected" : "stale"
    logger.info("passage processed", {
      generationUsage: generation.usage,
      outcome,
      passageId: passage.id,
      unsuitableReason: generation.output.unsuitableReason,
    })
    return outcome
  }

  const { content, droppedGlossary } = buildDraftContent({
    blocks: passage.blocks,
    output: generation.output,
    random: input.random,
    wordCount: passage.wordCount,
  })
  const verification = await verifyDraft(passage, content, input, deps)
  const attentionReasons = [...content.attentionReasons, ...verification.attentionReasons]
  const isSaved = await repo.passageRepository.saveDraft(
    claim,
    {
      ...content,
      attentionReasons,
      generationModel: generation.model,
      generationPromptVersion: PROMPT_VERSION,
      questions: content.questions.map((question, index) => ({
        ...question,
        verificationChoiceIndex: verification.verificationChoiceIndexes[index] ?? null,
      })),
    },
    input.now(),
  )
  const outcome: PassageOutcome = isSaved ? "draft" : "stale"
  logger.info("passage processed", {
    attentionReasons,
    droppedGlossary,
    generationUsage: generation.usage,
    outcome,
    passageId: passage.id,
    verificationUsage: verification.usage,
  })
  /**
   * 検証モデルの ID の誤りなどは、下書きを保存した（生成の費用を無駄にしない）うえでタスクを止める
   */
  if (verification.fatalError) throw verification.fatalError
  return outcome
}

/**
 * 1 回の実行で取得する件数を返す。passageId の指定時は 1、それ以外は maxPassagesPerRun と、下書きの上限（maxPendingDrafts）までの残りの小さいほう。
 * 0 なら下書きが上限に達している
 */
const calculateClaimLimit = async (input: GenerateQuestionsInput, repo: GenerateQuestionsRepo): Promise<number> => {
  if (input.passageId !== undefined) return 1
  const pendingDraftCount = await repo.passageRepository.countByStatus("draft")
  return Math.max(0, Math.min(input.maxPassagesPerRun, input.maxPendingDrafts - pendingDraftCount))
}

/**
 * generate:questions の本体。collected の本文候補から設問・和訳・用語集を生成して draft にする。
 *
 * 1. 下書きの件数が上限以上なら何もせず終える（passageId の指定時は見ない）
 * 2. generating のまま 30 分以上たった行を collected に戻す
 * 3. 上限の件数まで、1 件ずつ「collected のうち生成を優先したもの → 古いものの順で 1 行を generating にしながら取る（FOR UPDATE SKIP LOCKED）→ 処理する」を繰り返す。
 *    passageId の指定で取れなければ throw
 * 4. 1 件の失敗で他の件は止めない
 */
export const generateQuestions = async (
  input: GenerateQuestionsInput,
  repo: GenerateQuestionsRepo,
  deps: GenerateQuestionsDeps,
): Promise<GenerateQuestionsResult> => {
  const runResult: GenerateQuestionsResult = {
    draftCount: 0,
    failedCount: 0,
    rejectedCount: 0,
    retryLaterCount: 0,
    skippedReason: null,
  }
  const claimLimit = await calculateClaimLimit(input, repo)
  if (claimLimit === 0) {
    logger.info("pending drafts reached the limit; generation is skipped", { maxPendingDrafts: input.maxPendingDrafts })
    return { ...runResult, skippedReason: "pending_drafts_limit" }
  }

  const releasedCount = await repo.passageRepository.releaseStaleGenerating(
    new Date(input.now().getTime() - STALE_GENERATING_MINUTES * MILLIS_PER_MINUTE),
  )
  if (releasedCount > 0) logger.warn("stale generating passages were released", { releasedCount })

  for (let claimedCount = 0; claimedCount < claimLimit; claimedCount++) {
    /**
     * まとめて取らないのは、全件に同じ generation_started_at が入り、実行が 30 分を超えたときに後半の行が別の実行に回収・再取得されて
     * LLM の費用が二重にかかるため（1 件ずつ取れば、各行の generation_started_at はその行を取った時刻になる）
     */
    const passage = await repo.passageRepository.claimNextCollected({ now: input.now(), passageId: input.passageId })
    if (!passage) {
      if (input.passageId === undefined) break
      const passageStatus = await repo.passageRepository.findStatusById(input.passageId)
      throw new Error(
        passageStatus === null
          ? `Passage not found: id=${input.passageId}`
          : `Passage is not collected: id=${input.passageId}, status=${passageStatus} (a collected passage may also be locked by another run)`,
      )
    }
    logger.info("passage claimed", { generationStartedAt: passage.generationStartedAt, passageId: passage.id })

    const claim: PassageClaim = { generationStartedAt: passage.generationStartedAt, id: passage.id }
    let outcome: PassageOutcome
    try {
      outcome = await generatePassageDraft(passage, claim, input, repo, deps)
    } catch (error) {
      /**
       * 設定の誤りで全件の失敗回数を増やさないよう、失敗を記録せずに戻して止める（まだ取っていない行はそのまま残る）。
       * 下書きを保存した後なら claim のガードで何も更新しない
       */
      if (isFatalLlmError(error)) {
        await repo.passageRepository.releaseClaim(claim)
        throw error
      }
      const errorDescription = describeError(error)
      outcome = await recordFailure(claim, errorDescription, repo)
      logger.warn("passage generation failed", { error: errorDescription, outcome, passageId: passage.id })
    }
    if (outcome === "draft") runResult.draftCount++
    if (outcome === "failed") runResult.failedCount++
    if (outcome === "rejected") runResult.rejectedCount++
    if (outcome === "retry_later") runResult.retryLaterCount++
    if (outcome === "stale") logger.warn("passage was reclaimed by another run; the result was discarded", { passageId: passage.id })
  }
  return runResult
}
