import { asc, eq, passageGlossaryEntries, passages, questions, tags } from "@repo/db"

import { DrizzlePassageRepository } from "../../src/repository/drizzle/passage-repository"
import { DrizzleTransactionRunner } from "../../src/repository/drizzle/transaction-runner"
import type {
  AdminPassageListQuery,
  DraftEditContent,
  PassageRepository,
  PublishedPassageFilter,
} from "../../src/repository/passage-repository"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"
import {
  buildWebsiteSourceValues,
  insertAttemptUser,
  insertGeneratedPassage,
  insertPassage,
  insertPassageAudio,
  insertPassageContent,
  insertPassageDocument,
  insertPassageSource,
  insertPublishedPassage,
  insertReadingAttempt,
  insertSubmittedAttempt,
} from "../fixture/passage"
import { AUDIO_TEXT_HASH, buildAudioManifest } from "../fixture/passage-audio"
import { PASSAGE_BLOCKS } from "../fixture/passage-content"

const passageRepository = new DrizzlePassageRepository(testDb)
const transactionRunner = new DrizzleTransactionRunner(testDb)

type GlossaryRow = typeof passageGlossaryEntries.$inferSelect
type QuestionRow = typeof questions.$inferSelect

/**
 * ISO 8601 の文字列を Date にする
 */
const parseIsoDate = (iso: string): Date => new Date(iso)

/**
 * passages テーブルの行を、repository を通さずにそのまま読む。無ければ undefined
 */
const selectPassage = async (id: number) => {
  const [row] = await testDb.select().from(passages).where(eq(passages.id, id))
  return row
}

/**
 * 問題の設問の行を、repository を通さずに order_index の順に読む
 */
const selectQuestions = async (passageId: number) =>
  testDb.select().from(questions).where(eq(questions.passageId, passageId)).orderBy(asc(questions.orderIndex))

/**
 * 問題の用語集の行を、repository を通さずに block_index → start_offset の順に読む
 */
const selectGlossary = async (passageId: number) =>
  testDb
    .select()
    .from(passageGlossaryEntries)
    .where(eq(passageGlossaryEntries.passageId, passageId))
    .orderBy(asc(passageGlossaryEntries.blockIndex), asc(passageGlossaryEntries.startOffset))

/**
 * 保存済みの用語集・設問の行から、同じ内容（id 付き）で置き換える下書きの内容（DraftEditContent）を作る。
 * 本文・難易度・制限時間・タイトルは固定の値にする
 */
const buildUnchangedContent = (glossary: GlossaryRow[], questionRows: QuestionRow[]): DraftEditContent => ({
  blocks: PASSAGE_BLOCKS,
  difficulty: 2,
  glossary: glossary.map((entry) => ({
    id: entry.id,
    blockIndex: entry.blockIndex,
    endOffset: entry.endOffset,
    lemma: entry.lemma,
    meaningJa: entry.meaningJa,
    noteJa: entry.noteJa,
    partOfSpeech: entry.partOfSpeech,
    startOffset: entry.startOffset,
    surface: entry.surface,
  })),
  questions: questionRows.map((question) => ({
    id: question.id,
    choices: question.choices,
    choicesJa: question.choicesJa,
    correctChoiceIndex: question.correctChoiceIndex,
    evidenceBlockIndex: question.evidenceBlockIndex,
    evidenceQuote: question.evidenceQuote,
    explanationJa: question.explanationJa,
    orderIndex: question.orderIndex,
    prompt: question.prompt,
    promptJa: question.promptJa,
    targetGlossaryIndex: question.targetGlossaryEntryId === null
      ? null
      : glossary.findIndex((entry) => entry.id === question.targetGlossaryEntryId),
    type: question.type,
  })),
  timeLimitSeconds: 180,
  title: "Synchronizing with Effects",
})

/**
 * admin の問題一覧を cursor をたどって最後まで読み、ページごとの問題の id の並びを返す
 */
const readAllPages = async (
  passageRepository: PassageRepository,
  query: Omit<AdminPassageListQuery, "cursor">,
): Promise<number[][]> => {
  const pages: number[][] = []
  let cursor: AdminPassageListQuery["cursor"] = null
  for (;;) {
    const rows = await passageRepository.findAdminList({ ...query, cursor })
    /**
     * 各ページは limit + 1 件まで返るので、limit 件だけ使って次の cursor を作る
     */
    const page = rows.slice(0, query.limit)
    pages.push(page.map((row) => row.passage.id))
    const lastItem = page[page.length - 1]
    if (rows.length <= query.limit || !lastItem) return pages
    cursor = { id: lastItem.passage.id, needsAttention: lastItem.passage.needsAttention, updatedAt: lastItem.passage.updatedAt }
  }
}

const NO_FILTER: PublishedPassageFilter = { difficulties: [], tags: [], unattemptedByUserId: null }

/**
 * 公開中の問題 3 件（ソース・種別・タグ・難易度・公開日時がすべて違う）と、下書き・却下を 1 件ずつ入れ、公開中の問題とそのソースを返す
 *
 * - react：React 公式ドキュメント（GitHub・docs・react / frontend）、難易度 1、10/10 公開、設問 3 問
 * - rust：Rust RFCs（GitHub・github・rust）、難易度 3、10/11 公開
 * - go：Go 公式ドキュメント（サイト・docs・go）、難易度 2、10/12 公開
 */
const insertPublishedSet = async () => {
  const reactSource = await insertPassageSource({ tags: ["react", "frontend"] })
  const rustSource = await insertPassageSource({
    kind: "github",
    licenseSpdx: "Apache-2.0",
    licenseUrl: "https://github.com/rust-lang/rfcs/blob/master/LICENSE-APACHE",
    name: "Rust RFCs",
    publicUrlStripPrefix: null,
    publicUrlTemplate: null,
    tags: ["rust"],
  })
  const goSource = await insertPassageSource(buildWebsiteSourceValues())
  const draftOnlySource = await insertPassageSource({ tags: ["kubernetes"] })
  const reactDocument = await insertPassageDocument(reactSource.id)
  const rustDocument = await insertPassageDocument(rustSource.id, "text/2094-nll.md")
  const goDocument = await insertPassageDocument(goSource.id, "/doc/effective_go")
  const draftOnlyDocument = await insertPassageDocument(draftOnlySource.id)

  const react = await insertPublishedPassage(reactDocument.id, { difficulty: 1, publishedAt: parseIsoDate("2026-10-10T00:00:00.000Z") })
  await insertPassageContent(react.id)
  const rust = await insertPublishedPassage(rustDocument.id, {
    difficulty: 3,
    publishedAt: parseIsoDate("2026-10-11T00:00:00.000Z"),
    sourcePath: "text/2094-nll.md",
  })
  const go = await insertPublishedPassage(goDocument.id, {
    difficulty: 2,
    publishedAt: parseIsoDate("2026-10-12T00:00:00.000Z"),
    sourceCommitSha: null,
    sourcePath: "/doc/effective_go",
  })
  await insertPassage(reactDocument.id, { status: "draft" })
  await insertPassage(rustDocument.id, { rejectReason: "題材に不向き", status: "rejected" })
  await insertPassage(draftOnlyDocument.id, { status: "draft" })
  return { go, goSource, react, reactSource, rust, rustSource }
}

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("PassageRepository", () => {
  describe("findAdminDetail", () => {
    describe("正常系", () => {
      it("問題・ソース・用語集（位置の順）・設問（order_index の順）・挑戦の件数を返す", async () => {
        const { glossary, passage, questions: questionRows, source } = await insertGeneratedPassage({ needsAttention: true })
        await insertReadingAttempt(passage.id)

        const detail = await passageRepository.findAdminDetail(passage.id)

        expect(detail).toEqual({
          attemptCount: 1,
          audio: null,
          glossary: glossary.map((entry) => ({ ...entry })),
          passage: {
            ...passage,
            attentionReasons: [],
            blocks: PASSAGE_BLOCKS,
          },
          questions: questionRows.map((question) => ({ ...question })),
          source: { id: source.id, name: "React 公式ドキュメント" },
        })
        expect(detail?.glossary.map((entry) => entry.surface)).toEqual(["stay in sync with", "escape hatch", "opt out of"])
        expect(detail?.questions.map((question) => question.orderIndex)).toEqual([0, 1, 2])
      })

      it("読み上げの音声の行があれば audio に返す（マニフェストも読める）", async () => {
        const { passage } = await insertGeneratedPassage({ publishedAt: parseIsoDate("2026-10-12T03:00:00.000Z"), status: "published" })
        const audio = await insertPassageAudio(passage.id, {
          attemptCount: 3,
          lastError: "ServiceFailureException: Polly is unavailable",
          status: "failed",
        })

        const detail = await passageRepository.findAdminDetail(passage.id)

        expect(detail?.audio).toEqual({
          id: audio.id,
          attemptCount: 3,
          billedCharacters: 4800,
          generatedAt: parseIsoDate("2026-10-12T04:00:00.000Z"),
          generationStartedAt: null,
          lastError: "ServiceFailureException: Polly is unavailable",
          manifest: buildAudioManifest(passage.id),
          passageId: passage.id,
          regenerateRequestedAt: null,
          status: "failed",
          textHash: AUDIO_TEXT_HASH,
          voiceId: "Joanna",
          createdAt: audio.createdAt,
          updatedAt: audio.updatedAt,
        })
      })
    })

    describe("異常系", () => {
      it("存在しなければ null を返す", async () => {
        expect(await passageRepository.findAdminDetail(999)).toBeNull()
      })
    })
  })

  describe("findAdminList", () => {
    describe("正常系", () => {
      it("draft は「要確認 → 更新が古い順（同時刻は id の昇順）」、limit + 1 件まで返す", async () => {
        const source = await insertPassageSource()
        const document = await insertPassageDocument(source.id)
        const newerAttention = await insertPassage(document.id, { needsAttention: true, updatedAt: parseIsoDate("2026-10-12T03:00:00.000Z") })
        const old = await insertPassage(document.id, { updatedAt: parseIsoDate("2026-10-10T03:00:00.000Z") })
        const olderAttention = await insertPassage(document.id, { needsAttention: true, updatedAt: parseIsoDate("2026-10-11T03:00:00.000Z") })
        const sameTimeFirst = await insertPassage(document.id, { updatedAt: parseIsoDate("2026-10-11T03:00:00.000Z") })
        const sameTimeSecond = await insertPassage(document.id, { updatedAt: parseIsoDate("2026-10-11T03:00:00.000Z") })
        await insertPassage(document.id, { status: "published", updatedAt: parseIsoDate("2026-10-09T03:00:00.000Z") })

        const rows = await passageRepository.findAdminList({ cursor: null, limit: 10, status: "draft" })

        expect(rows.map((row) => row.passage.id)).toEqual([
          olderAttention.id,
          newerAttention.id,
          old.id,
          sameTimeFirst.id,
          sameTimeSecond.id,
        ])
        expect(await passageRepository.findAdminList({ cursor: null, limit: 2, status: "draft" })).toHaveLength(3)
      })

      it("draft 以外は「更新が新しい順（同時刻は id の降順）」", async () => {
        const source = await insertPassageSource()
        const document = await insertPassageDocument(source.id)
        const oldest = await insertPassage(document.id, { status: "published", updatedAt: parseIsoDate("2026-10-10T03:00:00.000Z") })
        const newest = await insertPassage(document.id, { needsAttention: true, status: "published", updatedAt: parseIsoDate("2026-10-12T03:00:00.000Z") })
        const sameTimeFirst = await insertPassage(document.id, { status: "published", updatedAt: parseIsoDate("2026-10-11T03:00:00.000Z") })
        const sameTimeSecond = await insertPassage(document.id, { status: "published", updatedAt: parseIsoDate("2026-10-11T03:00:00.000Z") })

        const rows = await passageRepository.findAdminList({ cursor: null, limit: 10, status: "published" })

        expect(rows.map((row) => row.passage.id)).toEqual([newest.id, sameTimeSecond.id, sameTimeFirst.id, oldest.id])
      })

      it.each([
        ["draft", "draft" as const],
        ["published", "published" as const],
      ])("%s を cursor でたどると、2 ページ目以降が重複・欠落なく続く", async (_label, status) => {
        const source = await insertPassageSource()
        const document = await insertPassageDocument(source.id)
        const times = ["2026-10-10", "2026-10-11", "2026-10-11", "2026-10-12", "2026-10-12"]
        for (const [index, day] of times.entries()) {
          await insertPassage(document.id, { needsAttention: index % 2 === 0, status, updatedAt: parseIsoDate(`${day}T03:00:00.000Z`) })
        }
        const allPassageIds = (await passageRepository.findAdminList({ cursor: null, limit: 10, status })).map((row) => row.passage.id)

        const pages = await readAllPages(passageRepository, { limit: 2, status })

        expect(pages.map((page) => page.length)).toEqual([2, 2, 1])
        expect(pages.flat()).toEqual(allPassageIds)
        expect(new Set(pages.flat()).size).toBe(5)
      })

      it("source_id と needs_attention で絞り込める", async () => {
        const react = await insertPassageSource()
        const go = await insertPassageSource({ name: "Go 公式ドキュメント" })
        const reactDocument = await insertPassageDocument(react.id)
        const goDocument = await insertPassageDocument(go.id, "doc/effective_go.md")
        const reactAttention = await insertPassage(reactDocument.id, { needsAttention: true })
        const reactPlain = await insertPassage(reactDocument.id)
        const goAttention = await insertPassage(goDocument.id, { needsAttention: true })

        const bySource = await passageRepository.findAdminList({ cursor: null, limit: 10, sourceId: go.id, status: "draft" })
        const byAttention = await passageRepository.findAdminList({ cursor: null, limit: 10, needsAttention: false, status: "draft" })
        const byBoth = await passageRepository.findAdminList({
          cursor: null,
          limit: 10,
          needsAttention: true,
          sourceId: react.id,
          status: "draft",
        })

        expect(bySource.map((row) => [row.passage.id, row.source])).toEqual([[goAttention.id, { id: go.id, name: "Go 公式ドキュメント" }]])
        expect(byAttention.map((row) => row.passage.id)).toEqual([reactPlain.id])
        expect(byBoth.map((row) => row.passage.id)).toEqual([reactAttention.id])
      })

      it("attemptCount（状態を問わない挑戦の件数）と questionCount を数える", async () => {
        const { document, passage } = await insertGeneratedPassage()
        await insertReadingAttempt(passage.id)
        await insertReadingAttempt(passage.id)
        const empty = await insertPassage(document.id)

        const rows = await passageRepository.findAdminList({ cursor: null, limit: 10, status: "draft" })

        expect(rows.map(({ attemptCount, passage: { id }, questionCount }) => ({ attemptCount, id, questionCount }))).toEqual([
          { attemptCount: 2, id: passage.id, questionCount: 3 },
          { attemptCount: 0, id: empty.id, questionCount: 0 },
        ])
      })
    })
  })

  describe("countByStatus", () => {
    describe("正常系", () => {
      it("絞り込みなしの全体の件数を、行の無い状態は 0 で埋めて返す", async () => {
        const source = await insertPassageSource()
        const document = await insertPassageDocument(source.id)
        await insertPassage(document.id)
        await insertPassage(document.id, { needsAttention: true })
        await insertPassage(document.id, { status: "published" })

        expect(await passageRepository.countByStatus()).toEqual({
          collected: 0,
          draft: 2,
          failed: 0,
          generating: 0,
          published: 1,
          rejected: 0,
        })
      })

      it("問題が 1 件も無ければすべて 0 を返す", async () => {
        expect(await passageRepository.countByStatus()).toEqual({
          collected: 0,
          draft: 0,
          failed: 0,
          generating: 0,
          published: 0,
          rejected: 0,
        })
      })
    })
  })

  describe("transitionStatus", () => {
    describe("正常系", () => {
      it("状態が from にあれば遷移し、渡した列だけを書く", async () => {
        const { passage } = await insertGeneratedPassage()
        const now = parseIsoDate("2026-10-13T09:00:00.000Z")

        expect(await passageRepository.transitionStatus(passage.id, { from: ["draft"], publishedAt: now, reviewedAt: now, to: "published" })).toBe(true)
        expect(await selectPassage(passage.id)).toMatchObject({ publishedAt: now, rejectReason: null, reviewedAt: now, status: "published" })

        expect(await passageRepository.transitionStatus(passage.id, { from: ["published"], to: "draft" })).toBe(true)
        expect(await selectPassage(passage.id)).toMatchObject({ publishedAt: now, reviewedAt: now, status: "draft" })
      })

      it("tx を渡すとそのトランザクションで書き、ロールバックすると戻らない（公開と音声の再試行を 1 つのトランザクションにするため）", async () => {
        const { passage } = await insertGeneratedPassage()
        const now = parseIsoDate("2026-10-13T09:00:00.000Z")

        await expect(transactionRunner.run(async (tx) => {
          expect(await passageRepository.transitionStatus(passage.id, { from: ["draft"], publishedAt: now, to: "published" }, tx)).toBe(true)
          throw new Error("rollback")
        })).rejects.toThrow("rollback")

        expect(await selectPassage(passage.id)).toMatchObject({ publishedAt: null, status: "draft" })
      })
    })

    describe("異常系", () => {
      it("状態が from に無ければ false を返し、何も変えない", async () => {
        const { passage } = await insertGeneratedPassage({ status: "published" })

        expect(await passageRepository.transitionStatus(passage.id, { from: ["draft"], rejectReason: "不向き", to: "rejected" })).toBe(false)
        expect(await selectPassage(passage.id)).toMatchObject({ rejectReason: null, status: "published" })
      })
    })
  })

  describe("updateDraftContent", () => {
    describe("正常系", () => {
      it("passages の列を書き、設問の並べ替え（Q1 と Q2 の入れ替え）が unique 違反にならない", async () => {
        const { glossary, passage, questions: questionRows } = await insertGeneratedPassage()
        const content = buildUnchangedContent(glossary, questionRows)
        const [first, second, third] = content.questions
        const blocks = PASSAGE_BLOCKS.map((block, index) => (index === 2 ? { ...block, translationJa: "直した和訳" } : block))

        const updated = await passageRepository.updateDraftContent(passage.id, {
          ...content,
          blocks,
          difficulty: 3,
          questions: [{ ...second, orderIndex: 0 }, { ...first, orderIndex: 1 }, third],
          timeLimitSeconds: 240,
          title: "Effects",
        })

        expect(updated).toBe(true)
        expect(await selectPassage(passage.id)).toMatchObject({ blocks, difficulty: 3, timeLimitSeconds: 240, title: "Effects" })
        expect((await selectQuestions(passage.id)).map(({ id, orderIndex }) => ({ id, orderIndex }))).toEqual([
          { id: questionRows[1].id, orderIndex: 0 },
          { id: questionRows[0].id, orderIndex: 1 },
          { id: questionRows[2].id, orderIndex: 2 },
        ])
      })

      it("リクエストに無い設問・用語集を消し、新規の設問を足す（既存の verification_choice_index は残す）", async () => {
        const { glossary, passage, questions: questionRows } = await insertGeneratedPassage()
        const content = buildUnchangedContent(glossary, questionRows)
        const [first, second] = content.questions

        const updated = await passageRepository.updateDraftContent(passage.id, {
          ...content,
          glossary: content.glossary.slice(0, 2),
          questions: [
            { ...first, prompt: "What is this passage about?" },
            { ...second, id: null, orderIndex: 1, prompt: "A new question" },
            { ...second, orderIndex: 2 },
          ],
        })

        expect(updated).toBe(true)
        const rows = await selectQuestions(passage.id)
        expect(rows).toHaveLength(3)
        expect(rows[0]).toMatchObject({ id: questionRows[0].id, orderIndex: 0, prompt: "What is this passage about?", verificationChoiceIndex: 1 })
        expect(rows[1]).toMatchObject({ orderIndex: 1, prompt: "A new question", verificationChoiceIndex: null })
        expect(rows[1].id).not.toBe(questionRows[1].id)
        expect(rows[2]).toMatchObject({ id: questionRows[1].id, orderIndex: 2 })
        expect(rows.map((row) => row.id)).not.toContain(questionRows[2].id)
        expect((await selectGlossary(passage.id)).map((entry) => entry.id)).toEqual([glossary[0].id, glossary[1].id])
      })

      it("新規の用語集を対象にした設問を紐づけ、既存の用語集の位置と意味を書き換える", async () => {
        const { glossary, passage, questions: questionRows } = await insertGeneratedPassage()
        const content = buildUnchangedContent(glossary, questionRows)
        const [first, second, third] = content.questions

        const updated = await passageRepository.updateDraftContent(passage.id, {
          ...content,
          glossary: [
            { ...content.glossary[0], meaningJa: "同期し続ける" },
            content.glossary[1],
            content.glossary[2],
            {
              id: null,
              blockIndex: 2,
              endOffset: 90,
              lemma: "event handler",
              meaningJa: "イベントハンドラ",
              noteJa: null,
              partOfSpeech: "名詞",
              startOffset: 77,
              surface: "event handler",
            },
          ],
          questions: [first, second, { ...third, targetGlossaryIndex: 3 }],
        })

        expect(updated).toBe(true)
        const savedGlossary = await selectGlossary(passage.id)
        const added = savedGlossary.find((entry) => entry.surface === "event handler")
        expect(added).toMatchObject({ blockIndex: 2, endOffset: 90, lemma: "event handler", startOffset: 77 })
        expect(savedGlossary.find((entry) => entry.id === glossary[0].id)).toMatchObject({ meaningJa: "同期し続ける" })
        expect((await selectQuestions(passage.id))[2]).toMatchObject({ id: questionRows[2].id, targetGlossaryEntryId: added?.id })
      })
    })

    describe("異常系", () => {
      it("draft でなければ false を返し、何も変えない", async () => {
        const { glossary, passage, questions: questionRows } = await insertGeneratedPassage({ status: "published" })
        const content = buildUnchangedContent(glossary, questionRows)

        const updated = await passageRepository.updateDraftContent(passage.id, { ...content, questions: [], title: "Changed" })

        expect(updated).toBe(false)
        expect(await selectPassage(passage.id)).toMatchObject({ status: "published", title: "Synchronizing with Effects" })
        expect(await selectQuestions(passage.id)).toHaveLength(3)
      })
    })
  })

  describe("resetForRegeneration", () => {
    describe("正常系", () => {
      it("設問・用語集を消し、和訳と生成の記録を空にして collected に戻す（英文とタイトル・生成の優先は残す）", async () => {
        const { passage } = await insertGeneratedPassage({
          attentionReasons: ["Q3：検証モデルは A を選択（正解は B）"],
          generationAttemptCount: 2,
          generationError: "timeout",
          generationPrioritizedAt: parseIsoDate("2026-10-12T01:00:00.000Z"),
          generationStartedAt: parseIsoDate("2026-10-12T02:59:00.000Z"),
          needsAttention: true,
          rejectReason: "不向き",
          reviewedAt: parseIsoDate("2026-10-12T05:00:00.000Z"),
          status: "rejected",
        })

        expect(await passageRepository.resetForRegeneration(passage.id, ["draft", "rejected", "failed"])).toBe(true)
        expect(await selectPassage(passage.id)).toMatchObject({
          attentionReasons: [],
          blocks: PASSAGE_BLOCKS.map(({ translationJa: _translationJa, ...block }) => block),
          difficulty: null,
          generatedAt: null,
          generationAttemptCount: 0,
          generationError: null,
          generationModel: null,
          generationPrioritizedAt: parseIsoDate("2026-10-12T01:00:00.000Z"),
          generationPromptVersion: null,
          generationStartedAt: null,
          needsAttention: false,
          rejectReason: null,
          reviewedAt: null,
          status: "collected",
          timeLimitSeconds: null,
          title: "Synchronizing with Effects",
        })
        expect((await selectPassage(passage.id)).blocks.every((block) => !("translationJa" in block))).toBe(true)
        expect(await selectQuestions(passage.id)).toEqual([])
        expect(await selectGlossary(passage.id)).toEqual([])
      })
    })

    describe("異常系", () => {
      it("状態が from に無ければ false を返し、何も消さない", async () => {
        const { passage } = await insertGeneratedPassage({ status: "published" })

        expect(await passageRepository.resetForRegeneration(passage.id, ["draft", "rejected", "failed"])).toBe(false)
        expect(await selectPassage(passage.id)).toMatchObject({ status: "published" })
        expect(await selectQuestions(passage.id)).toHaveLength(3)
      })

      it("挑戦が 1 件でもあれば false を返し、何も消さない", async () => {
        const source = await insertPassageSource()
        const document = await insertPassageDocument(source.id)
        const passage = await insertPassage(document.id)
        await insertPassageContent(passage.id)
        await insertReadingAttempt(passage.id)

        expect(await passageRepository.resetForRegeneration(passage.id, ["draft"])).toBe(false)
        expect(await selectPassage(passage.id)).toMatchObject({ status: "draft" })
        expect(await selectGlossary(passage.id)).toHaveLength(3)
      })
    })
  })

  describe("findPublishedIds", () => {
    describe("正常系", () => {
      it("絞り込みに当てはまる公開中の問題の id を昇順に返す（下書き・却下は含めない）", async () => {
        const { go, react, rust } = await insertPublishedSet()

        expect(await passageRepository.findPublishedIds(NO_FILTER)).toEqual([react.id, rust.id, go.id])
        expect(await passageRepository.findPublishedIds({ ...NO_FILTER, difficulties: [1, 2] })).toEqual([react.id, go.id])
      })
    })

    describe("異常系", () => {
      it("当てはまる問題が無ければ空の配列を返す", async () => {
        await insertPublishedSet()

        expect(await passageRepository.findPublishedIds({ ...NO_FILTER, tags: ["kubernetes"] })).toEqual([])
      })
    })
  })

  describe("findPublishedPage", () => {
    describe("正常系", () => {
      it("公開中の問題だけを公開日時の新しい順に返し、ソース（取得方法ごとの列）と設問数を付ける", async () => {
        const { go, goSource, react, reactSource, rust } = await insertPublishedSet()

        const rows = await passageRepository.findPublishedPage(NO_FILTER, { cursor: null, limit: 10, sort: "newest" })

        expect(rows.map((row) => row.passage.id)).toEqual([go.id, rust.id, react.id])
        expect(rows[0]).toEqual({
          passage: {
            id: go.id,
            difficulty: 2,
            publishedAt: parseIsoDate("2026-10-12T00:00:00.000Z"),
            sourceCommitSha: null,
            sourcePath: "/doc/effective_go",
            sourceRetrievedAt: parseIsoDate("2026-10-10T03:00:00.000Z"),
            timeLimitSeconds: 180,
            title: "Synchronizing with Effects",
            wordCount: 60,
          },
          questionCount: 0,
          source: {
            fetchType: "website",
            kind: "docs",
            licenseSpdx: "BSD-3-Clause",
            licenseUrl: "https://go.dev/LICENSE",
            name: "Go 公式ドキュメント",
            siteUrl: goSource.siteUrl,
            tags: ["go"],
          },
        })
        expect(rows[2]).toEqual({
          passage: expect.objectContaining({ id: react.id, difficulty: 1, sourceCommitSha: "3f9c2a1b4d5e6f708192a3b4c5d6e7f809102a3b" }),
          questionCount: 3,
          source: {
            branch: "main",
            fetchType: "github_repository",
            kind: "docs",
            licenseSpdx: "CC-BY-4.0",
            licenseUrl: "https://github.com/reactjs/react.dev/blob/main/LICENSE-DOCS.md",
            name: "React 公式ドキュメント",
            publicUrlStripPrefix: "src/content/",
            publicUrlTemplate: "https://react.dev/{path}",
            repository: reactSource.repository,
            tags: ["frontend", "react"],
          },
        })
      })

      it.each([
        ["tags（どれかに当てはまる）", { tags: ["go", "rust"] }, ["go", "rust"]],
        ["tags（ソースの 2 つ目のタグ）", { tags: ["frontend"] }, ["react"]],
        ["difficulties（どれかに当てはまる）", { difficulties: [1, 3] as (1 | 3)[] }, ["rust", "react"]],
        ["difficulties と tags の組み合わせ", { difficulties: [3] as (1 | 3)[], tags: ["react", "rust"] }, ["rust"]],
        ["当てはまらない tags", { tags: ["kubernetes"] }, []],
      ])("%sで絞り込める", async (_label, filter, expected) => {
        const publishedSet = await insertPublishedSet()
        const idByName: Record<string, number> = { go: publishedSet.go.id, react: publishedSet.react.id, rust: publishedSet.rust.id }

        const rows = await passageRepository.findPublishedPage({ ...NO_FILTER, ...filter }, { cursor: null, limit: 10, sort: "newest" })

        expect(rows.map((row) => row.passage.id)).toEqual(expected.map((name) => idByName[name]))
      })

      it("source.tags はソースのタグの名前を lower(name) の順で返す", async () => {
        const source = await insertPassageSource({ tags: ["react", "TypeScript", "Frontend"] })
        await insertPublishedPassage((await insertPassageDocument(source.id)).id)

        const [row] = await passageRepository.findPublishedPage(NO_FILTER, { cursor: null, limit: 10, sort: "newest" })

        expect(row?.source.tags).toEqual(["Frontend", "react", "TypeScript"])
      })

      it("unattemptedByUserId を指定すると、そのユーザーが提出済みの問題だけを除く（挑戦中・期限切れ・他人の提出は除かない）", async () => {
        const { go, react, rust } = await insertPublishedSet()
        const user = await insertAttemptUser()
        const otherUser = await insertAttemptUser()
        await insertSubmittedAttempt(rust.id, user.id, 2)
        await insertReadingAttempt(react.id, { userId: user.id })
        await insertReadingAttempt(go.id, { startedAt: parseIsoDate("2026-10-01T00:00:00.000Z"), status: "expired", userId: user.id })
        await insertSubmittedAttempt(go.id, otherUser.id, 3)

        const rows = await passageRepository.findPublishedPage(
          { ...NO_FILTER, unattemptedByUserId: user.id },
          { cursor: null, limit: 10, sort: "newest" },
        )

        expect(rows.map((row) => row.passage.id)).toEqual([go.id, react.id])
      })

      it("limit 件まで返し、cursor の行より後ろ（公開日時が同じなら id の小さい方）から続きを返す", async () => {
        const source = await insertPassageSource()
        const document = await insertPassageDocument(source.id)
        const sameTime = parseIsoDate("2026-10-12T00:00:00.000Z")
        const first = await insertPublishedPassage(document.id, { publishedAt: sameTime })
        const second = await insertPublishedPassage(document.id, { publishedAt: sameTime })
        const oldest = await insertPublishedPassage(document.id, { publishedAt: parseIsoDate("2026-10-11T00:00:00.000Z") })

        const page1 = await passageRepository.findPublishedPage(NO_FILTER, { cursor: null, limit: 2, sort: "newest" })
        const page2 = await passageRepository.findPublishedPage(NO_FILTER, {
          cursor: page1[0].passage,
          limit: 2,
          sort: "newest",
        })

        expect(page1.map((row) => row.passage.id)).toEqual([second.id, first.id])
        expect(page2.map((row) => row.passage.id)).toEqual([first.id, oldest.id])
      })

      /**
       * 並べ替えのキーでない方の列を逆の大小にして、そちらで並べていないことも確かめる
       */
      const SORT_KEY_VALUES = {
        easiest: { large: { difficulty: 2, wordCount: 100 }, small: { difficulty: 1, wordCount: 200 } },
        shortest: { large: { difficulty: 1, wordCount: 200 }, small: { difficulty: 2, wordCount: 100 } },
      } as const

      it.each(["easiest", "shortest"] as const)(
        "%s はキーの小さい順、同じキーの中は新しい順に並べ、cursor の行より後ろ（同じキーの中・キーの境目）から続きを返す",
        async (sort) => {
          const source = await insertPassageSource()
          const document = await insertPassageDocument(source.id)
          const { large, small } = SORT_KEY_VALUES[sort]
          const olderSmall = await insertPublishedPassage(document.id, { ...small, publishedAt: parseIsoDate("2026-10-10T00:00:00.000Z") })
          const olderLarge = await insertPublishedPassage(document.id, { ...large, publishedAt: parseIsoDate("2026-10-11T00:00:00.000Z") })
          const newerSmall = await insertPublishedPassage(document.id, { ...small, publishedAt: parseIsoDate("2026-10-12T00:00:00.000Z") })
          const newerLarge = await insertPublishedPassage(document.id, { ...large, publishedAt: parseIsoDate("2026-10-12T00:00:00.000Z") })

          const page1 = await passageRepository.findPublishedPage(NO_FILTER, { cursor: null, limit: 3, sort })
          const afterSameKey = await passageRepository.findPublishedPage(NO_FILTER, { cursor: page1[0].passage, limit: 2, sort })
          const afterKeyBoundary = await passageRepository.findPublishedPage(NO_FILTER, { cursor: page1[1].passage, limit: 2, sort })

          expect(page1.map((row) => row.passage.id)).toEqual([newerSmall.id, olderSmall.id, newerLarge.id])
          expect(afterSameKey.map((row) => row.passage.id)).toEqual([olderSmall.id, newerLarge.id])
          expect(afterKeyBoundary.map((row) => row.passage.id)).toEqual([newerLarge.id, olderLarge.id])
        },
      )
    })

    describe("異常系", () => {
      it("tags の絞り込みは名前の完全一致で、大文字・小文字だけが違うタグには当てはまらない", async () => {
        const source = await insertPassageSource({ tags: ["React"] })
        await insertPublishedPassage((await insertPassageDocument(source.id)).id)

        expect(await passageRepository.findPublishedPage({ ...NO_FILTER, tags: ["react"] }, { cursor: null, limit: 10, sort: "newest" })).toEqual([])
        expect(await passageRepository.countPublished({ ...NO_FILTER, tags: ["react"] })).toBe(0)
        expect(await passageRepository.findRandomPublishedId({ ...NO_FILTER, tags: ["react"] })).toBeNull()
      })
    })
  })

  describe("countPublished", () => {
    describe("正常系", () => {
      it("絞り込みに当てはまる公開中の問題の件数を返す（下書き・却下は数えない）", async () => {
        const { rust } = await insertPublishedSet()
        const user = await insertAttemptUser()
        await insertSubmittedAttempt(rust.id, user.id, 2)

        expect(await passageRepository.countPublished(NO_FILTER)).toBe(3)
        expect(await passageRepository.countPublished({ ...NO_FILTER, tags: ["rust", "react"] })).toBe(2)
        expect(await passageRepository.countPublished({ ...NO_FILTER, unattemptedByUserId: user.id })).toBe(2)
        expect(await passageRepository.countPublished({ ...NO_FILTER, difficulties: [2], tags: ["rust"] })).toBe(0)
      })
    })
  })

  describe("findIncompletePublishedIds", () => {
    describe("正常系", () => {
      it("状態は公開中なのに公開日時・難易度・制限時間のどれかが NULL の問題の id を、id の昇順に limit 件まで返す", async () => {
        await insertPublishedSet()
        const source = await insertPassageSource()
        const document = await insertPassageDocument(source.id)
        const noPublishedAt = await insertPassage(document.id, { publishedAt: null, status: "published" })
        const noDifficulty = await insertPublishedPassage(document.id, { difficulty: null })
        const noTimeLimit = await insertPublishedPassage(document.id, { timeLimitSeconds: null })
        await insertPassage(document.id, { difficulty: null, status: "draft" })

        expect(await passageRepository.findIncompletePublishedIds(10)).toEqual([noPublishedAt.id, noDifficulty.id, noTimeLimit.id])
        expect(await passageRepository.findIncompletePublishedIds(2)).toEqual([noPublishedAt.id, noDifficulty.id])
      })
    })

    describe("異常系", () => {
      it("公開中の問題がそろっていれば空配列を返す", async () => {
        await insertPublishedSet()

        expect(await passageRepository.findIncompletePublishedIds(10)).toEqual([])
      })
    })
  })

  describe("公開中なら必ずある列が NULL の公開中の行", () => {
    describe("異常系", () => {
      it("一覧・件数・タグ・詳細・ランダムのどれでも公開中として扱わず、throw しない", async () => {
        const { go, react, rust } = await insertPublishedSet()
        const source = await insertPassageSource({ tags: ["incomplete-only"] })
        const document = await insertPassageDocument(source.id)
        const noPublishedAt = await insertPassage(document.id, { publishedAt: null, status: "published" })
        const noDifficulty = await insertPublishedPassage(document.id, { difficulty: null })
        const noTimeLimit = await insertPublishedPassage(document.id, { timeLimitSeconds: null })

        const page = await passageRepository.findPublishedPage(NO_FILTER, { cursor: null, limit: 10, sort: "newest" })

        expect(page.map((row) => row.passage.id)).toEqual([go.id, rust.id, react.id])
        expect(await passageRepository.countPublished(NO_FILTER)).toBe(3)
        expect(await passageRepository.findPublishedTags()).not.toContain("incomplete-only")
        expect(await passageRepository.findPublishedById(noPublishedAt.id)).toBeNull()
        expect(await passageRepository.findPublishedById(noDifficulty.id)).toBeNull()
        expect(await passageRepository.findPublishedById(noTimeLimit.id)).toBeNull()
        expect(await passageRepository.findRandomPublishedId({ ...NO_FILTER, tags: ["incomplete-only"] })).toBeNull()
      })
    })
  })

  describe("findPublishedById", () => {
    describe("正常系", () => {
      it("公開中の問題の概要を返す", async () => {
        const { rust, rustSource } = await insertPublishedSet()

        const summary = await passageRepository.findPublishedById(rust.id)

        expect(summary).toEqual({
          passage: {
            id: rust.id,
            difficulty: 3,
            publishedAt: parseIsoDate("2026-10-11T00:00:00.000Z"),
            sourceCommitSha: "3f9c2a1b4d5e6f708192a3b4c5d6e7f809102a3b",
            sourcePath: "text/2094-nll.md",
            sourceRetrievedAt: parseIsoDate("2026-10-10T03:00:00.000Z"),
            timeLimitSeconds: 180,
            title: "Synchronizing with Effects",
            wordCount: 60,
          },
          questionCount: 0,
          source: {
            branch: "main",
            fetchType: "github_repository",
            kind: "github",
            licenseSpdx: "Apache-2.0",
            licenseUrl: "https://github.com/rust-lang/rfcs/blob/master/LICENSE-APACHE",
            name: "Rust RFCs",
            publicUrlStripPrefix: null,
            publicUrlTemplate: null,
            repository: rustSource.repository,
            tags: ["rust"],
          },
        })
      })
    })

    describe("異常系", () => {
      it.each([
        ["draft"],
        ["rejected"],
        ["collected"],
      ] as const)("%s なら null を返す", async (status) => {
        const { document } = await insertGeneratedPassage()
        const passage = await insertPassage(document.id, { status })

        expect(await passageRepository.findPublishedById(passage.id)).toBeNull()
      })

      it("存在しなければ null を返す", async () => {
        expect(await passageRepository.findPublishedById(999999)).toBeNull()
      })
    })
  })

  describe("findAttemptContentById", () => {
    describe("正常系", () => {
      it("状態を問わず（下書きでも）問題・公開中でないこと・出典に使うソースの列・用語集（block_index, start_offset の順）・設問（order_index の順）を返す", async () => {
        const { glossary, passage, questions: questionRows, source } = await insertGeneratedPassage()
        /**
         * id は大きいが位置は前にある用語集と、order_index を最後にした設問で、並びが id の順でないことを確かめる
         */
        const [earlierEntry] = await testDb
          .insert(passageGlossaryEntries)
          .values({
            blockIndex: 1,
            endOffset: 15,
            lemma: "component",
            meaningJa: "部品",
            partOfSpeech: "名詞",
            passageId: passage.id,
            startOffset: 5,
            surface: "components",
          })
          .returning()
        await testDb.update(questions).set({ orderIndex: 10 }).where(eq(questions.id, questionRows[0]?.id ?? 0))

        const content = await passageRepository.findAttemptContentById(passage.id)

        expect(content).toEqual({
          glossary: await selectGlossary(passage.id),
          isPublished: false,
          passage: { ...passage, attentionReasons: [], blocks: PASSAGE_BLOCKS },
          questions: await selectQuestions(passage.id),
          source: {
            branch: "main",
            fetchType: "github_repository",
            kind: "docs",
            licenseSpdx: "CC-BY-4.0",
            licenseUrl: "https://github.com/reactjs/react.dev/blob/main/LICENSE-DOCS.md",
            name: "React 公式ドキュメント",
            publicUrlStripPrefix: "src/content/",
            publicUrlTemplate: "https://react.dev/{path}",
            repository: source.repository,
            tags: ["react"],
          },
        })
        expect(content?.glossary.map((entry) => entry.id)).toEqual([earlierEntry?.id, ...glossary.map((entry) => entry.id)])
        expect(content?.questions.map((question) => question.id)).toEqual([
          questionRows[1]?.id,
          questionRows[2]?.id,
          questionRows[0]?.id,
        ])
      })
    })

    describe("異常系", () => {
      it.each([
        ["公開日時", { publishedAt: null }],
        ["難易度", { difficulty: null }],
        ["制限時間", { timeLimitSeconds: null }],
      ] as const)("%sが NULL の公開中の行は、一覧・開始確認と同じく公開中にしない（そろった公開中の行と比べる）", async (_label, missing) => {
        const { passage: published } = await insertGeneratedPassage({ publishedAt: parseIsoDate("2026-10-12T03:00:00.000Z"), status: "published" })
        const { passage: incomplete } = await insertGeneratedPassage({ publishedAt: parseIsoDate("2026-10-12T03:00:00.000Z"), status: "published", ...missing })

        expect((await passageRepository.findAttemptContentById(published.id))?.isPublished).toBe(true)
        expect((await passageRepository.findAttemptContentById(incomplete.id))?.isPublished).toBe(false)
      })

      it("存在しなければ null を返す", async () => {
        expect(await passageRepository.findAttemptContentById(999999)).toBeNull()
      })
    })
  })

  describe("findPublishedTags", () => {
    describe("正常系", () => {
      it("公開中の問題があるソースのタグの名前を lower(name) の順に返し、2 つのソースに付いたタグは 1 回だけ返す", async () => {
        await insertPublishedSet()
        const otherReactSource = await insertPassageSource({ tags: ["react", "TypeScript"] })
        await insertPublishedPassage((await insertPassageDocument(otherReactSource.id)).id)

        expect(await passageRepository.findPublishedTags()).toEqual(["frontend", "go", "react", "rust", "TypeScript"])
      })

      it("公開中の問題が無ければ空配列を返す", async () => {
        await insertGeneratedPassage()

        expect(await passageRepository.findPublishedTags()).toEqual([])
      })
    })

    describe("異常系", () => {
      it("下書きだけのソースのタグと、どのソースにも付いていないタグは返さない", async () => {
        await insertPublishedSet()
        await testDb.insert(tags).values({ color: "teal", name: "vue" })

        expect(await passageRepository.findPublishedTags()).toEqual(["frontend", "go", "react", "rust"])
      })
    })
  })

  describe("findRandomPublishedId", () => {
    describe("正常系", () => {
      it("絞り込みに当てはまる公開中の問題の id を返す", async () => {
        const { go, react, rust } = await insertPublishedSet()

        expect(await passageRepository.findRandomPublishedId({ ...NO_FILTER, tags: ["rust"] })).toBe(rust.id)
        expect([go.id, react.id, rust.id]).toContain(await passageRepository.findRandomPublishedId(NO_FILTER))
      })

      it("unattemptedByUserId を指定すると提出済みの問題を選ばない", async () => {
        const { go, react, rust } = await insertPublishedSet()
        const user = await insertAttemptUser()
        await insertSubmittedAttempt(go.id, user.id, 3)
        await insertSubmittedAttempt(rust.id, user.id, 1)

        expect(await passageRepository.findRandomPublishedId({ ...NO_FILTER, unattemptedByUserId: user.id })).toBe(react.id)
      })
    })

    describe("異常系", () => {
      it("当てはまる問題が無ければ null を返す", async () => {
        await insertPublishedSet()

        expect(await passageRepository.findRandomPublishedId({ ...NO_FILTER, tags: ["kubernetes"] })).toBeNull()
      })
    })
  })

  describe("restoreRejected", () => {
    describe("正常系", () => {
      it("設問があれば draft に戻して却下の理由だけを消し、draft を返す（設問・用語集・和訳・要確認・確認の記録は残す）", async () => {
        const reviewedAt = parseIsoDate("2026-10-13T05:00:00.000Z")
        const { passage } = await insertGeneratedPassage({
          attentionReasons: ["Q3：検証モデルは A を選択（正解は B）"],
          needsAttention: true,
          rejectReason: "誤って却下",
          reviewedAt,
          status: "rejected",
        })

        expect(await passageRepository.restoreRejected(passage.id)).toBe("draft")
        expect(await selectPassage(passage.id)).toMatchObject({
          attentionReasons: ["Q3：検証モデルは A を選択（正解は B）"],
          blocks: PASSAGE_BLOCKS,
          difficulty: 2,
          generationModel: "claude-sonnet-5-5",
          needsAttention: true,
          rejectReason: null,
          reviewedAt,
          status: "draft",
          timeLimitSeconds: 180,
        })
        expect(await selectQuestions(passage.id)).toHaveLength(3)
        expect(await selectGlossary(passage.id)).toHaveLength(3)
      })

      it("設問が無ければ（LLM が不向きと判定）生成の記録・失敗の回数・却下の理由を空にして collected を返す（生成の優先は残す）", async () => {
        const source = await insertPassageSource()
        const document = await insertPassageDocument(source.id)
        const passage = await insertPassage(document.id, {
          generationAttemptCount: 2,
          generationPrioritizedAt: parseIsoDate("2026-10-12T01:00:00.000Z"),
          generationStartedAt: parseIsoDate("2026-10-12T02:59:00.000Z"),
          rejectReason: "目次だけ",
          status: "rejected",
        })

        expect(await passageRepository.restoreRejected(passage.id)).toBe("collected")
        expect(await selectPassage(passage.id)).toMatchObject({
          attentionReasons: [],
          blocks: PASSAGE_BLOCKS.map(({ translationJa: _translationJa, ...block }) => block),
          difficulty: null,
          generatedAt: null,
          generationAttemptCount: 0,
          generationModel: null,
          generationPrioritizedAt: parseIsoDate("2026-10-12T01:00:00.000Z"),
          generationPromptVersion: null,
          generationStartedAt: null,
          needsAttention: false,
          rejectReason: null,
          reviewedAt: null,
          status: "collected",
          timeLimitSeconds: null,
          title: "Synchronizing with Effects",
        })
      })
    })

    describe("異常系", () => {
      it.each(["draft", "published", "failed", "collected", "generating"] as const)(
        "%s なら null を返し、何も変えない",
        async (status) => {
          const { passage } = await insertGeneratedPassage({ rejectReason: "理由", status })

          expect(await passageRepository.restoreRejected(passage.id)).toBeNull()
          expect(await selectPassage(passage.id)).toMatchObject({ rejectReason: "理由", status })
        },
      )

      it("存在しなければ null を返す", async () => {
        expect(await passageRepository.restoreRejected(999999)).toBeNull()
      })
    })
  })

  describe("clearAttention", () => {
    describe("正常系", () => {
      it("要確認の印と理由を消して true を返す（状態は問わず、他の列は変えない）", async () => {
        const { passage } = await insertGeneratedPassage({
          attentionReasons: ["Q2 の根拠が本文に見つかりません"],
          needsAttention: true,
          status: "published",
        })

        expect(await passageRepository.clearAttention(passage.id)).toBe(true)
        expect(await selectPassage(passage.id)).toMatchObject({
          attentionReasons: [],
          needsAttention: false,
          status: "published",
          title: "Synchronizing with Effects",
        })
      })

      it("要確認の無い行でも true を返す（冪等）", async () => {
        const { passage } = await insertGeneratedPassage()

        expect(await passageRepository.clearAttention(passage.id)).toBe(true)
        expect(await selectPassage(passage.id)).toMatchObject({ attentionReasons: [], needsAttention: false })
      })
    })

    describe("異常系", () => {
      it("存在しなければ false を返す", async () => {
        expect(await passageRepository.clearAttention(999999)).toBe(false)
      })
    })
  })
})
