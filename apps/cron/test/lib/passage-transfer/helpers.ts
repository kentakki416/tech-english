import type {
  ExistingTransferPassage,
  PassageTransferFile,
  StoredTransferPassage,
  StoredTransferSource,
  TransferPassage,
  TransferSource,
} from "../../../src/lib/passage-transfer"

/**
 * 移す問題 1 件の例（本文・設問・用語集は自作の英文）。overrides で項目を差し替える
 */
export const buildTransferPassage = (overrides: Partial<TransferPassage> = {}): TransferPassage => ({
  attentionReasons: [],
  blocks: [
    { text: "Getting Started", type: "heading" },
    { text: "A small tool reads the config file once and caches the result.", translationJa: "小さな道具は設定ファイルを 1 回だけ読み、結果をキャッシュする。", type: "paragraph" },
  ],
  contentHash: "hash-1",
  difficulty: 1,
  document: { path: "docs/getting-started.md", title: "Getting Started" },
  generatedAt: new Date("2026-12-01T00:00:00.000Z"),
  generationModel: "model-a",
  generationPromptVersion: "v1",
  glossary: [
    { blockIndex: 1, endOffset: 29, lemma: "config", meaningJa: "設定", noteJa: null, partOfSpeech: "名詞", startOffset: 23, surface: "config" },
  ],
  needsAttention: false,
  publishedAt: new Date("2026-12-05T00:00:00.000Z"),
  questions: [
    {
      choices: ["It reads the file every time.", "It reads the file once.", "It never reads the file.", "It deletes the file."],
      choicesJa: ["毎回読む", "1 回だけ読む", "読まない", "消す"],
      correctChoiceIndex: 1,
      evidenceBlockIndex: 1,
      evidenceQuote: "reads the config file once",
      explanationJa: "本文に 1 回だけ読むとある",
      orderIndex: 0,
      prompt: "How often does the tool read the config file?",
      promptJa: "道具は設定ファイルをどのくらい読むか",
      targetGlossaryIndex: null,
      type: "detail",
      verificationChoiceIndex: 1,
    },
    {
      choices: ["設定", "記録", "画面", "命令"],
      choicesJa: null,
      correctChoiceIndex: 0,
      evidenceBlockIndex: 1,
      evidenceQuote: "config file",
      explanationJa: "config は設定のこと",
      orderIndex: 1,
      prompt: "What does \"config\" mean here?",
      promptJa: "ここでの config の意味は",
      targetGlossaryIndex: 0,
      type: "vocabulary",
      verificationChoiceIndex: 0,
    },
  ],
  reviewedAt: new Date("2026-12-04T00:00:00.000Z"),
  sourceCommitSha: "abc123",
  sourcePath: "docs/getting-started.md",
  sourceRetrievedAt: new Date("2026-11-30T00:00:00.000Z"),
  timeLimitSeconds: 180,
  title: "Getting Started",
  wordCount: 120,
  ...overrides,
})

/**
 * 移すソースの例（GitHub のリポジトリ）。overrides で項目を差し替える
 */
export const buildTransferSource = (overrides: Partial<TransferSource> = {}): TransferSource => ({
  branch: "main",
  contentSelector: null,
  excludeGlobs: [],
  excludeSelectors: [],
  fetchType: "github_repository",
  includeGlobs: ["docs/**/*.md"],
  kind: "docs",
  licenseSpdx: "MIT",
  licenseUrl: "https://example.com/LICENSE",
  name: "Example Docs",
  publicUrlStripPrefix: null,
  publicUrlTemplate: null,
  repository: "example/docs",
  siteUrl: null,
  tags: [{ color: "blue", name: "Frontend" }],
  ...overrides,
})

/**
 * DB にあるソースの例（buildTransferSource に id を付けたもの）
 */
export const buildStoredSource = (overrides: Partial<StoredTransferSource> = {}): StoredTransferSource => ({
  ...buildTransferSource(),
  id: 10,
  ...overrides,
})

/**
 * DB にある公開中の問題の例
 */
export const buildStoredPassage = (overrides: Partial<StoredTransferPassage> = {}): StoredTransferPassage => ({
  id: 100,
  passage: buildTransferPassage(),
  source: buildStoredSource(),
  ...overrides,
})

/**
 * 移す先にある同じ問題の例（公開中で、buildTransferPassage と同じ中身）
 */
export const buildExistingPassage = (overrides: Partial<ExistingTransferPassage> = {}): ExistingTransferPassage => ({
  id: 200,
  contentHash: "hash-1",
  hasAttempts: false,
  published: { passage: buildTransferPassage(), source: buildStoredSource({ id: 20 }) },
  publishedAt: new Date("2026-12-05T00:00:00.000Z"),
  status: "published",
  ...overrides,
})

/**
 * 移す先で公開中でない同じ問題の例（overrides で状態と公開日時を決める）
 */
export const buildUnpublishedExistingPassage = (
  overrides: Pick<ExistingTransferPassage, "publishedAt" | "status"> & Partial<ExistingTransferPassage>,
): ExistingTransferPassage => buildExistingPassage({ published: null, ...overrides })

/**
 * 移す JSON の例（ソース 1 件・問題 1 件）
 */
export const buildTransferFile = (overrides: Partial<PassageTransferFile> = {}): PassageTransferFile => ({
  exportedAt: new Date("2026-12-20T00:00:00.000Z"),
  formatVersion: 1,
  sources: [{ ...buildTransferSource(), passages: [buildTransferPassage()] }],
  ...overrides,
})
