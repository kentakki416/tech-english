import type { Metadata } from "next"

import { SourceCreatePage } from "@/components/features/source/SourceCreatePage"

export const metadata: Metadata = {
  title: "ソースの登録（GitHub）",
}

/**
 * GitHub のソースの登録の画面（SourceCreatePage）を表示する
 */
export default function NewGitHubSourcePage() {
  return <SourceCreatePage fetchType="github_repository" />
}
