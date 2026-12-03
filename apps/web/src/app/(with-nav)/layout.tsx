import { AppShell } from "@/components/features/navigation/AppShell"

/**
 * ナビはページごとに描かず、ここで描く。レイアウトはページを移っても描き直されないので、移る間にナビが消えたりずれたりしない
 */
export default function WithNavLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AppShell>{children}</AppShell>
}
