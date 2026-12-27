import { buildPassageTransferFile, formatExportReport, formatImportPlan, planPassageImport } from "../../../src/lib/passage-transfer"

import {
  buildExistingPassage,
  buildStoredPassage,
  buildStoredSource,
  buildTransferFile,
  buildTransferPassage,
  buildTransferSource,
  buildUnpublishedExistingPassage,
} from "./helpers"

describe("formatExportReport", () => {
  it("接続先・件数・書き出した問題と、書き出さなかった問題を並べる", () => {
    const storedPassages = [
      buildStoredPassage({ id: 1 }),
      buildStoredPassage({
        id: 2,
        passage: buildTransferPassage({ contentHash: "private", title: "Private" }),
        source: buildStoredSource({ id: 12, fetchType: "website", licenseSpdx: "LicenseRef-personal-use", repository: null, siteUrl: "https://blog.example.com" }),
      }),
    ]
    const built = buildPassageTransferFile(storedPassages, new Date("2026-12-20T00:00:00.000Z"))

    expect(formatExportReport(storedPassages, built, { outPath: "/tmp/passages.json", sourceDatabase: "localhost:5433/dev" })).toEqual([
      "source database: localhost:5433/dev",
      "wrote 1 passages from 1 sources to /tmp/passages.json",
      "  #1 [difficulty 1] Getting Started — 2 questions, 1 glossary entries (Example Docs)",
      "excluded (personal-use license; never put into a deployed environment):",
      "  #2 Private",
    ])
  })
})

describe("formatImportPlan", () => {
  const context = { exportedAt: new Date("2026-12-20T00:00:00.000Z"), target: "db.example.com:5432/app" }

  it("確かめるだけの実行では、書き込むときに付ける --apply --target を出す", () => {
    const plan = planPassageImport(buildTransferFile(), { passages: [], sources: [], tagNames: [] })

    expect(formatImportPlan(plan, { ...context, apply: false })).toEqual([
      "target database: db.example.com:5432/app",
      "file: exported at 2026-12-20T00:00:00.000Z, 1 sources, 1 passages",
      "sources:",
      "  insert     Example Docs (github:example/docs) tags +Frontend",
      "tags:",
      "  insert     Frontend (blue)",
      "passages:",
      "  insert     [difficulty 1] Getting Started — 2 questions, 1 glossary entries (Example Docs)",
      "warnings: correct choice at least 20% longer than every wrong choice (not blocked; fix the choices before deploying):",
      "  (none)",
      "summary: insert 1, replace 0, unchanged 0, skip 0",
      "dry run: nothing was written. To write, run again with --apply --target=db.example.com:5432/app",
    ])
  })

  it("書き込んだ実行では書いた接続先を出し、飛ばした問題に理由を付ける", () => {
    const plan = planPassageImport(
      buildTransferFile({ sources: [{ ...buildTransferFile().sources[0], passages: [buildTransferPassage({ title: "Renamed" })] }] }),
      { passages: [buildExistingPassage({ hasAttempts: true })], sources: [buildStoredSource({ id: 20 })], tagNames: ["Frontend"] },
    )
    const lines = formatImportPlan(plan, { ...context, apply: true })

    expect(lines).toContain("  (no new tags)")
    expect(lines).toContain("  skip       #200 [difficulty 1] Renamed — 2 questions, 1 glossary entries (Example Docs) — has attempts, so not replaced; fix it in admin")
    expect(lines[lines.length - 1]).toBe("applied to db.example.com:5432/app")
  })

  it("正解の選択肢がほかのどれよりも 2 割以上長い語義以外の設問を、問題ごとに設問の番号で警告に並べ、件数と操作は変えない", () => {
    const [detailQuestion, vocabularyQuestion] = buildTransferPassage().questions
    const longCorrectChoice = "It reads the config file a single time and then reuses the cached result."
    const conspicuousDetail = { ...detailQuestion, choices: detailQuestion.choices.map((choice, index) => (index === 1 ? longCorrectChoice : choice)) }
    const conspicuousVocabulary = { ...vocabularyQuestion, choices: ["設定ファイルに書かれた値の全体", "記録", "画面", "命令"] }
    const plan = planPassageImport(
      buildTransferFile({
        sources: [{
          ...buildTransferSource(),
          passages: [
            buildTransferPassage({ questions: [conspicuousDetail, vocabularyQuestion] }),
            buildTransferPassage({
              contentHash: "hash-2",
              questions: [{ ...detailQuestion, orderIndex: 1 }, { ...conspicuousDetail, orderIndex: 2 }, { ...conspicuousVocabulary, orderIndex: 0 }],
              title: "Caching",
            }),
          ],
        }],
      }),
      { passages: [buildExistingPassage({ hasAttempts: true })], sources: [buildStoredSource({ id: 20 })], tagNames: ["Frontend"] },
    )
    const lines = formatImportPlan(plan, { ...context, apply: false })
    const warningsStart = lines.indexOf("warnings: correct choice at least 20% longer than every wrong choice (not blocked; fix the choices before deploying):")

    expect(lines.slice(warningsStart + 1, warningsStart + 3)).toEqual(["  #200 Getting Started (Example Docs): Q1", "  Caching (Example Docs): Q3"])
    expect(lines[warningsStart + 3]).toBe("summary: insert 1, replace 0, unchanged 0, skip 1")
  })

  it("書かないソースには違う項目を、置き換える・飛ばす問題には理由を付ける", () => {
    const plan = planPassageImport(
      buildTransferFile({
        sources: [{
          ...buildTransferSource({ name: "Renamed Docs" }),
          passages: [buildTransferPassage({ title: "Changed" }), buildTransferPassage({ contentHash: "hash-2", title: "Hidden" })],
        }],
      }),
      {
        passages: [
          buildExistingPassage(),
          buildUnpublishedExistingPassage({ id: 201, contentHash: "hash-2", publishedAt: new Date("2026-12-05T00:00:00.000Z"), status: "draft" }),
        ],
        sources: [buildStoredSource({ id: 20 })],
        tagNames: ["Frontend"],
      },
    )
    const lines = formatImportPlan(plan, { ...context, apply: false })

    expect(lines).toContain("  differs    Renamed Docs (github:example/docs) name — not updated; change it in admin")
    expect(lines).toContain("  replace    #200 [difficulty 1] Changed — 2 questions, 1 glossary entries (Renamed Docs) — content differs")
    expect(lines).toContain(
      "  skip       #201 [difficulty 1] Hidden — 2 questions, 1 glossary entries (Renamed Docs) — unpublished in the target, so not published again; publish it in admin",
    )
  })
})
