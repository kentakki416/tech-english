import { LegalFooter } from "@/components/features/legal/LegalFooter"
import { Wordmark } from "@/components/ui/Wordmark"

/**
 * 法務の頁の共通の枠。ロゴと本文と、法務のフッターを出す
 */
export default function LegalLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  /**
   * ログインしていなくても開けるよう、ログインした人の情報を読むナビ（AppShell）は置かない
   */
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-16 w-full max-w-2xl items-center px-4 sm:px-6">
        <Wordmark />
      </header>
      <div className="flex-1">{children}</div>
      <LegalFooter />
    </div>
  )
}
