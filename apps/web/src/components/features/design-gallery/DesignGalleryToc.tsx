"use client"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { LUMI_POSES } from "@/components/ui/lumi-poses"
import { Panel } from "@/components/ui/Panel"
import { defineClassNames } from "@/libs/class-names"

import { buildEvolutionProposalAnchorId, CHARACTER_EVOLUTION_GALLERY_ID, EVOLUTION_PROPOSALS } from "./CharacterEvolutionGallery"
import { buildCharacterProposalAnchorId, CHARACTER_PROPOSAL_GALLERY_ID, CHARACTER_PROPOSALS } from "./CharacterProposalGallery"
import { EFFECT_SAMPLES } from "./effect-samples"
import { buildEffectAnchorId, EFFECT_GALLERY_ID } from "./EffectGallery"
import { GAME_DEPTH_SAMPLES } from "./game-depth-samples"
import { buildGameDepthAnchorId, GAME_DEPTH_GALLERY_ID } from "./GameDepthGallery"
import { buildLumiPoseAnchorId, LUMI_POSE_GALLERY_ID } from "./LumiPoseGallery"

const LINK_CLASS = defineClassNames(`inline-flex min-h-11 items-center underline decoration-line-strong underline-offset-4 hover:decoration-primary ${FOCUS_RING_CLASS}`)

const TOC_SECTIONS = [
  {
    id: LUMI_POSE_GALLERY_ID,
    isCodeLabel: true,
    items: LUMI_POSES.map(pose => ({ anchorId: buildLumiPoseAnchorId(pose), label: pose })),
    title: "ルミのポーズ",
  },
  {
    id: CHARACTER_PROPOSAL_GALLERY_ID,
    isCodeLabel: false,
    items: [
      ...CHARACTER_PROPOSALS.map(proposal => ({ anchorId: buildCharacterProposalAnchorId(proposal.id), label: proposal.name })),
      { anchorId: CHARACTER_EVOLUTION_GALLERY_ID, label: "育つ相棒の案" },
      ...EVOLUTION_PROPOSALS.map(proposal => ({ anchorId: buildEvolutionProposalAnchorId(proposal.id), label: proposal.isRecommended ? `${proposal.name}・推奨` : proposal.name })),
    ],
    title: "キャラクターの案",
  },
  {
    id: EFFECT_GALLERY_ID,
    isCodeLabel: false,
    items: EFFECT_SAMPLES.map(sample => ({ anchorId: buildEffectAnchorId(sample.id), label: sample.title })),
    title: "演出の部品",
  },
  {
    id: GAME_DEPTH_GALLERY_ID,
    isCodeLabel: false,
    items: GAME_DEPTH_SAMPLES.map(sample => ({ anchorId: buildGameDepthAnchorId(sample.id), label: sample.title })),
    title: "立体とゲーム",
  },
] as const

/**
 * デザインの頁の目次。区画（ルミのポーズ・キャラクターの案・演出の部品・立体とゲームの手触り）と、その中の見本 1 つずつへのページ内リンクを並べる
 */
export function DesignGalleryToc() {
  return (
    <nav aria-labelledby="design-gallery-toc-heading" className="mt-6">
      <Panel as="div">
        <h2 className="text-sm font-semibold text-fg" id="design-gallery-toc-heading">目次</h2>
        <ul className="mt-1 grid gap-2">
          {TOC_SECTIONS.map(section => (
            /**
              * 640px 未満は区画の名前の後ろに見本を続けて折り返し、375px でも「演出の部品」を最初の画面に入れる
              */
            <li key={section.id} className="sm:grid sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-start sm:gap-4">
              <a className={`${LINK_CLASS} text-sm font-semibold text-fg max-sm:mr-4`} href={`#${section.id}`}>{section.title}</a>
              <ul className="max-sm:inline sm:flex sm:flex-wrap sm:gap-x-4">
                {section.items.map(item => (
                  <li key={item.anchorId} className="max-sm:mr-4 max-sm:inline-block">
                    <a className={`${LINK_CLASS} text-sm text-fg-muted ${section.isCodeLabel ? "font-code" : ""}`} href={`#${item.anchorId}`}>{item.label}</a>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Panel>
    </nav>
  )
}
