import path from "node:path"

import picomatch from "picomatch"

import type { Source } from "@repo/domain"

export type PathFilter = Pick<Source, "excludeGlobs" | "includeGlobs">

/**
 * パスが収集の対象かを判定する。対象パス（include）のどれかに合い、除外パス（exclude）のどれにも合わなければ true で、対象パスが無ければ false。
 * GitHub はリポジトリ内のファイルパス、サイトは URL のパスを渡す
 */
export const isTargetPath = (targetPath: string, { excludeGlobs, includeGlobs }: PathFilter): boolean => {
  if (includeGlobs.length === 0) return false
  if (!picomatch(includeGlobs)(targetPath)) return false
  return excludeGlobs.length === 0 || !picomatch(excludeGlobs)(targetPath)
}

/**
 * パスが base の中（base 自身を含む）にあるかを判定する。base が空文字ならルートなので常に true
 */
const isInsideDirectory = (targetPath: string, base: string): boolean =>
  base === "" || targetPath === base || targetPath.startsWith(`${base}/`)

/**
 * glob の固定部分のディレクトリを返す（`src/content/learn/` 以下の glob なら `src/content/learn`。picomatch.scan の base）。
 * glob 文字を含まないファイルパス（`docs/intro.md`）は、そのファイルがあるディレクトリにする。ルートなら空文字
 */
const findGlobBaseDirectory = (glob: string): string => {
  const { base, isGlob } = picomatch.scan(glob)
  const directory = isGlob ? base : path.posix.dirname(base)
  return directory === "." ? "" : directory.replace(/\/+$/, "")
}

/**
 * glob ごとの固定部分のディレクトリを、ほかのディレクトリの中にあるものを除いて昇順で返す。ルート（空文字）を含むなら `[""]`
 */
export const findGlobBaseDirectories = (globs: string[]): string[] => {
  const directories = [...new Set(globs.map(findGlobBaseDirectory))].sort()
  return directories.filter(
    (directory) => !directories.some((otherDirectory) => otherDirectory !== directory && isInsideDirectory(directory, otherDirectory)),
  )
}
