import { DrizzleClient, inArray, notInArray, type SQL, sql, starterVocabularyEntries } from "@repo/db"

import type {
  StarterVocabularyPronunciationSource,
  StarterVocabularyReplaceResult,
  StarterVocabularyRepository,
  StarterVocabularySaveInput,
} from "../starter-vocabulary-repository"

/**
 * 教材から写す列（見出し語と時刻を除く全部）のキー
 */
const CONTENT_KEYS = [
  "category",
  "citation",
  "difficulty",
  "meaningJa",
  "noteJa",
  "partOfSpeech",
  "position",
  "sentence",
  "sentenceJa",
  "source",
  "surface",
] as const

const CONTENT_COLUMNS = CONTENT_KEYS.map((key) => starterVocabularyEntries[key])

/**
 * ON CONFLICT DO UPDATE の中で、insert しようとした行（excluded）の列を指す SQL を返す
 */
const buildExcludedColumn = (column: { name: string }): SQL => sql.raw(`excluded."${column.name}"`)

/**
 * 教材から写す列を、insert しようとした行の値で上書きする set
 */
const EXCLUDED_CONTENT = Object.fromEntries(
  CONTENT_KEYS.map((key) => [key, buildExcludedColumn(starterVocabularyEntries[key])]),
) as Record<(typeof CONTENT_KEYS)[number], SQL>

export class DrizzleStarterVocabularyRepository implements StarterVocabularyRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async findPronunciationSources(lemmas: string[]): Promise<StarterVocabularyPronunciationSource[]> {
    if (lemmas.length === 0) return []
    return this._db
      .select({
        lemma: starterVocabularyEntries.lemma,
        partOfSpeech: starterVocabularyEntries.partOfSpeech,
        surface: starterVocabularyEntries.surface,
      })
      .from(starterVocabularyEntries)
      .where(inArray(starterVocabularyEntries.lemma, lemmas))
  }

  public async replaceAll(entries: StarterVocabularySaveInput[], now: Date): Promise<StarterVocabularyReplaceResult> {
    return this._db.transaction(async (tx) => {
      const deleteResult = await tx
        .delete(starterVocabularyEntries)
        .where(notInArray(starterVocabularyEntries.lemma, entries.map((entry) => entry.lemma)))
      const deletedCount = deleteResult.rowCount ?? 0
      if (entries.length === 0) return { deletedCount, savedCount: 0 }
      const saveResult = await tx
        .insert(starterVocabularyEntries)
        .values(entries.map((entry) => ({ ...entry, updatedAt: now })))
        .onConflictDoUpdate({
          set: { ...EXCLUDED_CONTENT, updatedAt: now },
          // 中身が同じ行は書き換えない（updated_at を進めず、直した数にも数えない）
          setWhere: sql`(${sql.join(CONTENT_COLUMNS, sql`, `)}) IS DISTINCT FROM (${sql.join(CONTENT_COLUMNS.map(buildExcludedColumn), sql`, `)})`,
          target: starterVocabularyEntries.lemma,
        })
      return { deletedCount, savedCount: saveResult.rowCount ?? 0 }
    })
  }
}
