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
  PassageClaim,
  PassageRepository,
} from "../passage-repository"

import { buildGlossaryPositionKey } from "./glossary-position-key"

export class DrizzlePassageRepository implements PassageRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async claimNextCollected(input: { now: Date; passageId?: number }): Promise<ClaimedPassage | null> {
    // 実行が重なっても同じ行を二重に取らないよう、候補の select に行ロック（FOR UPDATE SKIP LOCKED）を付けて、同じ UPDATE 文で generating にする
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

  public async countByStatus(status: PassageStatus): Promise<number> {
    const [row] = await this._db.select({ count: count() }).from(passages).where(eq(passages.status, status))
    return row?.count ?? 0
  }

  public async findStatusById(id: number): Promise<PassageStatus | null> {
    const [row] = await this._db.select({ status: passages.status }).from(passages).where(eq(passages.id, id))
    return row && isPassageStatus(row.status) ? row.status : null
  }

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

  public async recordGenerationFailure(
    claim: PassageClaim,
    input: { error: string; maxAttempts: number },
  ): Promise<"collected" | "failed" | null> {
    const [row] = await this._db
      .update(passages)
      .set({
        generationAttemptCount: sql`${passages.generationAttemptCount} + 1`,
        generationError: input.error,
        // SET の右辺の列は更新前の値なので、CASE は「更新前の回数 + 1」で判定する
        status: sql`CASE WHEN ${passages.generationAttemptCount} + 1 >= ${input.maxAttempts} THEN 'failed' ELSE 'collected' END`,
      })
      .where(this._buildClaimCondition(claim))
      .returning({ status: passages.status })
    if (!row) return null
    return row.status === "failed" ? "failed" : "collected"
  }

  public async releaseClaim(claim: PassageClaim): Promise<void> {
    await this._db.update(passages).set({ status: "collected" }).where(this._buildClaimCondition(claim))
  }

  public async releaseStaleGenerating(startedBefore: Date): Promise<number> {
    const rows = await this._db
      .update(passages)
      .set({ status: "collected" })
      .where(and(eq(passages.status, "generating"), lt(passages.generationStartedAt, startedBefore)))
      .returning({ id: passages.id })
    return rows.length
  }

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
   * claim が指す行（generating のまま、確保の時刻が変わっていない行）を選ぶ WHERE の条件を作る
   */
  private _buildClaimCondition(claim: PassageClaim) {
    return and(
      eq(passages.id, claim.id),
      eq(passages.status, "generating"),
      eq(passages.generationStartedAt, claim.generationStartedAt),
    )
  }
}
