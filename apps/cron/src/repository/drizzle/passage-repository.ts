import {
  and,
  asc,
  count,
  DrizzleClient,
  eq,
  inArray,
  lt,
  passageGlossaryEntries,
  passages,
  questions,
  sql,
} from "@repo/db"
import { isPassageStatus, type PassageStatus } from "@repo/domain"

import type {
  ClaimedPassage,
  DraftContent,
  DraftGlossaryEntry,
  PassageClaim,
  PassageRepository,
} from "../passage-repository"

/**
 * 用語集の項目の位置（ブロック・開始・終わり）を、insert した項目の id を引くキーの文字列にする（RETURNING の順序に頼らず id を引くため）
 */
const buildGlossaryPositionKey = (entry: Pick<DraftGlossaryEntry, "blockIndex" | "endOffset" | "startOffset">): string =>
  `${entry.blockIndex}:${entry.startOffset}:${entry.endOffset}`

export class DrizzlePassageRepository implements PassageRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  /**
   * collected の本文候補（passageId があればその行だけ）を、生成を優先したもの → 古いものの順に 1 行選んで generating にし
   * （`generation_started_at` カラムは now）、返す。
   * 候補の select に行ロック（FOR UPDATE SKIP LOCKED）を付けて、同じ UPDATE 文で generating にする。取れる行が無ければ null
   */
  public async claimNextCollected(input: { now: Date; passageId?: number }): Promise<ClaimedPassage | null> {
    const candidate = this._db
      .select({ id: passages.id })
      .from(passages)
      .where(
        and(
          eq(passages.status, "collected"),
          input.passageId === undefined ? undefined : eq(passages.id, input.passageId),
        ),
      )
      .orderBy(sql`${passages.generationPrioritizedAt} ASC NULLS LAST`, asc(passages.createdAt), asc(passages.id))
      .limit(1)
      .for("update", { skipLocked: true })
    const [row] = await this._db
      .update(passages)
      .set({ generationStartedAt: input.now, status: "generating" })
      .where(inArray(passages.id, candidate))
      .returning({
        id: passages.id,
        blocks: passages.blocks,
        generationAttemptCount: passages.generationAttemptCount,
        generationStartedAt: passages.generationStartedAt,
        title: passages.title,
        wordCount: passages.wordCount,
      })
    if (!row) return null
    return {
      id: row.id,
      blocks: row.blocks,
      generationAttemptCount: row.generationAttemptCount,
      generationStartedAt: row.generationStartedAt ?? input.now,
      title: row.title,
      wordCount: row.wordCount,
    }
  }

  /**
   * `passages` テーブルの、status の行の件数を返す
   */
  public async countByStatus(status: PassageStatus): Promise<number> {
    const [row] = await this._db.select({ count: count() }).from(passages).where(eq(passages.status, status))
    return row?.count ?? 0
  }

  /**
   * 本文候補の status を ID で読む。行が無いか、status が domain の値でなければ null
   */
  public async findStatusById(id: number): Promise<PassageStatus | null> {
    const [row] = await this._db.select({ status: passages.status }).from(passages).where(eq(passages.id, id))
    return row && isPassageStatus(row.status) ? row.status : null
  }

  /**
   * 確保した行を rejected にし、却下の理由と生成のモデル・プロンプトの版・時刻を書く。確保が古く書けなければ false
   */
  public async markRejectedByLlm(
    claim: PassageClaim,
    input: { generationModel: string; generationPromptVersion: string; reason: string },
    now: Date,
  ): Promise<boolean> {
    const rows = await this._db
      .update(passages)
      .set({
        generatedAt: now,
        generationError: null,
        generationModel: input.generationModel,
        generationPromptVersion: input.generationPromptVersion,
        rejectReason: input.reason,
        status: "rejected",
      })
      .where(this._buildClaimCondition(claim))
      .returning({ id: passages.id })
    return rows.length > 0
  }

  /**
   * 確保した行の失敗回数を +1 してエラーを書き、上限（maxAttempts）に達したら failed、それ以外は collected にして、更新後の状態を返す。
   * 確保が古く書けなければ null
   */
  public async recordGenerationFailure(
    claim: PassageClaim,
    input: { error: string; maxAttempts: number },
  ): Promise<"collected" | "failed" | null> {
    const [row] = await this._db
      .update(passages)
      .set({
        generationAttemptCount: sql`${passages.generationAttemptCount} + 1`,
        generationError: input.error,
        /**
         * SET の右辺の列は更新前の値なので、CASE は「更新前の回数 + 1」で判定する
         */
        status: sql`CASE WHEN ${passages.generationAttemptCount} + 1 >= ${input.maxAttempts} THEN 'failed' ELSE 'collected' END`,
      })
      .where(this._buildClaimCondition(claim))
      .returning({ status: passages.status })
    if (!row) return null
    return row.status === "failed" ? "failed" : "collected"
  }

  /**
   * 確保した行を、失敗回数を増やさずに collected に戻す。確保が古ければ何もしない
   */
  public async releaseClaim(claim: PassageClaim): Promise<void> {
    await this._db.update(passages).set({ status: "collected" }).where(this._buildClaimCondition(claim))
  }

  /**
   * generating のまま `generation_started_at` カラムが startedBefore より前の行を collected に戻し、件数を返す
   */
  public async releaseStaleGenerating(startedBefore: Date): Promise<number> {
    const rows = await this._db
      .update(passages)
      .set({ status: "collected" })
      .where(and(eq(passages.status, "generating"), lt(passages.generationStartedAt, startedBefore)))
      .returning({ id: passages.id })
    return rows.length
  }

  /**
   * 1 トランザクションで ① passages を claim のガード付きで draft に更新（0 行なら false で終える）② 残っている設問・用語集を消す
   * ③ 用語集を insert して位置で id を引けるようにする ④ 設問を insert（targetGlossaryIndex → 用語集の id）
   */
  public async saveDraft(claim: PassageClaim, content: DraftContent, now: Date): Promise<boolean> {
    return this._db.transaction(async (tx) => {
      const updatedPassages = await tx
        .update(passages)
        .set({
          attentionReasons: content.attentionReasons,
          blocks: content.blocks,
          difficulty: content.difficulty,
          generatedAt: now,
          generationError: null,
          generationModel: content.generationModel,
          generationPromptVersion: content.generationPromptVersion,
          needsAttention: content.attentionReasons.length > 0,
          rejectReason: null,
          status: "draft",
          timeLimitSeconds: content.timeLimitSeconds,
        })
        .where(this._buildClaimCondition(claim))
        .returning({ id: passages.id })
      if (updatedPassages.length === 0) return false

      await tx.delete(questions).where(eq(questions.passageId, claim.id))
      await tx.delete(passageGlossaryEntries).where(eq(passageGlossaryEntries.passageId, claim.id))

      const glossaryRows = content.glossary.length === 0
        ? []
        : await tx
          .insert(passageGlossaryEntries)
          .values(content.glossary.map((entry) => ({ ...entry, passageId: claim.id })))
          .returning({
            id: passageGlossaryEntries.id,
            blockIndex: passageGlossaryEntries.blockIndex,
            endOffset: passageGlossaryEntries.endOffset,
            startOffset: passageGlossaryEntries.startOffset,
          })
      const glossaryIdByPosition = new Map(glossaryRows.map((row) => [buildGlossaryPositionKey(row), row.id]))

      if (content.questions.length > 0) {
        await tx.insert(questions).values(
          content.questions.map((question) => {
            const targetGlossaryEntry = question.targetGlossaryIndex === null ? undefined : content.glossary[question.targetGlossaryIndex]
            return {
              choices: question.choices,
              choicesJa: question.choicesJa,
              correctChoiceIndex: question.correctChoiceIndex,
              evidenceBlockIndex: question.evidenceBlockIndex,
              evidenceQuote: question.evidenceQuote,
              explanationJa: question.explanationJa,
              orderIndex: question.orderIndex,
              passageId: claim.id,
              prompt: question.prompt,
              promptJa: question.promptJa,
              targetGlossaryEntryId: targetGlossaryEntry
                ? glossaryIdByPosition.get(buildGlossaryPositionKey(targetGlossaryEntry)) ?? null
                : null,
              type: question.type,
              verificationChoiceIndex: question.verificationChoiceIndex,
            }
          }),
        )
      }
      return true
    })
  }

  /**
   * 確保した行を指す WHERE の条件（id がトークンと同じで、generating のまま `generation_started_at` カラムが確保の時刻と同じ）を作る
   */
  private _buildClaimCondition(claim: PassageClaim) {
    return and(
      eq(passages.id, claim.id),
      eq(passages.status, "generating"),
      eq(passages.generationStartedAt, claim.generationStartedAt),
    )
  }
}
