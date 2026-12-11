import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"

import type { ContentFiles, IllustrationSizes } from "./build-grammar-catalog"

/**
 * ディレクトリの下のファイルのパスを、サブディレクトリもたどってすべて並べる
 */
const listFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? listFiles(path.join(dir, entry.name)) : [path.join(dir, entry.name)],
  )

/**
 * OS の区切り文字のパスを、/ 区切りのパスにする
 */
const convertToPosixPath = (value: string): string => value.split(path.sep).join("/")

/**
 * 挿絵は web が配信するので、ファイルの有無と大きさは web の public で見る
 */
export const WEB_PUBLIC_DIR = path.join(__dirname, "../../../../../apps/web/public")

/**
 * 教材のディレクトリの下の全ファイルを読み、教材のディレクトリからの / 区切りの相対パスごとの中身にする
 */
export const readContentFiles = (contentDir: string): ContentFiles =>
  new Map(listFiles(contentDir).map((file) => [convertToPosixPath(path.relative(contentDir, file)), readFileSync(file, "utf8")]))

/**
 * web の public の挿絵のディレクトリ（grammar/illustrations）の下のファイルの大きさ（バイト）を、`/grammar/illustrations/...` の配信のパスごとに返す。
 * ディレクトリが無ければ空
 */
export const readIllustrationSizes = (webPublicDir: string): IllustrationSizes => {
  const illustrationDir = path.join(webPublicDir, "grammar/illustrations")
  if (!existsSync(illustrationDir)) return new Map()
  return new Map(
    listFiles(illustrationDir).map((file) => [`/${convertToPosixPath(path.relative(webPublicDir, file))}`, statSync(file).size]),
  )
}
