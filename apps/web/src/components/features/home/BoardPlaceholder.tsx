import { Lumi } from "@/components/ui/Lumi"
import { Panel } from "@/components/ui/Panel"

export function BoardPlaceholder({ className = "" }: { className?: string }) {
  return (
    <Panel className={`flex min-h-80 flex-col items-center justify-center gap-4 text-center ${className}`}>
      {/**
        * ボードの場所はファーストビューに入り、ルミがその中で一番大きい要素（LCP）になるので、遅らせずに読む
        */}
      <Lumi isEager isFloating pose="idle" size={96} />
      <h2 className="text-base font-semibold text-fg">ここに学習パスのボードが出ます</h2>
      <p className="max-w-sm text-sm leading-relaxed text-balance text-fg-muted [word-break:auto-phrase]">ボードができるまでは、1 問ずつ解いて進めましょう。</p>
    </Panel>
  )
}
