import { sources, sourceTags, tags } from "@repo/db"

import { testDb } from "../../setup"

type TagInsert = typeof tags.$inferInsert

/**
 * タグ（`tags` テーブルの行）を入れ、入れた行を返す。既定は青の React で、overrides で列を上書きする
 */
export const insertTag = async (overrides: Partial<TagInsert> = {}) => {
  const [row] = await testDb
    .insert(tags)
    .values({ color: "blue", name: "React", ...overrides })
    .returning()
  return row
}

/**
 * repository を名前にした GitHub のソース（`sources` テーブルの行）を入れ、入れた行を返す
 */
export const insertSource = async (repository: string) => {
  const [row] = await testDb
    .insert(sources)
    .values({
      branch: "main",
      excludeGlobs: [],
      fetchType: "github_repository",
      includeGlobs: ["docs/**/*.md"],
      kind: "docs",
      licenseSpdx: "MIT",
      licenseUrl: "https://example.com/LICENSE",
      name: repository,
      publicUrlStripPrefix: "",
      publicUrlTemplate: "https://example.com/{path}",
      repository,
    })
    .returning()
  return row
}

/**
 * ソースにタグを付ける（`source_tags` テーブルに行を入れる）
 */
export const attachTag = async (sourceId: number, tagId: number) => {
  await testDb.insert(sourceTags).values({ sourceId, tagId })
}
