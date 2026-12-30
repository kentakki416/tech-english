"use client"

import { useState } from "react"

import { MOCK_BLOCKS, MOCK_DICTIONARY, MOCK_GLOSSARY } from "@/libs/mock-data"

import { PassageReader } from "../_components/PassageReader"

const DEMO_BLOCKS = [MOCK_BLOCKS[0], MOCK_BLOCKS[5]]

const DEMO_GLOSSARY = MOCK_GLOSSARY.filter(entry => entry.blockIndex === 5).map(entry => ({ ...entry, blockIndex: 1 }))

/**
 * 読解の本文の見本。出典と残り時間の帯の下に、2 つの段落を、単語の意味と段落の「訳」が使える本文として表示する
 */
export function SignInDemo() {
  const [translatedBlocks, setTranslatedBlocks] = useState<Set<number>>(new Set())

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-[0_30px_80px_rgb(0_0_0/0.35)]">
      <div className="flex items-center gap-2 border-b border-line px-4 py-2.5 text-xs text-fg-muted">
        <span className="rounded border border-primary/40 px-1.5 py-px text-[11px] text-primary">Docs</span>
        React 公式ドキュメント
        <span className="ml-auto tabular-nums text-fg">残り 4:12</span>
      </div>
      <div className="px-1 pt-6 pb-2 sm:px-3">
        <PassageReader
          blocks={DEMO_BLOCKS}
          dictionary={MOCK_DICTIONARY}
          fontSize="sm"
          glossary={DEMO_GLOSSARY}
          translatedBlocks={translatedBlocks}
          onToggleTranslation={(blockIndex) => {
            setTranslatedBlocks((value) => {
              const nextTranslatedBlocks = new Set(value)
              if (nextTranslatedBlocks.has(blockIndex)) nextTranslatedBlocks.delete(blockIndex)
              else nextTranslatedBlocks.add(blockIndex)
              return nextTranslatedBlocks
            })
          }}
        />
      </div>
      <p className="border-t border-line px-4 py-3 text-xs leading-relaxed text-fg-muted">
        単語をクリックすると、この文での意味が出ます。段落番号の下の「訳」で和訳に切り替わります。
      </p>
    </div>
  )
}
