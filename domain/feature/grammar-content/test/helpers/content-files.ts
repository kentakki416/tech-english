import path from "node:path"

import { parse, stringify } from "yaml"

import { readContentFiles } from "../../src/builder/read-content-files"
import { splitSectionSource } from "../../src/markdown/split-section-source"

/**
 * 見本の教材（fixtures/sample）の全ファイルを、相対パスごとの中身として読む
 */
export const readSampleFiles = (): Map<string, string> =>
  new Map(readContentFiles(path.join(__dirname, "../fixtures/sample")))

/**
 * 教材のファイルの中身の from を to に置き換えた写しを返す。ファイルが無い・from が無ければ throw する
 */
export const replaceInFile = (files: Map<string, string>, file: string, from: string, to: string): Map<string, string> => {
  const text = files.get(file)
  if (text === undefined || !text.includes(from)) throw new Error(`fixture に ${from} が無い: ${file}`)
  return new Map(files).set(file, text.replace(from, to))
}

/**
 * 教材のファイルの YAML を rewrite で書き換えた写しを返す。`.md` は frontmatter だけを、`.yaml` はファイル全体を YAML として読んで書き換える。
 * ファイルが無い・`.md` に frontmatter が無ければ throw する
 */
export const rewriteYaml = <T>(files: Map<string, string>, file: string, rewrite: (data: T) => T): Map<string, string> => {
  const text = files.get(file)
  if (text === undefined) throw new Error(`fixture が無い: ${file}`)
  if (!file.endsWith(".md")) return new Map(files).set(file, stringify(rewrite(parse(text) as T)))
  const sectionSource = splitSectionSource(text)
  if (!sectionSource) throw new Error(`fixture に frontmatter が無い: ${file}`)
  return new Map(files).set(file, `---\n${stringify(rewrite(parse(sectionSource.frontmatter) as T))}---\n${sectionSource.body}`)
}
