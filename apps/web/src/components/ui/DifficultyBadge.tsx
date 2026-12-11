import { defineClassNames } from "@/libs/class-names"

export type DifficultyLevel = 1 | 2 | 3

/**
 * 地は文字の色の 10%。15% では Hard の札が一覧の行のホバー（raised の地）で文字のコントラストが 4.5:1 を切る
 */
const LEVEL_CLASS: Record<DifficultyLevel, string> = defineClassNames({
  1: "bg-level-easy/10 text-level-easy",
  2: "bg-level-normal/10 text-level-normal",
  3: "bg-level-hard/10 text-level-hard",
})

const BAR_HEIGHT_CLASS: Record<DifficultyLevel, string> = defineClassNames({
  1: "h-[5px]",
  2: "h-2",
  3: "h-[11px]",
})

const LEVEL_STEPS = [1, 2, 3] as const satisfies readonly DifficultyLevel[]

/**
 * 難易度の札を、段（level の 1〜3）ごとの色・3 本の棒のうち濃く塗る本数・label の文字で描く
 */
export function DifficultyBadge({ label, level }: {
  /**
   * 難易度の名前の型ではなく、表示する名前を受け取る。読解（Easy / Normal / Hard）と文法（基礎 / 中級）で名前が違うため
   */
  label: string
  level: DifficultyLevel
}) {
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-bold ${LEVEL_CLASS[level]}`}>
      {/**
        * Normal の琥珀は 2 型の色覚で主色の黄緑と見分けにくいので、色だけに頼らず棒の本数でも示す
        */}
      <span aria-hidden className="flex h-[11px] items-end gap-0.5">
        {LEVEL_STEPS.map(step => (
          <span key={step} className={`w-[3px] rounded-[1px] bg-current ${BAR_HEIGHT_CLASS[step]} ${step <= level ? "" : "opacity-30"}`} />
        ))}
      </span>
      {label}
    </span>
  )
}
