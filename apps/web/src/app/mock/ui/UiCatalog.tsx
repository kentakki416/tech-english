"use client"

import { useState } from "react"

import { PathTileIcon } from "@/components/features/path/PathTileIcon"
import { Button, ButtonLink } from "@/components/ui/Button"
import type { ButtonSize, ButtonVariant } from "@/components/ui/button-class-name"
import { Chip } from "@/components/ui/Chip"
import type { ChoiceOptionState } from "@/components/ui/choice-option-state"
import { ChoiceOption } from "@/components/ui/ChoiceOption"
import { DifficultyBadge } from "@/components/ui/DifficultyBadge"
import { IconButton } from "@/components/ui/IconButton"
import { Lumi } from "@/components/ui/Lumi"
import { Panel } from "@/components/ui/Panel"
import { ProgressBar } from "@/components/ui/ProgressBar"
import { SegmentedControl } from "@/components/ui/SegmentedControl"

const VARIANTS: { label: string, value: ButtonVariant }[] = [
  { label: "主要", value: "primary" },
  { label: "副", value: "secondary" },
  { label: "控えめ", value: "ghost" },
  { label: "危険", value: "danger" },
]

const SIZES: ButtonSize[] = ["sm", "md", "lg"]

const TAGS = ["React", "TypeScript", "Docker"]

const RANGE_OPTIONS = [
  { label: "今月", value: "month" },
  { label: "1 年", value: "year" },
] as const

const CHOICE_SAMPLES: { isUserChoice: boolean, label: string, state: ChoiceOptionState }[] = [
  { isUserChoice: false, label: "既定", state: "default" },
  { isUserChoice: false, label: "選択中", state: "selected" },
  { isUserChoice: false, label: "正解", state: "correct" },
  { isUserChoice: true, label: "正解（自分の答え）", state: "correct" },
  { isUserChoice: true, label: "不正解（自分の答え）", state: "wrong" },
  { isUserChoice: false, label: "控えめ（採点の後のほか）", state: "muted" },
]

const PLAY_ICON = <svg aria-hidden className="size-3.5 translate-x-px" fill="currentColor" viewBox="0 0 24 24"><path d="M7 5v14l12-7z" /></svg>

/**
 * UI の部品の見本。ボタン・4 択の選択肢・アイコンのボタン・チップとセグメント・難易度の札と進み具合のバーなどを、状態ごとに並べて表示する
 */
export function UiCatalog() {
  const [selectedTags, setSelectedTags] = useState<string[]>(["React"])
  const [range, setRange] = useState<(typeof RANGE_OPTIONS)[number]["value"]>("month")

  /**
   * 見本のチップの選択を付け外しする
   */
  const toggleTag = (tag: string) =>
    setSelectedTags(current => (current.includes(tag) ? current.filter(item => item !== tag) : [...current, tag]))

  return (
    <div className="mt-8 space-y-8">
      <Panel>
        <h2 className="text-base font-semibold text-fg">ボタン</h2>
        {VARIANTS.map(variant => (
          <div key={variant.value} className="mt-5 flex flex-wrap items-start gap-4">
            <span className="w-14 pt-2 text-xs text-fg-muted">{variant.label}</span>
            {SIZES.map(size => (
              <Button key={size} size={size} variant={variant.value}>{variant.label} {size}</Button>
            ))}
            <Button disabled variant={variant.value}>無効</Button>
            <Button isBusy variant={variant.value}>送信中…</Button>
          </div>
        ))}
        <div className="mt-5 flex flex-wrap items-start gap-4">
          <span className="w-14 pt-2 text-xs text-fg-muted">リンク</span>
          <ButtonLink href="/mock/ui">主要のリンク</ButtonLink>
          <ButtonLink href="/mock/ui" variant="secondary">副のリンク</ButtonLink>
          <ButtonLink href="/mock/ui" variant="ghost">控えめのリンク</ButtonLink>
        </div>
        <div className="mt-5 max-w-sm">
          <Button isBlock size="lg">幅いっぱい</Button>
        </div>
      </Panel>

      <Panel>
        <h2 className="text-base font-semibold text-fg">選択肢（4 択）</h2>
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <ul className="space-y-2.5">
            {CHOICE_SAMPLES.map((sample, index) => (
              <li key={sample.label}>
                <p className="mb-1 text-xs text-fg-muted">{sample.label}</p>
                <ChoiceOption
                  index={index % 4}
                  isUserChoice={sample.isUserChoice}
                  lang="en"
                  state={sample.state}
                  onSelect={sample.state === "default" || sample.state === "selected" ? () => undefined : undefined}
                >
                  is thrown
                </ChoiceOption>
              </li>
            ))}
          </ul>
          <ul className="space-y-2.5">
            {CHOICE_SAMPLES.map((sample, index) => (
              <li key={sample.label}>
                <p className="mb-1 text-xs text-fg-muted">{sample.label}（和文）</p>
                <ChoiceOption
                  index={index % 4}
                  isUserChoice={sample.isUserChoice}
                  lang="ja"
                  state={sample.state}
                  onSelect={sample.state === "default" || sample.state === "selected" ? () => undefined : undefined}
                >
                  古い API キーは、3 月 1 日に無効にされる（これからの予定）
                </ChoiceOption>
              </li>
            ))}
          </ul>
        </div>
      </Panel>

      <Panel>
        <h2 className="text-base font-semibold text-fg">アイコンのボタン</h2>
        <div className="mt-5 flex items-center gap-4">
          <IconButton label="読み上げる（控えめ md）">{PLAY_ICON}</IconButton>
          <IconButton label="読み上げる（控えめ sm）" size="sm">{PLAY_ICON}</IconButton>
          <IconButton label="読み上げる（主要 md）" variant="primary">{PLAY_ICON}</IconButton>
          <IconButton label="読み上げる（主要 sm）" size="sm" variant="primary">{PLAY_ICON}</IconButton>
          <IconButton disabled label="読み上げる（無効）" size="sm" variant="primary">{PLAY_ICON}</IconButton>
        </div>
      </Panel>

      <Panel>
        <h2 className="text-base font-semibold text-fg">チップとセグメント</h2>
        <div className="mt-5 flex flex-wrap gap-2">
          {TAGS.map(tag => (
            <Chip key={tag} isSelected={selectedTags.includes(tag)} onClick={() => toggleTag(tag)}>{tag}</Chip>
          ))}
          <Chip disabled isSelected={false}>無効</Chip>
        </div>
        <div className="mt-5">
          <SegmentedControl label="表示の期間" options={RANGE_OPTIONS} value={range} onChange={setRange} />
        </div>
      </Panel>

      <Panel>
        <h2 className="text-base font-semibold text-fg">難易度の札と進み具合のバー</h2>
        <div className="mt-5 flex flex-wrap gap-2">
          <DifficultyBadge label="Easy" level={1} />
          <DifficultyBadge label="Normal" level={2} />
          <DifficultyBadge label="Hard" level={3} />
        </div>
        <div className="mt-5 space-y-4">
          <ProgressBar label="進み具合（sm）" size="sm" value={0.3} />
          <ProgressBar label="進み具合（md）" value={0.6} />
          <ProgressBar label="進み具合（lg）" size="lg" value={1} />
          <ProgressBar goal={{ icon: <PathTileIcon name="star" /> }} label="着く先のある進み具合（md、届く前）" value={0.6} />
          <ProgressBar goal={{ icon: <PathTileIcon name="star" /> }} label="着く先のある進み具合（lg、届いた）" size="lg" value={1} />
        </div>
      </Panel>

      <Panel>
        <h2 className="text-base font-semibold text-fg">ルミ</h2>
        <div className="mt-5 flex flex-wrap items-end gap-4">
          <Lumi pose="idle" size={120} />
          <Lumi pose="read" size={120} />
          <Lumi pose="think" size={120} />
          <Lumi pose="idle" size={96} />
          <Lumi pose="read" size={64} />
          <Lumi pose="think" size={64} />
          <Lumi isAnimated={false} pose="idle" size={48} />
          <Lumi isAnimated={false} pose="idle" size={32} />
          <Lumi isAnimated={false} pose="read" size={32} />
          <Lumi isAnimated={false} pose="think" size={32} />
        </div>
        <div className="mt-5 flex flex-wrap gap-6">
          <div>
            <p className="text-xs text-fg-muted">黄緑の上</p>
            <div className="mt-2 flex gap-4">
              <div className="rounded-card bg-primary p-3"><Lumi pose="idle" size={96} /></div>
              <div className="rounded-card bg-primary p-3"><Lumi pose="think" size={96} /></div>
            </div>
          </div>
          <div>
            <p className="text-xs text-fg-muted">紙の上</p>
            <div className="mt-2 rounded-card bg-paper p-3"><Lumi pose="read" size={96} /></div>
          </div>
        </div>
      </Panel>
    </div>
  )
}
