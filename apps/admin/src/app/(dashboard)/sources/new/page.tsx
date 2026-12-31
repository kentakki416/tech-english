import { redirect } from "next/navigation"

import { SOURCE_CREATE_PATHS } from "@/features/source/source.paths"

/**
 * /sources/new を開いたら、画面を出さずに GitHub のソースの登録の画面に redirect する
 */
export default function NewSourcePage() {
  // ブックマークなどに残った古い URL のため
  redirect(SOURCE_CREATE_PATHS.github_repository)
}
