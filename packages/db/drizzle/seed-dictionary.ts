/* eslint-disable no-console */
import { sql } from "drizzle-orm"

import { env } from "../migrate/env"
import { createDrizzleClient } from "../src/drizzle/client"
import { dictionaryEntries } from "../src/drizzle/schema/dictionary-entry"

import { convertEjdictLinesToEntries, type EjdictEntry } from "./ejdict"

/**
 * 取り込む英和辞書（EJDict-hand、https://github.com/kujirahand/EJDict）のコミット。取得元の README（このコミット）に
 * 「This is the English-Japanese Dictionary data (Public Domain / No Copyright).」
 * 「これはパブリックドメインの英和辞書データです。」「License: Public Domain CC0」とあり、LICENSE は CC0 1.0 Universal（2026-10-13 に確認）。
 * 版を上げるときは、新しいコミットで同じ記載を確認してから変える
 */
const EJDICT_COMMIT_SHA = "9663055d59a8cb1a35078a71db7a09ff39305828"

/**
 * このコミットの src/ には a.txt〜z.txt があり（release/ は無い）、行は `見出し語<TAB>意味`。
 * 記号・数字で始まる見出し語（`$`、`'em`、`10-4`）は a.txt に入っている
 */
const EJDICT_FILE_LETTERS = "abcdefghijklmnopqrstuvwxyz".split("")

const BATCH_SIZE = 1000

const db = createDrizzleClient({ url: env.DATABASE_URL })

/**
 * EJDict-hand のコミットの、letter で始まる見出し語のファイル（src/{letter}.txt）の raw の URL を作る
 */
const buildEjdictFileUrl = (commitSha: string, letter: string): string =>
  `https://raw.githubusercontent.com/kujirahand/EJDict/${commitSha}/src/${letter}.txt`

/**
 * EJDict-hand のコミットの a.txt〜z.txt を取得し、全ファイルの行を並べる。取得に失敗したら throw する
 */
const fetchEjdictLines = async (commitSha: string): Promise<string[]> => {
  const texts = await Promise.all(
    EJDICT_FILE_LETTERS.map(async (letter) => {
      const url = buildEjdictFileUrl(commitSha, letter)
      const response = await fetch(url)
      if (!response.ok) throw new Error(`Failed to fetch ${url}: HTTP ${response.status}`)
      return response.text()
    }),
  )
  return texts.flatMap((text) => text.split(/\r?\n/))
}

/**
 * 辞書の項目を size 件ずつの組に分ける
 */
const splitIntoBatches = (entries: EjdictEntry[], size: number): EjdictEntry[][] => {
  const batches: EjdictEntry[][] = []
  for (let index = 0; index < entries.length; index += size) {
    batches.push(entries.slice(index, index + size))
  }
  return batches
}

/**
 * 辞書の項目を、BATCH_SIZE 件ずつ dictionary_entries に headword で upsert する（意味が変わった行だけ更新する）
 */
const upsertDictionaryEntries = async (entries: EjdictEntry[]): Promise<void> => {
  // 途中で失敗したときに新旧の版が混ざらないように、全件を 1 トランザクションで書く。
  // 版を上げて EJDict から消えた見出し語の行は、残っても引けるだけで害が無いので消さない
  await db.transaction(async (tx) => {
    for (const batch of splitIntoBatches(entries, BATCH_SIZE)) {
      await tx
        .insert(dictionaryEntries)
        .values(batch)
        .onConflictDoUpdate({
          set: { meaningJa: sql`excluded.meaning_ja`, updatedAt: new Date() },
          setWhere: sql`${dictionaryEntries.meaningJa} IS DISTINCT FROM excluded.meaning_ja`,
          target: dictionaryEntries.headword,
        })
    }
  })
}

/**
 * EJDict-hand を取得して dictionary_entries に upsert し、取得した行数・項目数と、投入後の行数を出力する。NODE_ENV が production でもスキップしない
 */
const seedDictionary = async () => {
  const lines = await fetchEjdictLines(EJDICT_COMMIT_SHA)
  const entries = convertEjdictLinesToEntries(lines)
  console.log(`Fetched EJDict-hand (${EJDICT_COMMIT_SHA}): ${lines.length} lines -> ${entries.length} entries`)
  await upsertDictionaryEntries(entries)
  const dictionaryEntryCount = await db.$count(dictionaryEntries)
  console.log(`Seed dictionary completed: dictionary_entries has ${dictionaryEntryCount} rows`)
}

seedDictionary()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await db.$disconnect()
  })
