import type { GrammarExample } from "@repo/api-schema"

type ExampleSegments = GrammarExample["en_segments"]

export type ExampleCodeLine = {
  segments: ExampleSegments | null
  text: string
}

const joinExampleText = (segments: ExampleSegments): string => segments.map(segment => segment.text).join("")

/**
 * 例文の英文がそのまま入っている行だけに、学ぶ部分の印を付ける。英文が入っていない `code`（教材の検査で注意を出す）は印なしで出す
 */
export const buildExampleCodeLines = (example: Pick<GrammarExample, "code" | "en_segments">): ExampleCodeLine[] => {
  if (example.code === null) return []
  const plain = joinExampleText(example.en_segments)
  return example.code.split("\n").map(line => {
    const start = line.indexOf(plain)
    if (start < 0) return { segments: null, text: line }
    return {
      segments: [
        { highlight: false, text: line.slice(0, start) },
        ...example.en_segments,
        { highlight: false, text: line.slice(start + plain.length) },
      ].filter(segment => segment.text !== ""),
      text: line,
    }
  })
}
