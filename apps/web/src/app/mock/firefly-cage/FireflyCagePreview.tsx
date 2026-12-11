"use client"

import { type CSSProperties, useRef, useState } from "react"

import {
  FIREFLY_CAGE_ASPECT,
  FIREFLY_CAGE_BASE_RATIO,
  FIREFLY_CAGE_OPEN_MS,
  FireflyCage,
  type FireflyCageState,
} from "@/components/features/path/FireflyCage"
import { Button } from "@/components/ui/Button"
import { Lumi } from "@/components/ui/Lumi"
import { LUMI_GROUND_RATIO } from "@/components/ui/lumi-poses"
import { readPrefersReducedMotion } from "@/libs/prefers-reduced-motion"

const CAGE_HEIGHT = 52

const LUMI_SIZE = 84

const TILE = { height: 80, width: 96 }

const STAGE = { height: 240, width: 240 }

type Side = "left" | "right"

/**
 * 報酬のマスの上に置く絵（籠・ルミ）の位置と大きさの style を返す。マスの上面の中心からのずれ（左のマスの値。右のマスは x の符号を逆にする）に、
 * 足元（groundRatio）を合わせて置く
 */
const buildPosition = (side: Side, x: number, y: number, width: number, height: number, groundRatio: number): CSSProperties => {
  const sign = side === "left" ? 1 : -1
  return {
    height,
    left: STAGE.width / 2 + sign * x - width / 2,
    top: STAGE.height / 2 + y - height * groundRatio,
    width,
  }
}

/**
 * 報酬のマス 1 つと、その上の蛍籠（state の形）とルミを、左右のマス（side）の置き方で表示する
 */
function RewardTile({ side, state }: { side: Side, state: FireflyCageState }) {
  const cageWidth = CAGE_HEIGHT * FIREFLY_CAGE_ASPECT
  return (
    <div className="relative rounded-card bg-surface" style={{ height: STAGE.height, width: STAGE.width }}>
      <div
        className="absolute rounded-tile bg-primary"
        style={{ height: TILE.height, left: (STAGE.width - TILE.width) / 2, top: (STAGE.height - TILE.height) / 2, width: TILE.width }}
      />
      <div className="absolute" style={buildPosition(side, -22, -12, cageWidth, CAGE_HEIGHT, FIREFLY_CAGE_BASE_RATIO)}>
        <FireflyCage className="size-full" state={state} />
      </div>
      <div className="absolute" style={buildPosition(side, 24, 6, LUMI_SIZE, LUMI_SIZE, LUMI_GROUND_RATIO)}>
        <Lumi pose="idle" size={LUMI_SIZE} />
      </div>
    </div>
  )
}

/**
 * 蛍籠の見本。「開く」ボタンで開く動きを繰り返し見られる籠と、閉じた形・開いた形、報酬のマスの上に置いた形を表示する
 */
export function FireflyCagePreview() {
  const [state, setState] = useState<FireflyCageState>("closed")
  const timerRef = useRef<number | null>(null)

  /**
   * 籠の開く動きを最初から流し直す。前の再生の open への切り替え（timerRef）を取り消して閉じた形に戻し、次の描画で opening にして、
   * FIREFLY_CAGE_OPEN_MS 後に open にする。動きを減らす設定では、ボードと同じく closed から直接 open にする（屋根と胴が 200ms で消える）
   */
  const replayOpening = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    /**
     * 同じ class を付け直しても CSS のアニメーションは最初から流れないので、1 度外す
     */
    setState("closed")
    requestAnimationFrame(() => {
      if (readPrefersReducedMotion()) {
        setState("open")
        return
      }
      setState("opening")
      timerRef.current = window.setTimeout(() => setState("open"), FIREFLY_CAGE_OPEN_MS)
    })
  }

  return (
    <>
      <section className="mt-8">
        <h2 className="text-base font-semibold text-fg">開く動き</h2>
        <Button className="mt-3" variant="secondary" onClick={replayOpening}>開く</Button>
        <div className="mt-6 flex items-end gap-12">
          <FireflyCage className="h-[52px]" state={state} />
          <FireflyCage className="h-[156px]" state={state} />
        </div>
      </section>
      <section className="mt-12">
        <h2 className="text-base font-semibold text-fg">閉じた形と開いた形</h2>
        <div className="mt-6 flex items-end gap-12">
          <FireflyCage className="h-[156px]" state="closed" />
          <FireflyCage className="h-[156px]" state="open" />
        </div>
      </section>
      <section className="mt-12">
        <h2 className="text-base font-semibold text-fg">報酬のマスの上（左のマス・右のマス・開いた籠を残した完了のマス）</h2>
        <div className="mt-6 flex flex-wrap gap-6">
          <RewardTile side="left" state="closed" />
          <RewardTile side="right" state="closed" />
          <RewardTile side="left" state="open" />
        </div>
      </section>
    </>
  )
}
