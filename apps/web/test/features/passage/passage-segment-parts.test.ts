import type { PassageSegmentResponse } from "@repo/api-schema"

import { groupPassageSegmentParts } from "@/features/passage/passage-segment-parts"

/**
 * 「Use (`DELETE ... RETURNING`).」の段落のセグメント
 */
const SEGMENTS: PassageSegmentResponse[] = [
  { can_look_up: true, kind: "word", text: "Use" },
  { kind: "space", text: " " },
  { kind: "punct", text: "(" },
  { kind: "code", text: "DELETE ... RETURNING" },
  { kind: "punct", text: ")." },
]

/**
 * 部品の連なりを、根拠の範囲に入るかと、部品の文字（コードは before・コード・after と、それぞれが根拠の範囲に入るか）の形にする
 */
const describeGroups = (segments: PassageSegmentResponse[], evidence: { end: number, start: number } | null) =>
  groupPassageSegmentParts(segments, evidence).map(group => ({
    isEvidence: group.isEvidence,
    parts: group.parts.map(part => part.isCode
      ? { after: part.after && [part.after.text, part.after.isEvidence], before: part.before && [part.before.text, part.before.isEvidence], code: [part.text, part.isEvidence] }
      : part.text),
  }))

describe("groupPassageSegmentParts", () => {
  describe("正常系", () => {
    it("根拠の範囲が無ければ、コードの前後の約物をコードに移した部品を 1 つの連なりにする", () => {
      expect(describeGroups(SEGMENTS, null)).toEqual([
        { isEvidence: false, parts: ["Use", " ", { after: [").", false], before: ["(", false], code: ["DELETE ... RETURNING", false] }] },
      ])
    })

    it("根拠の範囲がコードと前後の約物を全部含めば、コードの部品も根拠の範囲の連なりに入れる", () => {
      expect(describeGroups(SEGMENTS, { end: 5, start: 2 })).toEqual([
        { isEvidence: false, parts: ["Use", " "] },
        { isEvidence: true, parts: [{ after: [").", true], before: ["(", true], code: ["DELETE ... RETURNING", true] }] },
      ])
    })

    it("根拠の範囲の境がコードと直後の約物の間にあっても、約物はコードの部品に残し、コードだけに根拠の範囲の印を付けて範囲の外の連なりに置く", () => {
      expect(describeGroups(SEGMENTS, { end: 4, start: 0 })).toEqual([
        { isEvidence: true, parts: ["Use", " "] },
        { isEvidence: false, parts: [{ after: [").", false], before: ["(", true], code: ["DELETE ... RETURNING", true] }] },
      ])
    })

    it("根拠の範囲がコードから始まるときは、直前の開き括弧をコードの部品に残し、括弧には根拠の範囲の印を付けない", () => {
      expect(describeGroups(SEGMENTS, { end: 5, start: 3 })).toEqual([
        { isEvidence: false, parts: ["Use", " ", { after: [").", true], before: ["(", false], code: ["DELETE ... RETURNING", true] }] },
      ])
    })
  })
})
