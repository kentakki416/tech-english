import path from "node:path"

import { parse, stringify } from "yaml"

import { readContentFiles } from "../../src/builder/read-content-files"
import { splitSectionSource } from "../../src/markdown/split-section-source"

export const readSampleFiles = (): Map<string, string> =>
  new Map(readContentFiles(path.join(__dirname, "../fixtures/sample")))

export const replaceInFile = (files: Map<string, string>, file: string, from: string, to: string): Map<string, string> => {
  const text = files.get(file)
  if (text === undefined || !text.includes(from)) throw new Error(`fixture に ${from} が無い: ${file}`)
  return new Map(files).set(file, text.replace(from, to))
}

/**
 * `.md` は frontmatter だけを、`.yaml` はファイル全体を YAML として読んで書き換える
 */
export const rewriteYaml = <T>(files: Map<string, string>, file: string, rewrite: (data: T) => T): Map<string, string> => {
  const text = files.get(file)
  if (text === undefined) throw new Error(`fixture が無い: ${file}`)
  if (!file.endsWith(".md")) return new Map(files).set(file, stringify(rewrite(parse(text) as T)))
  const source = splitSectionSource(text)
  if (!source) throw new Error(`fixture に frontmatter が無い: ${file}`)
  return new Map(files).set(file, `---\n${stringify(rewrite(parse(source.frontmatter) as T))}---\n${source.body}`)
}
