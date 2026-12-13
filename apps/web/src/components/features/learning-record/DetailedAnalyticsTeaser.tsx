import { ProUpsellLink } from "@/components/features/plan/ProUpsellLink"
import { DETAILED_ANALYTICS_UPSELL } from "@/features/plan/pro-upsell"

/**
 * 詳しい分析を見られない人に、見本（children）をぼかして操作できなくし、左上に「見本」の札を付けて、その上に Pro の案内（下が見本であることを含む）を重ねる
 */
export function DetailedAnalyticsTeaser({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      {/**
        * 見本は本人の記録ではないので、読み上げにも Tab にも出さない
        */}
      <div aria-hidden inert className="pointer-events-none blur-sm select-none">
        {children}
      </div>
      {/**
        * 見本であることは案内のカードの文で伝わるので、札は読み上げない
        */}
      <span aria-hidden className="absolute top-0 left-0 rounded-sm border border-line-strong bg-surface px-1.5 py-0.5 text-[11px] font-semibold text-fg-muted">見本</span>
      <div className="absolute inset-x-0 top-0 flex justify-center pt-6 sm:pt-12">
        <div className="w-full max-w-sm rounded-card border border-line bg-surface px-5 py-5 text-center shadow-lg">
          <p className="mb-2 text-base font-semibold text-fg">Pro で見られます</p>
          <ProUpsellLink upsell={DETAILED_ANALYTICS_UPSELL}>
            <p className="mt-1 text-xs text-fg-faint">下は見本で、あなたの記録ではありません。</p>
          </ProUpsellLink>
        </div>
      </div>
    </div>
  )
}
