"use client"

import Image, { getImageProps } from "next/image"
import { useState } from "react"

import { useIsCharacterMotionStopped } from "@/components/ui/character-motion"
import { MotionSettingLumi } from "@/components/ui/MotionSettingLumi"
import { Panel } from "@/components/ui/Panel"
import { SegmentedControl } from "@/components/ui/SegmentedControl"

const SIZE_OPTIONS = [
  { label: "48px", value: "48" },
  { label: "96px", value: "96" },
  { label: "120px", value: "120" },
  { label: "160px", value: "160" },
] as const

type ProposalSizeOption = (typeof SIZE_OPTIONS)[number]["value"]

const PROPOSAL_POSES = [
  { label: "待機（まばたき・揺れ）", pose: "idle" },
  { label: "喜ぶ", pose: "celebrate" },
  { label: "励ます", pose: "encourage" },
  { label: "考え中・読み込み中", pose: "think" },
] as const

type ProposalPose = (typeof PROPOSAL_POSES)[number]["pose"]

export const CHARACTER_PROPOSALS = [
  {
    id: "hex",
    appeal: "フード・伏せた目・牙のある笑みで、ハッカーの不敵さを出す。丸い頭と大きな目でかわいさも残す",
    concept: "フードをかぶった夜型のヤモリ。虫（バグ）を食べるデバッガーで、縦長の瞳でコードの穴を見つける。名前は 16 進数（hex）から",
    name: "ヘックス（Hex）",
    relation: "ライバル寄りの相棒。前はルミ（ホタル＝虫）を狙っていたが、今はコードのバグだけを食べる。どちらも夏の夜の生き物",
  },
  {
    id: "rook",
    appeal: "黒い羽・斜めの眉・なびく黄緑のスカーフで、無口でクールな参謀の雰囲気。知的さが学習に合う",
    concept: "聞いた言葉をまねて覚えるカラス。英語のシャドーイングの名人。名前はミヤマガラス（rook）とチェスの駒から",
    name: "ルーク（Rook）",
    relation: "夜の相棒。ルミが明かりで照らし、ルークがその光で英文を読む",
  },
  {
    id: "ping",
    appeal: "メカ・ガジェット・SF の好みに刺さる。顔が画面なので表情を足しやすく、読み込み中の進みも顔に出せる",
    concept: "顔が端末の画面の小さな探査ドローン。目と口は画面の光で、下の光で浮く。名前はネットワークの ping から",
    name: "ピング（Ping）",
    relation: "後輩の相棒。ルミの明かりの点滅を信号として受け取り、ルミを追って飛ぶ",
  },
] as const

type ProposalId = (typeof CHARACTER_PROPOSALS)[number]["id"]

export const CHARACTER_PROPOSAL_GALLERY_ID = "character-proposals"

/**
 * キャラクターの案 1 つ（id）の札の、ページ内リンクの行き先の id を返す
 */
export const buildCharacterProposalAnchorId = (id: ProposalId): string => `character-proposal-${id}`

const REDUCED_MOTION_MEDIA = "(prefers-reduced-motion: reduce)"

/**
 * 案の pose の静止画（SVG）の URL を返す
 */
const buildProposalStillSrc = (id: ProposalId, pose: ProposalPose): string => `/characters/proposals/${id}/${id}-${pose}.svg`

/**
 * 案の pose の動く版（SVG の中の CSS で動く）の URL を返す
 */
const buildProposalMotionSrc = (id: ProposalId, pose: ProposalPose): string => `/characters/proposals/${id}/${id}-${pose}-motion.svg`

/**
 * キャラクターの案 id の pose の絵を size の大きさで描く。isAnimated なら動く版を出し、OS の動きを減らす設定がオンなら静止画に替える。設定の「キャラクターの動きを止める」がオンなら、isAnimated に関わらず静止画にする
 */
function ProposalImage({ id, isAnimated = true, pose, size }: { id: ProposalId, isAnimated?: boolean, pose: ProposalPose, size: number }) {
  const isCharacterMotionStopped = useIsCharacterMotionStopped()
  const imageProps = {
    className: "shrink-0 select-none",
    draggable: false,
    height: size,
    unoptimized: true,
    width: size,
  } as const

  if (!isAnimated || isCharacterMotionStopped) return <Image {...imageProps} alt="" src={buildProposalStillSrc(id, pose)} />

  const { props: motionImgProps } = getImageProps({ ...imageProps, alt: "", src: buildProposalMotionSrc(id, pose) })
  return (
    <picture className="contents">
      <source className="hidden" media={REDUCED_MOTION_MEDIA} srcSet={buildProposalStillSrc(id, pose)} />
      <img {...motionImgProps} alt="" />
    </picture>
  )
}

/**
 * ルミのほかのキャラクターの案を、案ごとの説明・感情ごとの動く版と静止画・ルミとの並びで出す
 */
export function CharacterProposalGallery() {
  const [sizeOption, setSizeOption] = useState<ProposalSizeOption>("120")
  const size = Number(sizeOption)

  return (
    <section aria-labelledby="character-proposal-gallery-heading" className="mt-10" id={CHARACTER_PROPOSAL_GALLERY_ID}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-fg" id="character-proposal-gallery-heading">キャラクターの案</h2>
          <p className="mt-1 text-sm text-fg-muted">ルミのほかの候補です。少しかっこいい要素を足した 3 案を、ルミと同じ 2D のベクターで描いています。感情ごとに、左が動く版、右が静止画（動きを減らす設定の絵）です。</p>
        </div>
        <SegmentedControl label="案の大きさ" options={SIZE_OPTIONS} value={sizeOption} onChange={setSizeOption} />
      </div>

      <Panel as="div" className="mt-5">
        <h3 className="text-sm font-semibold text-fg">ルミと並べる</h3>
        <div className="mt-3 flex flex-wrap items-end gap-6">
          <figure className="flex flex-col items-center gap-2">
            <MotionSettingLumi pose="idle" size={size} />
            <figcaption className="text-xs text-fg-muted">ルミ</figcaption>
          </figure>
          {CHARACTER_PROPOSALS.map(proposal => (
            <figure className="flex flex-col items-center gap-2" key={proposal.id}>
              <ProposalImage id={proposal.id} pose="idle" size={size} />
              <figcaption className="text-xs text-fg-muted">{proposal.name}</figcaption>
            </figure>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-6 rounded-lg bg-primary p-4">
          <MotionSettingLumi isAnimated={false} pose="idle" size={size} />
          {CHARACTER_PROPOSALS.map(proposal => (
            <ProposalImage id={proposal.id} isAnimated={false} key={proposal.id} pose="idle" size={size} />
          ))}
        </div>
        <p className="mt-2 text-xs text-fg-muted">下の段は、ボードの完了のマスの黄緑の上に置いたときの見え方（静止画）です。</p>
      </Panel>

      <ul className="mt-6 grid gap-6">
        {CHARACTER_PROPOSALS.map(proposal => (
          <li key={proposal.id} id={buildCharacterProposalAnchorId(proposal.id)}>
            <Panel as="div">
              <h3 className="text-base font-semibold text-fg">{proposal.name}</h3>
              <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-[8rem_1fr]">
                <dt className="text-fg-muted">コンセプト</dt>
                <dd className="text-fg">{proposal.concept}</dd>
                <dt className="text-fg-muted">刺さるところ</dt>
                <dd className="text-fg">{proposal.appeal}</dd>
                <dt className="text-fg-muted">ルミとの関係</dt>
                <dd className="text-fg">{proposal.relation}</dd>
              </dl>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {PROPOSAL_POSES.map(({ label, pose }) => (
                  <li className="rounded-lg bg-canvas p-3" key={pose}>
                    <p className="text-xs text-fg-muted">{label}</p>
                    <div className="mt-2 flex flex-wrap items-end justify-around gap-3">
                      <ProposalImage id={proposal.id} pose={pose} size={size} />
                      <ProposalImage id={proposal.id} isAnimated={false} pose={pose} size={Math.min(size, 64)} />
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          </li>
        ))}
      </ul>
    </section>
  )
}
