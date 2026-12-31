import { and, asc, DrizzleClient, eq, inArray, isNull, lt, ne, or, sql, wordAudios } from "@repo/db"

import type {
  ClaimedWordAudio,
  WordAudioClaimOutcome,
  WordAudioClaimResult,
  WordAudioClaimStatus,
  WordAudioRepository,
} from "../word-audio-repository"

/**
 * まだ行が無い見出し語の候補（単語帳の出題の候補のうち、意味が用意できる語句。ユーザーは区別しない）を、調べた単語 → 用語集（それぞれ新しい順）
 * → 最初の束（出す順）の順に limit 件まで選ぶ SQL を作る。
 * 正規化（lower(btrim(lemma))）と英和辞書の一致（headword = 見出し語）は api の VocabularyRepository の encounters にそろえる
 */
const buildNewLemmaQuery = (limit: number) => sql`
  WITH candidates AS (
    SELECT lower(btrim(l.lemma)) AS lemma, max(l.created_at) AS seen_at, 0 AS priority
      FROM attempt_word_lookups l
      JOIN dictionary_entries d ON d.headword = lower(btrim(l.lemma))
     GROUP BY 1
    UNION ALL
    SELECT lower(btrim(g.lemma)) AS lemma, max(p.published_at) AS seen_at, 1 AS priority
      FROM passage_glossary_entries g
      JOIN passages p ON p.id = g.passage_id AND p.status = 'published'
     GROUP BY 1
    UNION ALL
    SELECT s.lemma, NULL AS seen_at, 2 AS priority
      FROM starter_vocabulary_entries s
  )
  SELECT c.lemma
    FROM candidates c
    LEFT JOIN starter_vocabulary_entries s ON s.lemma = c.lemma
   WHERE char_length(c.lemma) BETWEEN 1 AND 200
     AND NOT EXISTS (SELECT 1 FROM word_audios w WHERE w.lemma = c.lemma)
   GROUP BY c.lemma
   ORDER BY min(c.priority), max(c.seen_at) DESC NULLS LAST, min(s.position), c.lemma
   LIMIT ${limit}
`

export class DrizzleWordAudioRepository implements WordAudioRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async claimTargets(input: {
    limit: number
    maxAttempts: number
    now: Date
    staleBefore: Date
    voiceId: string
  }): Promise<ClaimedWordAudio[]> {
    return this._db.transaction(async (tx) => {
      const claims: ClaimedWordAudio[] = []
      /**
       * あと何件確保できるか（limit から確保済みの件数を引いた数）を返す
       */
      const countRemaining = () => input.limit - claims.length
      /**
       * 確保した行を、確保したときの状態と確保の時刻を持つトークンにする
       */
      const buildClaim = (row: { audioKey: string | null; id: number; lemma: string }, claimedStatus: WordAudioClaimStatus): ClaimedWordAudio => ({
        claimedStatus,
        generationStartedAt: input.now,
        id: row.id,
        lemma: row.lemma,
        previousAudioKey: row.audioKey,
      })

      const pendingRows = await tx
        .select({ audioKey: wordAudios.audioKey, id: wordAudios.id, lemma: wordAudios.lemma })
        .from(wordAudios)
        .where(eq(wordAudios.status, "pending"))
        .orderBy(asc(wordAudios.id))
        .limit(input.limit)
        .for("update", { skipLocked: true })
      if (pendingRows.length > 0) {
        await tx
          .update(wordAudios)
          .set({ generationStartedAt: input.now, status: "generating", updatedAt: input.now, voiceId: input.voiceId })
          .where(and(inArray(wordAudios.id, pendingRows.map((row) => row.id)), eq(wordAudios.status, "pending")))
        claims.push(...pendingRows.map((row) => buildClaim(row, "generating")))
      }
      if (countRemaining() <= 0) return claims

      const newLemmaCandidates = await tx.execute<{ lemma: string }>(buildNewLemmaQuery(countRemaining()))
      if (newLemmaCandidates.rows.length > 0) {
        // 実行が重なっても同じ見出し語を二重に確保しないよう、lemma がぶつかる行は insert しない
        const insertedRows = await tx
          .insert(wordAudios)
          .values(
            newLemmaCandidates.rows.map((row) => ({
              generationStartedAt: input.now,
              lemma: row.lemma,
              status: "generating" as const,
              updatedAt: input.now,
              voiceId: input.voiceId,
            })),
          )
          .onConflictDoNothing({ target: wordAudios.lemma })
          .returning({ id: wordAudios.id, lemma: wordAudios.lemma })
        // RETURNING の順は保証されないので、候補の順に並べ直す（月の上限で途中で止めたときに、優先する語から作るため）
        const insertedIdByLemma = new Map(insertedRows.map((row) => [row.lemma, row.id]))
        claims.push(...newLemmaCandidates.rows.flatMap((row) => {
          const id = insertedIdByLemma.get(row.lemma)
          return id === undefined ? [] : [buildClaim({ audioKey: null, id, lemma: row.lemma }, "generating")]
        }))
      }
      if (countRemaining() <= 0) return claims

      // voice が違う ready の行は作り直す間も前の音声を出せるので最後にする（voice を変えた直後も、新しく出た見出し語を先に作る）
      const voiceChangedRows = await tx
        .select({ audioKey: wordAudios.audioKey, id: wordAudios.id, lemma: wordAudios.lemma })
        .from(wordAudios)
        .where(
          and(
            eq(wordAudios.status, "ready"),
            ne(wordAudios.voiceId, input.voiceId),
            or(isNull(wordAudios.generationStartedAt), lt(wordAudios.generationStartedAt, input.staleBefore)),
            lt(wordAudios.attemptCount, input.maxAttempts),
          ),
        )
        .orderBy(asc(wordAudios.id))
        .limit(countRemaining())
        .for("update", { skipLocked: true })
      if (voiceChangedRows.length > 0) {
        await tx
          .update(wordAudios)
          .set({ generationStartedAt: input.now, updatedAt: input.now })
          .where(and(inArray(wordAudios.id, voiceChangedRows.map((row) => row.id)), eq(wordAudios.status, "ready")))
        claims.push(...voiceChangedRows.map((row) => buildClaim(row, "ready")))
      }
      return claims
    })
  }

  public async completeClaim(claim: ClaimedWordAudio, outcome: WordAudioClaimOutcome, now: Date): Promise<WordAudioClaimResult> {
    return this._db.transaction(async (tx) => {
      const [claimedRow] = await tx
        .select({ attemptCount: wordAudios.attemptCount })
        .from(wordAudios)
        .where(this._buildClaimCondition(claim))
        .for("update")
      if (!claimedRow) return "lost_claim"

      if (outcome.kind === "ready") {
        await tx
          .update(wordAudios)
          .set({
            attemptCount: 0,
            audioKey: outcome.audioKey,
            billedCharacters: outcome.billedCharacters,
            generatedAt: now,
            generationStartedAt: null,
            lastError: null,
            status: "ready",
            textHash: outcome.textHash,
            updatedAt: now,
            voiceId: outcome.voiceId,
          })
          .where(eq(wordAudios.id, claim.id))
        return "ready"
      }

      const attemptCount = claimedRow.attemptCount + 1
      const isExhausted = attemptCount >= outcome.maxAttempts
      // ready のまま確保した行は ready のまま前の音声を出し続ける（上限に達したら voice の変更でも取らなくなる）
      const status = claim.claimedStatus === "ready" ? "ready" : isExhausted ? "failed" : "pending"
      // audio_key・text_hash は前の成功のまま残す（作り直しが成功したときに前の mp3 を消すため）
      await tx
        .update(wordAudios)
        .set({ attemptCount, generationStartedAt: null, lastError: outcome.error, status, updatedAt: now })
        .where(eq(wordAudios.id, claim.id))
      return isExhausted ? "failed" : "retry_later"
    })
  }

  public async releaseClaim(claim: ClaimedWordAudio): Promise<void> {
    await this._db
      .update(wordAudios)
      .set(claim.claimedStatus === "generating" ? { generationStartedAt: null, status: "pending" } : { generationStartedAt: null })
      .where(this._buildClaimCondition(claim))
  }

  public async releaseStaleGenerating(startedBefore: Date): Promise<number> {
    const rows = await this._db
      .update(wordAudios)
      .set({ generationStartedAt: null, status: "pending" })
      .where(and(eq(wordAudios.status, "generating"), lt(wordAudios.generationStartedAt, startedBefore)))
      .returning({ id: wordAudios.id })
    return rows.length
  }

  /**
   * 確保した行を指す WHERE の条件（id・確保したときの状態・確保の時刻がトークンと同じ）を作る
   */
  private _buildClaimCondition(claim: ClaimedWordAudio) {
    return and(
      eq(wordAudios.id, claim.id),
      eq(wordAudios.status, claim.claimedStatus),
      eq(wordAudios.generationStartedAt, claim.generationStartedAt),
    )
  }
}
