import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"

import type { ContentFiles, IllustrationSizes } from "./build-grammar-catalog"

const listFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? listFiles(path.join(dir, entry.name)) : [path.join(dir, entry.name)],
  )

const convertToPosixPath = (value: string): string => value.split(path.sep).join("/")

/**
 * 挿絵は web が配信するので、ファイルの有無と大きさは web の public で見る
 */
export const WEB_PUBLIC_DIR = path.join(__dirname, "../../../../../apps/web/public")

export const readContentFiles = (contentDir: string): ContentFiles =>
  new Map(listFiles(contentDir).map((file) => [convertToPosixPath(path.relative(contentDir, file)), readFileSync(file, "utf8")]))

export const readIllustrationSizes = (webPublicDir: string): IllustrationSizes => {
  const illustrationDir = path.join(webPublicDir, "grammar/illustrations")
  if (!existsSync(illustrationDir)) return new Map()
  return new Map(
    listFiles(illustrationDir).map((file) => [`/${convertToPosixPath(path.relative(webPublicDir, file))}`, statSync(file).size]),
  )
}
