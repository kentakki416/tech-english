type GroupRange = { closeStart: number, start: number }

type Insertion = { index: number, text: string }

type EyeSide = "l" | "r"

const LASH_COLOR = "#1d1a45"

/**
 * 数を小数第 1 位に丸めた文字にする
 */
const formatRoundedToTenth = (value: number): string => String(Math.round(value * 10) / 10)

/**
 * SVG のタグの属性（name）の値を数で返す。属性が無い・数でなければ throw する
 */
const readNumberAttribute = (tag: string, name: string): number => {
  const match = tag.match(new RegExp(`\\s${name}="([^"]*)"`))
  if (!match) throw new Error(`${name} の属性が無い：${tag}`)
  const value = Number(match[1])
  if (!Number.isFinite(value)) throw new Error(`${name} が数でない：${tag}`)
  return value
}

/**
 * SVG の中で class に className を持つ最初の g の、開きタグの位置と閉じタグの位置を返す。無ければ null、閉じていなければ throw する。
 * 中の g の入れ子は、開きと閉じを数えて飛ばす
 */
const findGroupRange = (svg: string, className: string): GroupRange | null => {
  const groupStart = svg.search(new RegExp(`<g\\b[^>]*\\bclass="(?:[^"]*\\s)?${className}(?:\\s[^"]*)?"`))
  if (groupStart === -1) return null
  const tagPattern = /<g\b[^>]*?(\/?)>|<\/g>/g
  tagPattern.lastIndex = groupStart
  let depth = 0
  for (let match = tagPattern.exec(svg); match !== null; match = tagPattern.exec(svg)) {
    if (match[0] === "</g>") {
      depth -= 1
      if (depth === 0) return { closeStart: match.index, start: groupStart }
    } else if (match[1] !== "/") {
      depth += 1
    }
  }
  throw new Error(`${className} の g が閉じていない`)
}

/**
 * g の範囲の中で、最初の tagName のタグを返す。無ければ throw する
 */
const findFirstTag = (svg: string, range: GroupRange, tagName: string): string => {
  const match = svg.slice(range.start, range.closeStart).match(new RegExp(`<${tagName}\\b[^>]*>`))
  if (!match) throw new Error(`${tagName} が g の中に無い`)
  return match[0]
}

/**
 * 明かりの円（lanternCircle）の位置と大きさから、明かりの芯の円（ぼかし付き）のタグを作る
 */
const buildLanternCore = (lanternCircle: string, pose: string): string => {
  const cx = readNumberAttribute(lanternCircle, "cx")
  const cy = readNumberAttribute(lanternCircle, "cy")
  const r = readNumberAttribute(lanternCircle, "r")
  return `<circle class="lumi-lantern-core" cx="${formatRoundedToTenth(cx - 2)}" cy="${formatRoundedToTenth(cy - 4)}" r="${formatRoundedToTenth(r - 9)}" fill="#fbffe6" filter="url(#lumi-${pose}-blur3)"/>\n`
}

/**
 * 白目（eyeWhite）の位置と大きさから、片側（side）の目のまぶたとまつげを、白目で切り抜いた g にして作る
 */
const buildEyeLid = (eyeWhite: string, pose: string, side: EyeSide): string => {
  const cx = readNumberAttribute(eyeWhite, "cx")
  const cy = readNumberAttribute(eyeWhite, "cy")
  const rx = readNumberAttribute(eyeWhite, "rx")
  const ry = readNumberAttribute(eyeWhite, "ry")
  const left = formatRoundedToTenth(cx - rx - 6)
  const right = formatRoundedToTenth(cx + rx + 6)
  const lidEdgeY = formatRoundedToTenth(cy + 0.47 * ry)
  const lashY = formatRoundedToTenth(cy + 0.41 * ry)
  return [
    /**
     * 切り抜きを白目ちょうどにすると、白目の縁の画素が輪になって見えるので、1.5 広げる
     */
    `<clipPath id="lumi-${pose}-eyeclip-${side}"><ellipse cx="${formatRoundedToTenth(cx)}" cy="${formatRoundedToTenth(cy)}" rx="${formatRoundedToTenth(rx + 1.5)}" ry="${formatRoundedToTenth(ry + 1.5)}"/></clipPath>`,
    `<g clip-path="url(#lumi-${pose}-eyeclip-${side})"><g class="lumi-lid">`,
    `<path d="M${left} ${formatRoundedToTenth(cy - 2.4 * ry)} H${right} V${lidEdgeY} Q${formatRoundedToTenth(cx)} ${formatRoundedToTenth(cy + 1.53 * ry)} ${left} ${lidEdgeY} Z" fill="url(#lumi-${pose}-lid)"/>`,
    `<path d="M${formatRoundedToTenth(cx - rx - 2)} ${lashY} Q${formatRoundedToTenth(cx)} ${formatRoundedToTenth(cy + 1.24 * ry)} ${formatRoundedToTenth(cx + rx + 2)} ${lashY}" fill="none" stroke="${LASH_COLOR}" stroke-width="3.2" stroke-linecap="round"/>`,
    "</g></g>\n",
  ].join("\n")
}

/**
 * CSS からコメントと空行を除き、各行の前後の空白を詰める。動く版の 1 枚ごとに同じ CSS を埋め込むので軽くする（gzip 後 1 枚 0.3〜0.4KB）
 */
const compactCss = (css: string): string =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .join("\n")

/**
 * 静止画の SVG のルートの class（`lumi lumi--{ポーズ}`）から、ポーズの名前を読む。無ければ throw する
 */
const readPose = (stillSvg: string): string => {
  const pose = stillSvg.match(/<svg\b[^>]*\bclass="lumi lumi--([a-z-]+)"/)?.[1]
  if (!pose) throw new Error("ルートの svg に class=\"lumi lumi--{ポーズ}\" が無い")
  return pose
}

/**
 * ルミの静止画に、動きの CSS（style）・明かりの芯・まぶたを足した動く版の SVG を作る。絵の形と色は変えない。
 * 目を持たないポーズ（閉じた目の表情）にはまぶたを足さない。静止画の形が決まりと違えば throw する
 */
export const buildLumiMotionSvg = (stillSvg: string, css: string): string => {
  if (stillSvg.includes("<style")) throw new Error("動く版ではなく静止画を渡す")
  const pose = readPose(stillSvg)
  const titleEnd = stillSvg.indexOf("</title>\n")
  if (titleEnd === -1) throw new Error("title の後に改行が無い")
  const lanternRange = findGroupRange(stillSvg, "lumi-lantern")
  if (!lanternRange) throw new Error("lumi-lantern の g が無い")
  /**
   * XML のパーサを使わず文字列で差し込む。パーサは属性の順と空白を書き直し、静止画との差分が絵と関係なく大きくなるため
   */
  const insertions: Insertion[] = [
    { index: titleEnd + "</title>\n".length, text: `<style>\n${compactCss(css)}\n</style>\n` },
    { index: lanternRange.closeStart, text: buildLanternCore(findFirstTag(stillSvg, lanternRange, "circle"), pose) },
  ]
  for (const side of ["l", "r"] as const) {
    const eyeRange = findGroupRange(stillSvg, `lumi-eye-${side}`)
    if (eyeRange) insertions.push({ index: eyeRange.closeStart, text: buildEyeLid(findFirstTag(stillSvg, eyeRange, "ellipse"), pose, side) })
  }
  /**
   * 後ろの位置から差し込み、先に差し込んだ文字で残りの位置がずれないようにする
   */
  return insertions
    .sort((a, b) => b.index - a.index)
    .reduce((svg, { index, text }) => `${svg.slice(0, index)}${text}${svg.slice(index)}`, stillSvg)
}
