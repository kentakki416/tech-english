import { Panel } from "@/components/ui/Panel"

import { CharacterSampleImage } from "./CharacterSampleImage"

const EVOLUTION_POSES = [
  { label: "通常（まばたき・揺れ）", pose: "idle" },
  { label: "喜ぶ", pose: "celebrate" },
  { label: "励ます", pose: "encourage" },
  { label: "考え中", pose: "think" },
] as const

type EvolutionPose = (typeof EVOLUTION_POSES)[number]["pose"]

type EvolutionStage = 1 | 2 | 3

export const EVOLUTION_PROPOSALS = [
  {
    id: "bit",
    concept: "データの 1 ビットの粒の子。角の丸い立方体の体に、0 と 1 で点滅するアンテナの粒を立てる。学ぶほど粒が集まり、名前も育つ",
    growth: "ビット（1 粒）→ バイト（8 粒が集まった 2×2×2 の体）→ ギガ（大きな体と、周りを回るデータの輪）",
    isRecommended: true,
    name: "ビット（Bit）",
    personality: "素直で好奇心が強い。新しい単語を覚えるとアンテナの粒が光る",
    relation: "かわいさ寄りの相棒。ルミの明かりと同じ黄緑のアンテナの粒で、ルミに合図を送る",
    /**
     * 成長の段階の絵の一覧。段階の絵を描いた案だけが中身を持つ
     */
    stages: [
      { label: "段階 1：ビット（1 粒）", note: "はじめから", stage: 1 },
      { label: "段階 2：バイト（8 粒）", note: "累計 100 XP（毎日学んで 2 日目）", stage: 2 },
      { label: "段階 3：ギガ（データの輪）", note: "累計 1,000 XP（約 3 週間）", stage: 3 },
    ],
  },
  {
    id: "bash",
    concept: "シェル（殻）を背負うヤドカリ。ヤドカリが育つと大きな殻に引っ越すことと、コマンドを打つ「シェル」を掛けた。名前はシェルの bash から",
    growth: "キーキャップの殻 → 端末の窓の殻 → サーバーの殻。殻とともに体とはさみが大きくなり、最後の段階で眉が付いて頼もしい顔になる",
    isRecommended: false,
    name: "バッシュ（Bash）",
    personality: "慎重で物知り。はさみでキーを打つのが速く、わからないことは調べてから答える",
    relation: "夜の相棒。ルミの明かりを端末の画面の光として受け取る。ルミと並べても、置き換えてもよい",
    stages: [
      { label: "段階 1：キーキャップの殻", note: "はじめから", stage: 1 },
      { label: "段階 2：端末の窓の殻", note: "累計 100 XP（毎日学んで 2 日目）", stage: 2 },
      { label: "段階 3：サーバーの殻", note: "累計 1,000 XP（約 3 週間）", stage: 3 },
    ],
  },
  {
    id: "brace",
    concept: "波かっこ { } の角を持つ子竜。コンパイラの教科書の表紙の竜から。しっぽの先はセミコロン。名前は波かっこ（curly brace）から",
    growth: "子竜 → 翼の竜（翼と角が伸びる）→ 大きな翼と胸の光の核を持つ竜",
    isRecommended: false,
    name: "ブレイス（Brace）",
    personality: "負けず嫌いで元気。間違えるとしっぽを振って、すぐにやり直す",
    relation: "かっこよさ寄りの相棒。角・翼・しっぽの先に、ルミと同じ黄緑の光を持つ",
    stages: [],
  },
] as const

type EvolutionProposalId = (typeof EVOLUTION_PROPOSALS)[number]["id"]

export const CHARACTER_EVOLUTION_GALLERY_ID = "character-evolution-proposals"

/**
 * 育つ相棒の案 1 つ（id）の札の、ページ内リンクの行き先の id を返す
 */
export const buildEvolutionProposalAnchorId = (id: EvolutionProposalId): string => `character-evolution-${id}`

/**
 * 育つ相棒の案 id の段階 stage・ポーズ pose の絵の URL（拡張子を除く）を返す
 */
export const buildEvolutionSrcBase = (id: EvolutionProposalId, stage: EvolutionStage, pose: EvolutionPose): string => `/characters/proposals/${id}/${id}-s${stage}-${pose}`

/**
 * 学びに合わせて段階が進む相棒の案を、案ごとの説明・最初の段階の 4 ポーズ（動く版と静止画）・段階の絵を描いた案の成長の 3 段階で出す
 */
export function CharacterEvolutionGallery({ size }: { size: number }) {
  return (
    <div className="mt-10" id={CHARACTER_EVOLUTION_GALLERY_ID}>
      <h3 className="text-base font-semibold text-fg">育つ相棒の案</h3>
      <p className="mt-1 text-sm text-fg-muted">学びに合わせて段階が進み、姿が変わるデジタルの世界の相棒の 3 案です。陰影・ハイライト・厚みで 3D 感を出しています。推奨はビットで、ビットとバッシュは成長の 3 段階も並べています。ルミ・以前の 3 案との並びは、この区画の頭にあります。</p>

      <ul className="mt-6 grid gap-6">
        {EVOLUTION_PROPOSALS.map(proposal => (
          <li key={proposal.id} id={buildEvolutionProposalAnchorId(proposal.id)}>
            <Panel as="div">
              <h4 className="text-base font-semibold text-fg">
                {proposal.name}
                {proposal.isRecommended && <span className="ml-2 text-sm text-primary">推奨</span>}
              </h4>
              <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-[8rem_1fr]">
                <dt className="text-fg-muted">題材</dt>
                <dd className="text-fg">{proposal.concept}</dd>
                <dt className="text-fg-muted">性格</dt>
                <dd className="text-fg">{proposal.personality}</dd>
                <dt className="text-fg-muted">育ち方</dt>
                <dd className="text-fg">{proposal.growth}</dd>
                <dt className="text-fg-muted">ルミとの関係</dt>
                <dd className="text-fg">{proposal.relation}</dd>
              </dl>
              {proposal.stages.length > 0 && (
                <ol aria-label={`${proposal.name}の成長の段階`} className="mt-4 grid grid-cols-3 gap-2 sm:gap-4">
                  {proposal.stages.map(({ label, note, stage }) => (
                    <li className="flex flex-col items-center gap-2 rounded-lg bg-canvas p-2 text-center sm:p-3" key={stage}>
                      <CharacterSampleImage size={Math.min(size, 96)} srcBase={buildEvolutionSrcBase(proposal.id, stage, "idle")} />
                      <p className="text-xs text-fg">{label}</p>
                      <p className="text-xs text-fg-muted">{note}</p>
                    </li>
                  ))}
                </ol>
              )}
              <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {EVOLUTION_POSES.map(({ label, pose }) => (
                  <li className="rounded-lg bg-canvas p-3" key={pose}>
                    <p className="text-xs text-fg-muted">{label}</p>
                    <div className="mt-2 flex flex-wrap items-end justify-around gap-3">
                      <CharacterSampleImage size={size} srcBase={buildEvolutionSrcBase(proposal.id, 1, pose)} />
                      <CharacterSampleImage isAnimated={false} size={Math.min(size, 64)} srcBase={buildEvolutionSrcBase(proposal.id, 1, pose)} />
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          </li>
        ))}
      </ul>
    </div>
  )
}
