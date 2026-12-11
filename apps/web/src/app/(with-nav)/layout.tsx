import { AppShell } from "@/components/features/navigation/AppShell"

/**
 * ナビのある画面の共通の枠。ナビ（AppShell）の中に頁を表示する
 */
export default function WithNavLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  /**
   * ナビはページごとに描かず、ここで描く。レイアウトはページを移っても描き直されないので、移る間にナビが消えたりずれたりしない
   */
  return <AppShell>{children}</AppShell>
}
