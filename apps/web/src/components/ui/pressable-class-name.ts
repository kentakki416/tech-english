import { defineClassNames } from "@/libs/class-names"

/**
 * transition は行き先の状態の値が使われるので、沈む時間（80ms）をここの `active:` に書き、戻りの時間（180ms）と動かす性質（transition-property）は地の状態に書く。
 * 地の色も移すかと戻りの行き過ぎが、押せる物ごとに違うため
 */
const PRESS_MOTION_CLASS = "cursor-pointer active:translate-y-(--depth) active:shadow-pressable-pressed active:duration-[80ms] active:ease-out"

/**
 * 押せる物（厚み 4〜6px）の厚みと影を 180ms、地の色を 80ms で移す。曲線は使う側で付ける。
 * 動きを減らす設定では、厚みと影を動かさずに切り替え、地の色だけを 80ms の ease-out で移す
 */
const PRESSABLE_TRANSITION_TIMING_CLASS = "transition-[translate,box-shadow,background-color] duration-[180ms,180ms,80ms] motion-reduce:transition-[background-color] motion-reduce:duration-[80ms] motion-reduce:ease-out"

/**
 * 押せる物（厚み 4〜6px）が地の状態へ戻る動き。厚みと影は 180ms で少し行き過ぎてから止め、ホバーなどで替える地の色は 80ms で行き過ぎずに移す。
 * 動きを減らす設定では、厚みと影を動かさずに切り替え、地の色の移りだけを残す
 */
export const PRESSABLE_TRANSITION_CLASS = defineClassNames(`${PRESSABLE_TRANSITION_TIMING_CLASS} ease-[var(--ease-spring),var(--ease-spring),var(--ease-out)]`)

/**
 * 押せる物が押せない状態（無効）へ移る動き。PRESSABLE_TRANSITION_CLASS と同じ性質と時間で、厚み・影・地の色のどれも行き過ぎずに止める
 */
export const PRESSABLE_DISABLED_TRANSITION_CLASS = defineClassNames(`${PRESSABLE_TRANSITION_TIMING_CLASS} ease-out`)

/**
 * 押せる物（厚み 4〜6px）の立体と戻りの動きだけで、押す動きは付けない（送信中のボタンなど、立体のまま押せない状態）。
 * 厚みの量 --depth・色 --wall は部品の要素に置き、面の光と縁の光は FACE_LIGHT_CLASS で付ける。押して沈んでも周りを動かさないよう、厚みの分だけ下に余白を取る
 */
export const PRESSABLE_RESTING_CLASS = defineClassNames(`mb-(--depth) shadow-pressable ${PRESSABLE_TRANSITION_CLASS}`)

/**
 * 押せる物（ボタン・選択肢・ナビの札など、厚み 4〜6px）の立体と押す動き。押すと厚み（--depth）の分だけ沈み、離すと PRESSABLE_TRANSITION_CLASS の動きで戻る。
 * 押している間は、透明な広がり（after）で押せる範囲を上へ厚みの分だけ足す。沈んだ面の上の帯で押した指を離しても、click が届くようにするため。
 * after の位置は枠の内側から測るので、枠（2px まで）のある物でも上端の枠を覆うよう、枠の分も足す
 */
export const PRESSABLE_CLASS = defineClassNames(`${PRESSABLE_RESTING_CLASS} ${PRESS_MOTION_CLASS} active:after:absolute active:after:inset-x-0 active:after:bottom-0 active:after:top-[calc(var(--depth)_*_-1_-_2px)]`)

/**
 * PRESSABLE_CLASS の、`group/weekday`（曜日の 1 マス）のどこを押しても、中の別の要素（曜日の丸）を沈める版。押せる範囲はマスなので、透明な広がり（after）は付けない
 */
export const WEEKDAY_GROUP_PRESSABLE_CLASS = defineClassNames(`${PRESSABLE_RESTING_CLASS} group-active/weekday:translate-y-(--depth) group-active/weekday:shadow-pressable-pressed group-active/weekday:duration-[80ms] group-active/weekday:ease-out`)

/**
 * 厚みが 10px を超える押せる物（ボードのマス）の立体と押す動き。PRESSABLE_CLASS と同じ立体と押す動きで、戻りの行き過ぎを小さくし（厚みが大きいほど行き過ぎの px が増えるため）、地の色は移さない。
 * 動きを減らす設定では、沈むのを動きにせず押した瞬間に切り替える
 */
export const DEEP_PRESSABLE_CLASS = defineClassNames(`${PRESS_MOTION_CLASS} mb-(--depth) shadow-pressable duration-[180ms] ease-back transition-[translate,box-shadow] motion-reduce:transition-none`)

/**
 * 押している間の形を、押していなくても出す（見本・選んだまま沈めておく選択肢）
 */
export const PRESSED_CLASS = defineClassNames("mb-(--depth) translate-y-(--depth) shadow-pressable-pressed")

/**
 * 選んだまま沈めておく押せる物。PRESSED_CLASS の形で止め、強制カラーでは枠を Highlight にする。
 * 地の状態から沈む向きは、押したときと同じ 80ms の ease-out で移す（行き過ぎる曲線だと、選んだ深さを越えて沈んでから戻るため）。選ぶのを外すと、行き先の PRESSABLE_CLASS の戻りではねて戻る
 */
export const SELECTED_PRESSABLE_CLASS = defineClassNames(`${PRESSED_CLASS} cursor-pointer transition-[translate,box-shadow,background-color] duration-[80ms] ease-out motion-reduce:transition-[background-color] forced-colors:border-[Highlight]`)

/**
 * 暗い面に合わせた、上の縁の光（--rim）の強さ
 */
const DARK_RIM_CLASS = "[--rim:rgb(255_255_255/0.1)]"

/**
 * 押せる物の面の光。地の色（`bg-*`）に白の縦のグラデーションを重ねて上ほど明るくし、上の縁の光（--rim）の強さを面の明るさに合わせる。
 * bright は黄緑などの明るい面、dark は暗い面に使う
 */
export const FACE_LIGHT_CLASS = defineClassNames({
  bright: "bg-linear-to-b from-white/30 to-white/0 to-60% [--rim:rgb(255_255_255/0.6)]",
  dark: `bg-linear-to-b from-white/[0.07] to-white/0 to-60% ${DARK_RIM_CLASS}`,
})

/**
 * タブの仲間（並びの中で今の項目を 1 つ示すもの）の項目の立体と文字。今の項目（current）は暗い面のキーキャップで立てて太字にし、押すと沈んで戻る。強制カラーでは厚みと床の影が消えるので、輪郭を Highlight の枠で残す。
 * 今でない項目（idle）は、今の項目と同じ色の影を見えない形（shadow-pressable-flat）で持つ平らな文字にする。今の項目になると厚みが ease-spring で立ち上がり、外れると 180ms の ease-out で平らに戻る（行き過ぎる曲線だと、厚みが面の上へはみ出すため）。
 * idle の transition は性質を並べて書く。`transition-colors` は outline-color も含み、フォーカスの輪が文字の色から遅れて変わるため。動きを減らす設定では、影を動かさずに切り替える
 */
export const TAB_KEYCAP_CLASS = defineClassNames({
  current: `${PRESSABLE_CLASS} ${FACE_LIGHT_CLASS.dark} bg-raised font-bold text-fg [--wall:var(--color-line-strong)] hover:bg-overlay forced-colors:border-2 forced-colors:border-[Highlight]`,
  idle: `shadow-pressable-flat ${DARK_RIM_CLASS} text-fg-muted [--wall:var(--color-line-strong)] transition-[color,background-color,box-shadow] duration-[160ms,160ms,180ms] ease-out hover:text-fg motion-reduce:transition-[color,background-color]`,
})

/**
 * 板に彫り込んだ形。暗く彫り、下の縁にだけ細い光を入れる。押せない物の形で、押せる物の立体（PRESSABLE_CLASS）と見分ける。
 * 強制カラー（Windows のハイコントラスト）では影が消えるので、枠で輪郭を残す
 */
export const ENGRAVED_CLASS = defineClassNames("bg-canvas shadow-[inset_0_3px_4px_rgb(0_0_0/0.6),0_1px_0_rgb(255_255_255/0.06)] forced-colors:border")
