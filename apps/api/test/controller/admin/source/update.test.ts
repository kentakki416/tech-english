import request from "supertest"

import { asc, eq, sourceDocuments, sources, sourceTags } from "@repo/db"

import { AdminSourceUpdateController } from "../../../../src/controller/admin/source/update"
import { DrizzleSourceRepository } from "../../../../src/repository/drizzle/source-repository"
import { DrizzleTagRepository } from "../../../../src/repository/drizzle/tag-repository"
import { adminRouter, mountAdminApi } from "../../../../src/routes/admin-router"
import { insertSourceTags, insertTags } from "../../../fixture/source-tag"
import { attachUnhandledExceptionHandler, createTestAdmin, createTestApp } from "../../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../../setup"

import {
  GITHUB_UPDATE_REQUEST,
  insertGitHubSource,
  insertWebsiteSource,
  omitTagIds,
  WEBSITE_UPDATE_REQUEST,
} from "./fixtures"

const sourceRepository = new DrizzleSourceRepository(testDb)
const tagRepository = new DrizzleTagRepository(testDb)

const app = createTestApp()

mountAdminApi(app, adminRouter({
  source: { update: new AdminSourceUpdateController(
    { sourceRepository, tagRepository },
    { sourceWritePolicy: { isWebsiteSourceAllowed: true } },
  ) },
}))
attachUnhandledExceptionHandler(app)

/**
 * production と同じく、サイトのソースを受け付けない設定の app
 */
const productionApp = createTestApp()

mountAdminApi(productionApp, adminRouter({
  source: { update: new AdminSourceUpdateController(
    { sourceRepository, tagRepository },
    { sourceWritePolicy: { isWebsiteSourceAllowed: false } },
  ) },
}))
attachUnhandledExceptionHandler(productionApp)

let adminToken: string

/**
 * ソースの行（`sources` テーブル）を id で読む。無ければ undefined を返す
 */
const selectSource = async (id: number) => {
  const [row] = await testDb.select().from(sources).where(eq(sources.id, id))
  return row
}

/**
 * 取得済み（content_hash と取得した日時がある）のソースの取得文書（`source_documents` テーブルの行）を入れ、入れた行を返す
 */
const insertFetchedDocument = async (sourceId: number, path: string) => {
  const [row] = await testDb.insert(sourceDocuments).values({
    contentHash: "content-hash",
    fetchedAt: new Date("2026-10-10T03:00:00.000Z"),
    path,
    sourceId,
  }).returning()
  return row
}

/**
 * ソースに付いているタグの id を昇順で返す
 */
const selectSourceTagIds = async (sourceId: number): Promise<number[]> => {
  const rows = await testDb
    .select({ tagId: sourceTags.tagId })
    .from(sourceTags)
    .where(eq(sourceTags.sourceId, sourceId))
    .orderBy(asc(sourceTags.tagId))
  return rows.map((row) => row.tagId)
}

/**
 * ソースの取得文書の行（`source_documents` テーブル）を id で読む。無ければ undefined を返す
 */
const selectSourceDocument = async (id: number) => {
  const [row] = await testDb.select().from(sourceDocuments).where(eq(sourceDocuments.id, id))
  return row
}

beforeEach(async () => {
  await cleanupTestData()
  adminToken = (await createTestAdmin()).token
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("PUT /api/admin/source/:id", () => {
  describe("正常系", () => {
    it("website の内容・ライセンス・タグを更新して 200 を返し、is_enabled: true を送っても無効のまま", async () => {
      const website = await insertWebsiteSource()
      const [go, backend] = await insertTags(["go", "backend"])
      const body = {
        ...WEBSITE_UPDATE_REQUEST,
        content_selector: null,
        exclude_selectors: [],
        is_enabled: true,
        license_spdx: "LicenseRef-personal-use",
        license_url: "https://go.dev",
        name: "Go Docs",
        tag_ids: [go.id, backend.id],
      }

      const res = await request(app)
        .put(`/api/admin/source/${website.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send(body)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        ...omitTagIds(body),
        id: website.id,
        is_enabled: false,
        kind: "docs",
        last_collected_at: null,
        site_url: "https://go.dev",
        tags: [
          { id: backend.id, color: backend.color, name: "backend" },
          { id: go.id, color: go.color, name: "go" },
        ],
        created_at: expect.any(String),
        updated_at: expect.any(String),
      })
      expect(await selectSource(website.id)).toMatchObject({
        contentSelector: null,
        excludeSelectors: [],
        isEnabled: false,
        licenseSpdx: "LicenseRef-personal-use",
        licenseUrl: "https://go.dev",
        name: "Go Docs",
      })
      expect(await selectSourceTagIds(website.id)).toEqual([go.id, backend.id])
    })

    it("github に repository・branch・kind・ライセンス・公開ページの URL 規則を送っても捨て、DB のそれらは変わらない", async () => {
      const github = await insertGitHubSource()

      const res = await request(app)
        .put(`/api/admin/source/${github.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          ...GITHUB_UPDATE_REQUEST,
          branch: "canary",
          kind: "github",
          license_spdx: "MIT",
          license_url: "https://github.com/vercel/next.js/blob/canary/license.md",
          name: "React Docs",
          public_url_strip_prefix: null,
          public_url_template: null,
          repository: "vercel/next.js",
        })

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({
        branch: github.branch,
        kind: github.kind,
        license_spdx: github.licenseSpdx,
        license_url: github.licenseUrl,
        name: "React Docs",
        repository: github.repository,
      })
      expect(await selectSource(github.id)).toMatchObject({
        branch: github.branch,
        kind: github.kind,
        licenseSpdx: github.licenseSpdx,
        licenseUrl: github.licenseUrl,
        name: "React Docs",
        publicUrlStripPrefix: github.publicUrlStripPrefix,
        publicUrlTemplate: github.publicUrlTemplate,
        repository: github.repository,
      })
    })

    it("website に site_url・kind を送っても捨て、DB のそれらは変わらない", async () => {
      const website = await insertWebsiteSource()

      const res = await request(app)
        .put(`/api/admin/source/${website.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ ...WEBSITE_UPDATE_REQUEST, kind: "github", site_url: "https://docs.python.org" })

      expect(res.status).toBe(200)
      expect(await selectSource(website.id)).toMatchObject({ kind: website.kind, siteUrl: website.siteUrl })
    })

    it("tag_ids を変えると 200 で、レスポンスと source_tags が新しいタグになる（ほかのソースのタグは変わらない）", async () => {
      const github = await insertGitHubSource()
      const other = await insertWebsiteSource()
      const [react, frontend] = await insertSourceTags(github.id, ["react", "frontend"])
      await insertSourceTags(other.id, ["react", "frontend"])
      const [hooks] = await insertTags(["Hooks"])

      const res = await request(app)
        .put(`/api/admin/source/${github.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ ...GITHUB_UPDATE_REQUEST, tag_ids: [react.id, hooks.id] })

      expect(res.status).toBe(200)
      expect(res.body.tags).toEqual([
        { id: hooks.id, color: hooks.color, name: "Hooks" },
        { id: react.id, color: react.color, name: "react" },
      ])
      expect(await selectSourceTagIds(github.id)).toEqual([react.id, hooks.id])
      expect(await selectSourceTagIds(other.id)).toEqual([react.id, frontend.id])
    })

    it("tag_ids: [] で送るとソースのタグが全部外れる", async () => {
      const github = await insertGitHubSource()
      await insertSourceTags(github.id, ["react", "frontend"])

      const res = await request(app)
        .put(`/api/admin/source/${github.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ ...GITHUB_UPDATE_REQUEST, tag_ids: [] })

      expect(res.status).toBe(200)
      expect(res.body.tags).toEqual([])
      expect(await selectSourceTagIds(github.id)).toEqual([])
    })

    it.each([
      ["include_globs", { include_globs: ["src/content/reference/**/*.md"] }, { includeGlobs: ["src/content/reference/**/*.md"] }],
      ["exclude_globs", { exclude_globs: [] }, { excludeGlobs: [] }],
    ])("github の %s を変えると DB の last_collected_commit_sha が null になる", async (_label, change, columns) => {
      const github = await insertGitHubSource({ lastCollectedCommitSha: "abc123" })

      const res = await request(app)
        .put(`/api/admin/source/${github.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ ...GITHUB_UPDATE_REQUEST, ...change })

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ ...change, last_collected_commit_sha: null })
      expect(await selectSource(github.id)).toMatchObject({ ...columns, lastCollectedCommitSha: null })
    })

    it("github の name・is_enabled だけを変えると last_collected_commit_sha は残る", async () => {
      const github = await insertGitHubSource({ lastCollectedCommitSha: "abc123" })

      const res = await request(app)
        .put(`/api/admin/source/${github.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ ...GITHUB_UPDATE_REQUEST, is_enabled: false, name: "React Docs" })

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ is_enabled: false, last_collected_commit_sha: "abc123", name: "React Docs" })
      expect(await selectSource(github.id)).toMatchObject({
        isEnabled: false,
        lastCollectedCommitSha: "abc123",
        name: "React Docs",
      })
    })

    it("website の content_selector を変えても、取得済みの文書は変わらない", async () => {
      const website = await insertWebsiteSource()
      const document = await insertFetchedDocument(website.id, "/doc/a")

      const res = await request(app)
        .put(`/api/admin/source/${website.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ ...WEBSITE_UPDATE_REQUEST, content_selector: "main" })

      expect(res.status).toBe(200)
      expect(await selectSourceDocument(document.id)).toMatchObject({
        contentHash: "content-hash",
        fetchedAt: new Date("2026-10-10T03:00:00.000Z"),
      })
    })
  })

  describe("異常系", () => {
    it("fetch_type を変えると 400 を返し、DB は変わらない", async () => {
      const github = await insertGitHubSource()

      const res = await request(app)
        .put(`/api/admin/source/${github.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send(WEBSITE_UPDATE_REQUEST)

      expect(res.status).toBe(400)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 400 })
      expect(await selectSource(github.id)).toMatchObject({ fetchType: "github_repository", siteUrl: null })
    })

    it("存在しない tag の id なら 400 と tag_ids の details を返し、ソースもタグも変わらない", async () => {
      const github = await insertGitHubSource()
      const [react] = await insertSourceTags(github.id, ["react"])
      const before = await selectSource(github.id)

      const res = await request(app)
        .put(`/api/admin/source/${github.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ ...GITHUB_UPDATE_REQUEST, name: "React Docs", tag_ids: [react.id + 1000] })

      expect(res.status).toBe(400)
      expect(res.body).toEqual({
        details: [{ code: "tag_not_found", message: expect.any(String), path: ["tag_ids"] }],
        error: expect.any(String),
        status_code: 400,
      })
      expect(await selectSource(github.id)).toEqual(before)
      expect(await selectSourceTagIds(github.id)).toEqual([react.id])
    })

    it.each([
      ["tag_ids に重複がある", { ...GITHUB_UPDATE_REQUEST, tag_ids: [1, 1] }],
      ["tag_ids が 11 個", { ...GITHUB_UPDATE_REQUEST, tag_ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] }],
      ["tag_ids が無い（古い形の tags だけ）", { ...omitTagIds(GITHUB_UPDATE_REQUEST), tags: ["react"] }],
    ])("%sなら 400 を返し、タグは変わらない", async (_label, body) => {
      const github = await insertGitHubSource()
      const [react] = await insertSourceTags(github.id, ["react"])

      const res = await request(app)
        .put(`/api/admin/source/${github.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send(body)

      expect(res.status).toBe(400)
      expect(await selectSourceTagIds(github.id)).toEqual([react.id])
    })

    it("github の include_globs が / で始まると 400 を返し、DB は変わらない", async () => {
      const github = await insertGitHubSource()

      const res = await request(app)
        .put(`/api/admin/source/${github.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ ...GITHUB_UPDATE_REQUEST, include_globs: ["/src/**"] })

      expect(res.status).toBe(400)
      expect(await selectSource(github.id)).toMatchObject({ includeGlobs: github.includeGlobs })
    })

    it("website の license_url が http(s) の URL でなければ 400 を返し、DB は変わらない", async () => {
      const website = await insertWebsiteSource()

      const res = await request(app)
        .put(`/api/admin/source/${website.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ ...WEBSITE_UPDATE_REQUEST, license_url: "javascript:alert(1)" })

      expect(res.status).toBe(400)
      expect(await selectSource(website.id)).toMatchObject({ licenseUrl: website.licenseUrl })
    })

    it("production の設定では website を 400 にし、DB は変わらない", async () => {
      const website = await insertWebsiteSource()

      const res = await request(productionApp)
        .put(`/api/admin/source/${website.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ ...WEBSITE_UPDATE_REQUEST, name: "Go Docs" })

      expect(res.status).toBe(400)
      expect(await selectSource(website.id)).toMatchObject({ name: website.name })
    })

    it("存在しない id なら 404 を返す", async () => {
      const res = await request(app)
        .put("/api/admin/source/999999")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(GITHUB_UPDATE_REQUEST)

      expect(res.status).toBe(404)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 404 })
    })

    it(":id が数値でなければ 400 を返す", async () => {
      const res = await request(app)
        .put("/api/admin/source/abc")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(GITHUB_UPDATE_REQUEST)

      expect(res.status).toBe(400)
    })

    it("Authorization が無ければ 401 を返し、DB は変わらない", async () => {
      const github = await insertGitHubSource()

      const res = await request(app)
        .put(`/api/admin/source/${github.id}`)
        .send({ ...GITHUB_UPDATE_REQUEST, name: "React Docs" })

      expect(res.status).toBe(401)
      expect(await selectSource(github.id)).toMatchObject({ name: "React 公式ドキュメント" })
    })
  })
})
