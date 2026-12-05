import { buildLumiMotionSvg } from "../../../scripts/lumi-motion/build-lumi-motion-svg"

const STILL_WITH_EYE = [
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 240 240\" class=\"lumi lumi--idle\">",
  "<title id=\"lumi-idle-title\">ルミ</title>",
  "<defs></defs>",
  "<g class=\"lumi-lantern\">",
  "<circle cx=\"166\" cy=\"182\" r=\"29\"/>",
  "</g>",
  "<g class=\"lumi-eye lumi-eye-l\">",
  "<ellipse cx=\"98\" cy=\"106\" rx=\"14\" ry=\"17\"/>",
  "<g class=\"lumi-pupil\"><ellipse cx=\"100\" cy=\"109\" rx=\"9.5\" ry=\"12\"/></g>",
  "</g>",
  "</svg>",
  "",
].join("\n")

const CSS = "/*\n * 説明\n */\n.lumi-lid { transform: translateY(-44px); }\n\n.lumi-pupil { animation: none; }\n"

describe("buildLumiMotionSvg", () => {
  describe("正常系", () => {
    it("title の次の行に、コメントと空行を除いた CSS を style として足す", () => {
      const motion = buildLumiMotionSvg(STILL_WITH_EYE, CSS)

      expect(motion).toContain("</title>\n<style>\n.lumi-lid { transform: translateY(-44px); }\n.lumi-pupil { animation: none; }\n</style>\n<defs>")
    })

    it("明かりの最初の円から、2 左・4 上・半径 9 小さい芯を lumi-lantern の最後に足す", () => {
      const motion = buildLumiMotionSvg(STILL_WITH_EYE, CSS)

      expect(motion).toContain("<circle cx=\"166\" cy=\"182\" r=\"29\"/>\n<circle class=\"lumi-lantern-core\" cx=\"164\" cy=\"178\" r=\"20\" fill=\"#fbffe6\" filter=\"url(#lumi-idle-blur3)\"/>\n</g>")
    })

    it("白目の楕円から、1.5 広げた切り抜きとまぶたの板とまつ毛を、黒目の後に足す", () => {
      const motion = buildLumiMotionSvg(STILL_WITH_EYE, CSS)

      expect(motion).toContain("<clipPath id=\"lumi-idle-eyeclip-l\"><ellipse cx=\"98\" cy=\"106\" rx=\"15.5\" ry=\"18.5\"/></clipPath>")
      expect(motion).toContain("<path d=\"M78 65.2 H118 V114 Q98 132 78 114 Z\" fill=\"url(#lumi-idle-lid)\"/>")
      expect(motion).toContain("<path d=\"M82 113 Q98 127.1 114 113\" fill=\"none\" stroke=\"#1d1a45\" stroke-width=\"3.2\" stroke-linecap=\"round\"/>")
      expect(motion.indexOf("class=\"lumi-lid\"")).toBeGreaterThan(motion.indexOf("class=\"lumi-pupil\""))
    })

    it("目の無いポーズにはまぶたを足さない", () => {
      const still = STILL_WITH_EYE.replace(/<g class="lumi-eye lumi-eye-l">[\s\S]*?<\/g>\n<\/g>\n/, "")

      expect(buildLumiMotionSvg(still, CSS)).not.toContain("class=\"lumi-lid\"")
    })

    it("足したもの以外は静止画のまま", () => {
      const motion = buildLumiMotionSvg(STILL_WITH_EYE, CSS)
      const removed = motion
        .replace(/<style>[\s\S]*?<\/style>\n/, "")
        .replace(/<circle class="lumi-lantern-core"[^>]*\/>\n/, "")
        .replace(/<clipPath[\s\S]*?<\/g><\/g>\n/, "")

      expect(removed).toBe(STILL_WITH_EYE)
    })
  })

  describe("異常系", () => {
    it("動く版（style を持つ）を渡すと throw する", () => {
      const motion = buildLumiMotionSvg(STILL_WITH_EYE, CSS)

      expect(() => buildLumiMotionSvg(motion, CSS)).toThrow("動く版ではなく静止画を渡す")
    })

    it("lumi-lantern が無いと throw する", () => {
      const still = STILL_WITH_EYE.replace("lumi-lantern", "lumi-body")

      expect(() => buildLumiMotionSvg(still, CSS)).toThrow("lumi-lantern の g が無い")
    })

    it("ルートに lumi--{ポーズ} が無いと throw する", () => {
      const still = STILL_WITH_EYE.replace("class=\"lumi lumi--idle\"", "class=\"lumi\"")

      expect(() => buildLumiMotionSvg(still, CSS)).toThrow("lumi--{ポーズ}")
    })

    it("白目の楕円に rx が無いと throw する", () => {
      const still = STILL_WITH_EYE.replace(" rx=\"14\"", "")

      expect(() => buildLumiMotionSvg(still, CSS)).toThrow("rx の属性が無い")
    })

    it("白目の楕円の cx が数でないと throw する", () => {
      const still = STILL_WITH_EYE.replace("<ellipse cx=\"98\"", "<ellipse cx=\"98px\"")

      expect(() => buildLumiMotionSvg(still, CSS)).toThrow("cx が数でない")
    })
  })
})
