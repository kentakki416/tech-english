import type { AttemptBlock } from "@repo/api-schema"

import { formatScrollRegionLabel } from "@/libs/format"

/**
 * 読解の本文のブロックごとに、コードの区画の読み上げの名前を blocks と同じ順に返す。コード以外のブロックは undefined にする。
 * 名前は「コード：いちばん近い前の見出し・言語」の形にし（最初の見出しより前のコードは言語だけ）、
 * 同じ名前のコードが本文に 2 つ以上あるときは、その名前の中で上から何番目かを「コード：Usage・ts・2 番目」の形で足す
 */
export const listPassageCodeLabels = (blocks: AttemptBlock[]): (string | undefined)[] => {
  let sectionHeading = ""
  const codeTitles = blocks.map(block => {
    /**
     * 見出しはインラインコードのバッククォートを除いて画面に出すので、text ではなくセグメントをつなぐ
     */
    if (block.type === "heading") sectionHeading = block.segments.map(segment => segment.text).join("")
    return block.type === "code" ? [sectionHeading, block.lang ?? ""] : undefined
  })
  const codeCountByLabel = new Map<string, number>()
  for (const titles of codeTitles) {
    if (titles === undefined) continue
    const label = formatScrollRegionLabel("コード", titles)
    codeCountByLabel.set(label, (codeCountByLabel.get(label) ?? 0) + 1)
  }
  const lastOrdinalByLabel = new Map<string, number>()
  return codeTitles.map(titles => {
    if (titles === undefined) return undefined
    const label = formatScrollRegionLabel("コード", titles)
    if (codeCountByLabel.get(label) === 1) return label
    const ordinal = (lastOrdinalByLabel.get(label) ?? 0) + 1
    lastOrdinalByLabel.set(label, ordinal)
    return formatScrollRegionLabel("コード", [...titles, `${ordinal} 番目`])
  })
}
