import { and, DrizzleClient, eq, type SQL, sql, vocabularyCards, vocabularyReviews } from "@repo/db"
import { type PassageBlock, type VocabularyCard, VOCABULARY_MASTERED_STAGE, type VocabularyPartOfSpeech, type VocabularyUsage } from "@repo/domain"

import type { TransactionContext } from "../transaction"
import type {
  DueVocabularyCard,
  FindVocabularyWordsQuery,
  SaveVocabularyReviewInput,
  VocabularyCounts,
  VocabularyEncounter,
  VocabularyRepository,
  VocabularyWord,
} from "../vocabulary-repository"

import { resolveDrizzleClient } from "./transaction-runner"

/**
 * encounters に passages・用語集・最初の束の行を join した 1 行（列名は SQL の snake_case のまま）
 */
type EncounterRow = {
  dictionary_meaning_ja: string | null
  glossary_block_index: number | null
  glossary_end_offset: number | null
  glossary_id: number | null
  glossary_meaning_ja: string | null
  glossary_note_ja: string | null
  glossary_part_of_speech: string | null
  glossary_start_offset: number | null
  glossary_surface: string | null
  lemma: string
  passage_blocks: PassageBlock[] | null
  passage_id: number | null
  passage_title: string | null
  starter_citation: string | null
  starter_id: number | null
  starter_meaning_ja: string | null
  starter_note_ja: string | null
  starter_part_of_speech: VocabularyPartOfSpeech | null
  starter_sentence: string | null
  surface: string
}

type DueCardRow = EncounterRow & { card_due_date: string | null; card_id: number; card_stage: number }

type SummaryRow = {
  due_count: number
  learning_count: number
  mastered_count: number
  new_count: number
  new_started_today_count: number
  next_due_date: string | null
}

/**
 * LEFT JOIN した行の、NOT NULL の列の値を非 NULL の型にして返す。NULL なら throw する
 * （join した行の id が NULL でなければ、その行の NOT NULL の列はすべてある）
 */
const requireJoinedValue = <T>(value: T | null, column: string, lemma: string): T => {
  if (value === null) throw new Error(`Joined row has null ${column}: lemma=${lemma}`)
  return value
}

/**
 * 出会った場所の SQL の 1 行を、domain の VocabularyEncounter（見出し語・辞書の意味・用語集・問題・最初の束）の形に写す。
 * join した行が無いものは null にする
 */
const convertEncounterRowToDomain = (row: EncounterRow): VocabularyEncounter => ({
  dictionaryMeaningJa: row.dictionary_meaning_ja,
  glossary: row.glossary_id === null
    ? null
    : {
      blockIndex: requireJoinedValue(row.glossary_block_index, "glossary_block_index", row.lemma),
      endOffset: requireJoinedValue(row.glossary_end_offset, "glossary_end_offset", row.lemma),
      id: row.glossary_id,
      meaningJa: requireJoinedValue(row.glossary_meaning_ja, "glossary_meaning_ja", row.lemma),
      noteJa: row.glossary_note_ja,
      partOfSpeech: row.glossary_part_of_speech,
      startOffset: requireJoinedValue(row.glossary_start_offset, "glossary_start_offset", row.lemma),
      surface: requireJoinedValue(row.glossary_surface, "glossary_surface", row.lemma),
    },
  lemma: row.lemma,
  passage: row.passage_id === null
    ? null
    : { blocks: row.passage_blocks, id: row.passage_id, title: requireJoinedValue(row.passage_title, "passage_title", row.lemma) },
  starter: row.starter_id === null
    ? null
    : {
      id: row.starter_id,
      citation: requireJoinedValue(row.starter_citation, "starter_citation", row.lemma),
      meaningJa: requireJoinedValue(row.starter_meaning_ja, "starter_meaning_ja", row.lemma),
      noteJa: row.starter_note_ja,
      partOfSpeech: requireJoinedValue(row.starter_part_of_speech, "starter_part_of_speech", row.lemma),
      sentence: requireJoinedValue(row.starter_sentence, "starter_sentence", row.lemma),
    },
  surface: row.surface,
})

type VocabularyCardRow = typeof vocabularyCards.$inferSelect

/**
 * vocabulary_cards テーブルの行を、domain の単語帳のカードの形に写す
 */
const convertVocabularyCardRowToDomain = (row: VocabularyCardRow): VocabularyCard => ({
  id: row.id,
  dueDate: row.dueDate,
  lastReviewedAt: row.lastReviewedAt,
  lemma: row.lemma,
  stage: row.stage,
  userId: row.userId,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
})

/**
 * 候補の集め方が DISTINCT ON と UNION ALL を重ねる形なので、クエリビルダではなく sql で書く。
 * 日付は ::text、件数は ::int で受け取る（execute の結果はドライバの既定の変換を通るため、date が Date に、count が文字列になるのを避ける）
 */
export class DrizzleVocabularyRepository implements VocabularyRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async countCardsAndTodayReviews(userId: number, today: string, tx?: TransactionContext): Promise<VocabularyUsage> {
    const result = await resolveDrizzleClient(this._db, tx).execute<{ card_count: number; reviewed_today_count: number }>(sql`
      SELECT
        (SELECT count(*)::int FROM vocabulary_cards WHERE user_id = ${userId} AND stage < ${VOCABULARY_MASTERED_STAGE}) AS card_count,
        (SELECT count(*)::int FROM vocabulary_reviews
          WHERE user_id = ${userId} AND study_date = ${today} AND stage_before IS NOT NULL) AS reviewed_today_count
    `)
    const [row] = result.rows
    return { cardCount: row.card_count, reviewedTodayCount: row.reviewed_today_count }
  }

  public async findCardByLemma(userId: number, lemma: string, tx: TransactionContext): Promise<VocabularyCard | null> {
    const [row] = await resolveDrizzleClient(this._db, tx)
      .select()
      .from(vocabularyCards)
      .where(and(eq(vocabularyCards.userId, userId), eq(vocabularyCards.lemma, lemma)))
    return row ? convertVocabularyCardRowToDomain(row) : null
  }

  public async findDueCards(userId: number, today: string, limit: number): Promise<DueVocabularyCard[]> {
    const result = await this._db.execute<DueCardRow>(sql`
      ${this._buildEncountersCte(userId)}
      SELECT c.id AS card_id, c.stage AS card_stage, c.due_date::text AS card_due_date, ${this._selectEncounterColumns()}
        FROM vocabulary_cards c
        JOIN encounters e ON e.lemma = c.lemma
        LEFT JOIN passages p ON p.id = e.passage_id
        LEFT JOIN passage_glossary_entries g ON g.id = e.usable_glossary_id
        LEFT JOIN starter_vocabulary_entries s ON s.id = e.starter_entry_id
       WHERE c.user_id = ${userId} AND c.due_date <= ${today}
       ORDER BY c.due_date, c.id
       LIMIT ${limit}
    `)
    return result.rows.map((row) => ({
      card: { dueDate: row.card_due_date, id: row.card_id, lemma: row.lemma, stage: row.card_stage },
      encounter: convertEncounterRowToDomain(row),
    }))
  }

  public async findNewEncounters(userId: number, limit: number): Promise<VocabularyEncounter[]> {
    const result = await this._db.execute<EncounterRow>(sql`
      ${this._buildEncountersCte(userId)}
      SELECT ${this._selectEncounterColumns()}
        FROM encounters e
        LEFT JOIN passages p ON p.id = e.passage_id
        LEFT JOIN passage_glossary_entries g ON g.id = e.usable_glossary_id
        LEFT JOIN starter_vocabulary_entries s ON s.id = e.starter_entry_id
       WHERE NOT EXISTS (SELECT 1 FROM vocabulary_cards c WHERE c.user_id = ${userId} AND c.lemma = e.lemma)
       ORDER BY e.origin_rank, e.encountered_at DESC, e.block_index, e.start_offset, e.tie_id DESC
       LIMIT ${limit}
    `)
    return result.rows.map(convertEncounterRowToDomain)
  }

  public async findReviewedCard(userId: number, clientReviewId: string, tx: TransactionContext): Promise<VocabularyCard | null> {
    const [row] = await resolveDrizzleClient(this._db, tx)
      .select({ card: vocabularyCards })
      .from(vocabularyReviews)
      .innerJoin(vocabularyCards, eq(vocabularyCards.id, vocabularyReviews.cardId))
      .where(and(eq(vocabularyReviews.userId, userId), eq(vocabularyReviews.clientReviewId, clientReviewId)))
    return row ? convertVocabularyCardRowToDomain(row.card) : null
  }

  public async findWords(userId: number, query: FindVocabularyWordsQuery): Promise<VocabularyWord[]> {
    /**
     * 並び順を DB の既定の照合順序（環境で違いうる）に依らずバイト順にする。並べ替えと cursor の比較は同じ照合順序でないと行を飛ばす
     */
    const afterCursorCondition = query.cursor === null ? sql`TRUE` : sql`e.lemma COLLATE "C" > ${query.cursor}`
    /**
     * LIKE にすると、利用者の入れた % と _ が文字でなく任意の文字として効くので、starts_with で比べる
     */
    const lemmaPrefixCondition = query.lemmaPrefix === null ? sql`TRUE` : sql`starts_with(e.lemma, ${query.lemmaPrefix})`
    if (query.status === "new") {
      const result = await this._db.execute<EncounterRow>(sql`
        ${this._buildEncountersCte(userId)}
        SELECT ${this._selectEncounterColumns()}
          FROM encounters e
          LEFT JOIN passages p ON p.id = e.passage_id
          LEFT JOIN passage_glossary_entries g ON g.id = e.usable_glossary_id
          LEFT JOIN starter_vocabulary_entries s ON s.id = e.starter_entry_id
         WHERE NOT EXISTS (SELECT 1 FROM vocabulary_cards c WHERE c.user_id = ${userId} AND c.lemma = e.lemma)
           AND ${afterCursorCondition} AND ${lemmaPrefixCondition}
         ORDER BY e.lemma COLLATE "C"
         LIMIT ${query.limit}
      `)
      return result.rows.map((row) => ({ card: null, encounter: convertEncounterRowToDomain(row) }))
    }
    const stageCondition = query.status === "mastered"
      ? sql`c.stage = ${VOCABULARY_MASTERED_STAGE}`
      : sql`c.stage < ${VOCABULARY_MASTERED_STAGE}`
    const result = await this._db.execute<DueCardRow>(sql`
      ${this._buildEncountersCte(userId)}
      SELECT c.id AS card_id, c.stage AS card_stage, c.due_date::text AS card_due_date, ${this._selectEncounterColumns()}
        FROM vocabulary_cards c
        JOIN encounters e ON e.lemma = c.lemma
        LEFT JOIN passages p ON p.id = e.passage_id
        LEFT JOIN passage_glossary_entries g ON g.id = e.usable_glossary_id
        LEFT JOIN starter_vocabulary_entries s ON s.id = e.starter_entry_id
       WHERE c.user_id = ${userId} AND ${stageCondition} AND ${afterCursorCondition} AND ${lemmaPrefixCondition}
       ORDER BY e.lemma COLLATE "C"
       LIMIT ${query.limit}
    `)
    return result.rows.map((row) => ({
      card: { dueDate: row.card_due_date, id: row.card_id, lemma: row.lemma, stage: row.card_stage },
      encounter: convertEncounterRowToDomain(row),
    }))
  }

  public async hasEncounter(userId: number, lemma: string, tx: TransactionContext): Promise<boolean> {
    const result = await resolveDrizzleClient(this._db, tx).execute<{ exists: boolean }>(sql`
      ${this._buildEncountersCte(userId)}
      SELECT EXISTS (SELECT 1 FROM encounters WHERE lemma = ${lemma}) AS exists
    `)
    return result.rows[0]?.exists === true
  }

  public async saveReview(input: SaveVocabularyReviewInput, tx: TransactionContext): Promise<VocabularyCard> {
    const db = resolveDrizzleClient(this._db, tx)
    const values = { dueDate: input.dueDate, lastReviewedAt: input.reviewedAt, stage: input.stageAfter }
    const [card] = await db
      .insert(vocabularyCards)
      .values({ ...values, lemma: input.lemma, userId: input.userId })
      .onConflictDoUpdate({ set: values, target: [vocabularyCards.userId, vocabularyCards.lemma] })
      .returning()
    await db.insert(vocabularyReviews).values({
      activeSeconds: input.activeSeconds,
      cardId: card.id,
      clientReviewId: input.clientReviewId,
      grade: input.grade,
      stageAfter: input.stageAfter,
      stageBefore: input.stageBefore,
      studyDate: input.studyDate,
      userId: input.userId,
    })
    return convertVocabularyCardRowToDomain(card)
  }

  public async summarize(userId: number, today: string, tx?: TransactionContext): Promise<VocabularyCounts> {
    /**
     * findWords・findDueCards は意味が用意できないカードを返さないので、カードの数と次に出す日も encounters と JOIN した usable_cards から出し、一覧・1 回分と食い違わないようにする
     */
    const result = await resolveDrizzleClient(this._db, tx).execute<SummaryRow>(sql`
      ${this._buildEncountersCte(userId)},
      usable_cards AS (
        SELECT c.* FROM vocabulary_cards c JOIN encounters e ON e.lemma = c.lemma WHERE c.user_id = ${userId}
      )
      SELECT
        (SELECT count(*)::int FROM usable_cards WHERE due_date <= ${today}) AS due_count,
        (SELECT count(*)::int FROM encounters e
          WHERE NOT EXISTS (SELECT 1 FROM vocabulary_cards c WHERE c.user_id = ${userId} AND c.lemma = e.lemma)) AS new_count,
        (SELECT count(*)::int FROM vocabulary_reviews
          WHERE user_id = ${userId} AND study_date = ${today} AND stage_before IS NULL) AS new_started_today_count,
        (SELECT count(*)::int FROM usable_cards WHERE stage < ${VOCABULARY_MASTERED_STAGE}) AS learning_count,
        (SELECT count(*)::int FROM usable_cards WHERE stage = ${VOCABULARY_MASTERED_STAGE}) AS mastered_count,
        (SELECT min(due_date)::text FROM usable_cards WHERE due_date > ${today}) AS next_due_date
    `)
    const [row] = result.rows
    return {
      dueCount: row.due_count,
      learningCount: row.learning_count,
      masteredCount: row.mastered_count,
      newCount: row.new_count,
      newStartedTodayCount: row.new_started_today_count,
      nextDueDate: row.next_due_date,
    }
  }

  /**
   * 見出し語ごとの、意味が用意できる最後に出会った場所（encounters）までの CTE。
   *
   * 1. candidates：調べた単語（origin_rank 0）と、提出した挑戦の公開中の問題の用語集（origin_rank 1）と、最初の束（origin_rank 2）を並べる。
   *    最初の束は出会った時刻も本文の位置も無いので、出す順（position）を block_index に入れ、ほかと同じ並べ方で出す順になるようにする
   * 2. resolved：用語集の行が使えるか（残っていて問題が公開中）と、辞書の意味を付け、どちらも無い行を捨てる。最初の束の行は自分の意味を持つので残す
   * 3. encounters：見出し語ごとに、調べた単語 → 用語集 → 最初の束の順に優先し、その中で新しいもの（用語集は本文に出てくる順）を 1 つ選ぶ
   *
   * 意味の無い行を捨ててから選ぶので、最後に調べた場所に意味が無くても、別の場所に意味があればそちらを使う
   */
  private _buildEncountersCte(userId: number): SQL {
    return sql`
      WITH candidates AS (
        SELECT lower(btrim(l.lemma)) AS lemma, l.surface, l.passage_id, l.glossary_entry_id, NULL::int AS starter_entry_id,
               0 AS origin_rank, l.created_at AS encountered_at, 0 AS block_index, 0 AS start_offset, l.id AS tie_id
          FROM attempt_word_lookups l
         WHERE l.user_id = ${userId}
        UNION ALL
        SELECT lower(btrim(g.lemma)), g.surface, g.passage_id, g.id, NULL,
               1, a.submitted_at, g.block_index, g.start_offset, g.id
          FROM reading_attempts a
          JOIN passages p ON p.id = a.passage_id AND p.status = 'published'
          JOIN passage_glossary_entries g ON g.passage_id = a.passage_id
         WHERE a.user_id = ${userId} AND a.status = 'submitted'
        UNION ALL
        SELECT s.lemma, s.surface, NULL, NULL, s.id,
               2, NULL, s.position, 0, s.id
          FROM starter_vocabulary_entries s
      ),
      resolved AS (
        SELECT c.*, g.id AS usable_glossary_id, d.meaning_ja AS dictionary_meaning_ja
          FROM candidates c
          LEFT JOIN passages p ON p.id = c.passage_id
          LEFT JOIN passage_glossary_entries g ON g.id = c.glossary_entry_id AND p.status = 'published'
          LEFT JOIN dictionary_entries d ON d.headword = c.lemma
         WHERE c.starter_entry_id IS NOT NULL OR (p.id IS NOT NULL AND (g.id IS NOT NULL OR d.id IS NOT NULL))
      ),
      encounters AS (
        SELECT DISTINCT ON (lemma) *
          FROM resolved
         ORDER BY lemma, origin_rank, encountered_at DESC, block_index, start_offset, tie_id DESC
      )
    `
  }

  /**
   * encounters の 1 行を新しい単語の中身の材料に変える、SELECT の列の SQL を返す。
   * 列は別名 e（encounters）・p（passages）・g（用語集）・s（最初の束）で書いているので、その別名で FROM・JOIN したクエリの中でだけ使える
   */
  private _selectEncounterColumns(): SQL {
    return sql`
      e.lemma, e.surface, e.dictionary_meaning_ja,
      p.id AS passage_id, p.title AS passage_title,
      CASE WHEN p.status = 'published' THEN p.blocks END AS passage_blocks,
      g.id AS glossary_id, g.block_index AS glossary_block_index, g.start_offset AS glossary_start_offset,
      g.end_offset AS glossary_end_offset, g.surface AS glossary_surface, g.meaning_ja AS glossary_meaning_ja,
      g.note_ja AS glossary_note_ja, g.part_of_speech AS glossary_part_of_speech,
      s.id AS starter_id, s.citation AS starter_citation, s.meaning_ja AS starter_meaning_ja, s.note_ja AS starter_note_ja,
      s.part_of_speech AS starter_part_of_speech, s.sentence AS starter_sentence
    `
  }
}
