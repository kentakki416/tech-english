import {
  GRAMMAR_NOTE_TONE_TITLES,
  type GrammarCatalogBlock,
  type GrammarCatalogChapter,
  type GrammarCatalogExample,
  type GrammarCatalogExercise,
  type GrammarCatalogFigure,
  type GrammarCatalogRun,
  type GrammarCatalogSection,
} from "@repo/domain"

/**
 * 穴埋めの正解に `and/or` のような半角の `/` が入りうるので、正解どうしは全角の ／ で区切る
 */
const ANSWER_SEPARATOR = " ／ "

/**
 * 文の中で続くバッククォートのうち、いちばん長い並びの数を返す（無ければ 0）
 */
const countLongestBacktickRun = (text: string): number =>
  Math.max(0, ...(text.match(/`+/g) ?? []).map((backticks) => backticks.length))

/**
 * 文を、中のバッククォートの並びより 1 つ多いバッククォートで囲んだインラインコードにする
 */
const formatInlineCode = (text: string): string => {
  const delimiter = "`".repeat(countLongestBacktickRun(text) + 1)
  /**
   * 端のバッククォートは区切りとつながるので、空白を挟む。Markdown は中身の両端が空白なら 1 つずつ削るので、挟んだ空白は残らず、端の空白も消えない
   */
  const padding = /^[ `]|[ `]$/.test(text) ? " " : ""
  return `${delimiter}${padding}${text}${padding}${delimiter}`
}

/**
 * コードを、中のバッククォートの並びより長い（3 つ以上の）バッククォートで囲んだコードブロックにする
 */
const formatCodeBlock = (code: string, lang: string | null): string => {
  const fence = "`".repeat(Math.max(3, countLongestBacktickRun(code) + 1))
  return [`${fence}${lang ?? ""}`, code, fence].join("\n")
}

/**
 * 段落・箇条書き・表のセルの文字の並びを、強調を `**` で囲み、コードをインラインコードにした Markdown の 1 行にする
 */
const formatRuns = (runs: readonly GrammarCatalogRun[]): string =>
  runs
    .map((run) => {
      const text = run.code ? formatInlineCode(run.text) : run.text
      return run.bold ? `**${text}**` : text
    })
    .join("")

/**
 * 表の行を、セルを `|` で区切った Markdown の 1 行にする。セルの中の `|` は表の区切りと読まれないように `\|` にする
 */
const formatTableRow = (cells: readonly GrammarCatalogRun[][]): string =>
  `| ${cells.map((cell) => formatRuns(cell).replace(/\|/g, "\\|")).join(" | ")} |`

/**
 * 例文を、場面の説明・英文（学ぶ部分を `**` で囲む）・コード・和訳の行にする
 */
const formatExample = (example: GrammarCatalogExample): string =>
  [
    `例文${example.contextJa ? `（${example.contextJa}）` : ""}：${example.enSegments.map((segment) => (segment.highlight ? `**${segment.text}**` : segment.text)).join("")}`,
    ...(example.code === null ? [] : [formatCodeBlock(example.code, null)]),
    `訳：${example.ja}`,
  ].join("\n")

/**
 * 図を、構文図なら文と区切りごとの役割と説明の行に、挿絵なら代わりの文と説明の行にする
 */
const formatFigure = (figure: GrammarCatalogFigure): string => {
  if (figure.kind === "illustration") {
    return [`図（挿絵）：${figure.alt}`, ...(figure.captionJa === null ? [] : [`説明：${figure.captionJa}`])].join("\n")
  }
  return [
    `図：${figure.sentence}`,
    "",
    ...figure.segments.map((segment) => `- ${segment.text}：${segment.labelJa}`),
    "",
    `説明：${figure.captionJa}`,
  ].join("\n")
}

/**
 * 節の本文の 1 ブロックを Markdown にする。見出しは 1 段下げ、注意書きは見出しの名前を付けた引用にする
 */
const formatBlock = (block: GrammarCatalogBlock): string => {
  switch (block.type) {
  /**
   * 節の見出しを `##` で出すので、本文の見出しはその下の段にする
   */
  case "heading":
    return `${"#".repeat(block.level + 1)} ${block.text}`
  case "paragraph":
    return formatRuns(block.runs)
  case "list":
    return block.items.map((item, index) => `${block.ordered ? `${index + 1}.` : "-"} ${formatRuns(item)}`).join("\n")
  case "table":
    return [formatTableRow(block.header), `|${" --- |".repeat(block.header.length)}`, ...block.rows.map(formatTableRow)].join("\n")
  case "code":
    return formatCodeBlock(block.text, block.lang)
  case "example":
    return formatExample(block.example)
  case "figure":
    return formatFigure(block.figure)
  case "note":
    return [`**${GRAMMAR_NOTE_TONE_TITLES[block.tone]}**`, ...block.blocks.map(formatBlock)]
      .join("\n\n")
      .split("\n")
      .map((line) => (line === "" ? ">" : `> ${line}`))
      .join("\n")
  }
}

/**
 * 確認問題を、答える前に見てよい項目（問い・場面の説明・文・選択肢や並べ替える語・ヒント）だけの Markdown にする。
 * 正解（answer・answers・accepted）と解説（explanation_ja・mistake_ja）は出さない。見出しは headingLevel 段の `#` で「問 {exerciseNumber}」と書く
 */
const formatExercise = ({
  exercise,
  exerciseNumber,
  headingLevel,
}: {
  exercise: GrammarCatalogExercise
  exerciseNumber: number
  headingLevel: number
}): string => {
  const questionLines = ((): string[] => {
    switch (exercise.type) {
    case "choice":
      return [`文：${exercise.sentence}`, "", ...exercise.choices.map((choice, index) => `${index + 1}. ${choice}`)]
    case "fill_blank":
      return [`文：${exercise.sentence}`]
    case "reorder":
      return [`語：${exercise.tokens.map((token) => formatInlineCode(token)).join(" ")}`]
    }
  })()
  return [
    /**
     * 設問のキーは正解の語で名付けたものが多い（`consists-of` など）ので、見出しにはキーを出さず、画面と同じ「問 N」にする
     */
    `${"#".repeat(headingLevel)} 問 ${exerciseNumber}`,
    "",
    ...(exercise.contextJa === null ? [] : [`場面：${exercise.contextJa}`]),
    `問い：${exercise.promptJa}`,
    ...questionLines,
    ...(exercise.hintJa === null ? [] : ["", `ヒント：${exercise.hintJa}`]),
  ].join("\n")
}

/**
 * 確認問題の正解を、「問 {exerciseNumber}」・設問のキー・正解の 1 行にする。4 択は確認問題の出力と同じ 1 から数えた番号と選択肢、
 * 並べ替えは語を空白でつないだ文、穴埋めは正解になる言い方。正解が 2 つ以上なら ANSWER_SEPARATOR で区切る
 */
const formatExerciseAnswer = (exercise: GrammarCatalogExercise, exerciseNumber: number): string => {
  const answer = ((): string => {
    switch (exercise.type) {
    case "choice":
      return `${exercise.answer + 1}. ${exercise.choices[exercise.answer]}`
    case "fill_blank":
      return exercise.accepted.join(ANSWER_SEPARATOR)
    case "reorder":
      return exercise.answers.map((tokens) => tokens.join(" ")).join(ANSWER_SEPARATOR)
    }
  })()
  return `- 問 ${exerciseNumber}（${exercise.key}）: ${answer}`
}

/**
 * 章の見出し（`#`。章の通し番号・名前・キー）を作る
 */
const formatChapterHeading = (chapter: GrammarCatalogChapter): string => `# 第 ${chapter.number} 章 ${chapter.title}（${chapter.key}）`

/**
 * 節の見出し（`##`。`{章の番号}-{節の番号}`・節の名前・節のキー）を作る
 */
const formatSectionHeading = (chapter: GrammarCatalogChapter, section: GrammarCatalogSection): string =>
  `## ${chapter.number}-${section.number} ${section.title}（${section.key}）`

/**
 * 章末テストの見出し（`##`。章末テストの名前とキー）を作る
 */
const formatTestHeading = (chapter: GrammarCatalogChapter): string => `## ${chapter.test.title}（${chapter.test.key}）`

/**
 * 章を、節ごとの要約・本文・確認問題と章末テストの、正解と解説を除いた Markdown にする（作者以外が正解を見ずに解くため）
 */
export const formatChapterExercises = (chapter: GrammarCatalogChapter): string =>
  `${[
    formatChapterHeading(chapter),
    ...chapter.sections.flatMap((section) => [
      formatSectionHeading(chapter, section),
      section.summary,
      ...section.blocks.map(formatBlock),
      "### 確認問題",
      ...section.exercises.map((exercise, index) => formatExercise({ exercise, exerciseNumber: index + 1, headingLevel: 4 })),
    ]),
    formatTestHeading(chapter),
    ...chapter.test.exercises.map((exercise, index) => formatExercise({ exercise, exerciseNumber: index + 1, headingLevel: 3 })),
  ].join("\n\n")}\n`

/**
 * 章の確認問題と章末テストの正解だけを、節・章末テストごとに「問 N」・設問のキー・正解の行で並べた Markdown にする（解いた後に照らすため）
 */
export const formatChapterAnswers = (chapter: GrammarCatalogChapter): string =>
  `${[
    `${formatChapterHeading(chapter)}の正解`,
    ...chapter.sections.flatMap((section) => [formatSectionHeading(chapter, section), section.exercises.map((exercise, index) => formatExerciseAnswer(exercise, index + 1)).join("\n")]),
    formatTestHeading(chapter),
    chapter.test.exercises.map((exercise, index) => formatExerciseAnswer(exercise, index + 1)).join("\n"),
  ].join("\n\n")}\n`
