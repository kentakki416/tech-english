import { defineClassNames } from "@/libs/class-names"

/**
 * transition は行き先の状態の値が使われるので、沈む時間（80ms）をここの `active:` に書き、戻りの時間（180ms）と動かす性質（transition-property）は地の状態に書く。
 * 地の色も移すかと戻りの行き過ぎが、押せる物ごとに違うため
 */
const PRESS_MOTION_CLASS = "cursor-pointer shadow-pressable active:translate-y-(--depth) active:shadow-pressable-pressed active:duration-[80ms] active:ease-out"

/**
 * 押せる物（厚み 4〜6px）が地の状態へ戻る動き。厚みと影と、ホバーで替える地の色を 180ms で移し、少し行き過ぎてから止める。
 * 動きを減らす設定では、厚みと影を動かさずに切り替え、地の色の移りだけを残す
 */
export const PRESSABLE_TRANSITION_CLASS = defineClassNames("duration-[180ms] ease-spring transition-[translate,box-shadow,background-color] motion-reduce:transition-[background-color]")

/**
 * 押せる物（ボタン・選択肢・ナビの札など、厚み 4〜6px）の立体と押す動き。押すと厚み（--depth）の分だけ沈み、離すと PRESSABLE_TRANSITION_CLASS の動きで戻る。
 * 厚みの量 --depth・色 --wall は部品の要素に置き、面の光と縁の光は FACE_LIGHT_CLASS で付ける。沈んでも周りを動かさないよう、厚みの分だけ下に余白を取る
 */
export const PRESSABLE_CLASS = defineClassNames(`${PRESS_MOTION_CLASS} mb-(--depth) ${PRESSABLE_TRANSITION_CLASS}`)

/**
 * 厚みが 10px を超える押せる物（ボードのマス）の立体と押す動き。PRESSABLE_CLASS と同じ立体と押す動きで、戻りの行き過ぎを小さくし（厚みが大きいほど行き過ぎの px が増えるため）、地の色は移さない。
 * 動きを減らす設定では、沈むのを動きにせず押した瞬間に切り替える
 */
export const DEEP_PRESSABLE_CLASS = defineClassNames(`${PRESS_MOTION_CLASS} mb-(--depth) duration-[180ms] ease-back transition-[translate,box-shadow] motion-reduce:transition-none`)

/**
 * 押している間の形を、押していなくても出す（見本・選んだまま沈めておく選択肢）
 */
export const PRESSED_CLASS = defineClassNames("mb-(--depth) translate-y-(--depth) shadow-pressable-pressed")

/**
 * 押せる物の面の光。地の色（`bg-*`）に白の縦のグラデーションを重ねて上ほど明るくし、上の縁の光（--rim）の強さを面の明るさに合わせる。
 * bright は黄緑などの明るい面、dark は暗い面に使う
 */
export const FACE_LIGHT_CLASS = defineClassNames({
  bright: "bg-linear-to-b from-white/30 to-white/0 to-60% [--rim:rgb(255_255_255/0.6)]",
  dark: "bg-linear-to-b from-white/[0.07] to-white/0 to-60% [--rim:rgb(255_255_255/0.1)]",
})
