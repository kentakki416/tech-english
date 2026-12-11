import { defineClassNames } from "@/libs/class-names"

const BASE_CLASS = defineClassNames("inline-grid h-5 min-w-5 place-items-center rounded border border-b-2 px-1 font-code text-[11px] leading-none")

/**
 * ボタンの中では地を持たず、ボタンの文字の色の枠で描く。地のある形は、副ボタンの地（raised）に溶けて見えないため
 */
const IN_BUTTON_CLASS = defineClassNames("border-current/50")

const STANDALONE_CLASS = defineClassNames("border-line-strong bg-raised text-fg-muted")

/**
 * キーボードのキーの形の札（kbd）で children を描く。isInButton なら地を持たずに文字の色の枠で描き、そうでなければ地のある札にする
 */
export function Keycap({ children, isInButton = false }: { children: React.ReactNode, isInButton?: boolean }) {
  return <kbd className={`${BASE_CLASS} ${isInButton ? IN_BUTTON_CLASS : STANDALONE_CLASS}`}>{children}</kbd>
}
