import { LEARNING_PATH_ICON_PATH, NAV_ICON_PATHS } from "@/components/features/navigation/nav-icon-paths"

type LandingFeature = {
  description: string
  iconPath: string
  name: string
  /**
   * 学び方の中での役割（いつ・どう使うか）
   */
  role: string
}

/**
 * 学ぶ順（毎日の入口 → マスの中身 → 自分で選んで読む → 毎日の復習）に並べる
 */
export const LANDING_FEATURES: readonly LandingFeature[] = [
  {
    description: "文法の章を、マスの 1\u00a0本道にしたボード",
    iconPath: LEARNING_PATH_ICON_PATH,
    name: "パス",
    role: "毎日ここから",
  },
  {
    description: "技術文書によく出る形を、解説と確認問題で",
    iconPath: NAV_ICON_PATHS.grammar,
    name: "文法",
    role: "マスの中身",
  },
  {
    description: "公式ドキュメントの英文を読み、4 択に答える",
    iconPath: NAV_ICON_PATHS.passages,
    name: "読解",
    role: "読みたい英文を選ぶ",
  },
  {
    description: "読解で出会った単語を、カードで復習",
    iconPath: NAV_ICON_PATHS.vocabulary,
    name: "単語帳",
    role: "毎日の復習",
  },
]

/**
 * 4 つの機能（パス・文法・読解・単語帳）を、学び方の中での役割と短い説明を添えたカードの一覧で出す。機能の名前は h3 の見出しにする
 */
export function LandingFeatureList({ className = "" }: { className?: string }) {
  return (
    <ul className={`grid grid-cols-2 gap-2 sm:gap-3 ${className}`}>
      {LANDING_FEATURES.map(feature => (
        <li key={feature.name} className="rounded-card border border-line bg-surface/80 p-3 sm:p-4">
          <div className="flex items-center gap-2">
            <svg
              aria-hidden
              className="size-5 shrink-0 text-select"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path d={feature.iconPath} />
            </svg>
            <h3 className="text-[15px] leading-none font-bold text-fg">{feature.name}</h3>
          </div>
          <p className="mt-1.5 text-[11px] leading-snug text-select [word-break:auto-phrase] sm:text-xs">{feature.role}</p>
          <p className="mt-1 text-xs leading-relaxed text-fg-muted [word-break:auto-phrase] sm:text-[13px]">{feature.description}</p>
        </li>
      ))}
    </ul>
  )
}
