import { readdirSync } from "node:fs"
import { resolve } from "node:path"

export const LUMI_DIR = resolve(import.meta.dirname, "../../public/characters/lumi")

export const LUMI_MOTION_CSS_PATH = resolve(import.meta.dirname, "lumi-motion.css")

const STILL_FILE_PATTERN = /^lumi-[a-z-]+\.svg$/

const MOTION_SUFFIX = "-motion.svg"

/**
 * ルミの絵のフォルダから、静止画の SVG（`lumi-*.svg`。動く版を除く）のファイル名を名前順に返す
 */
export const listLumiStillFileNames = (): string[] =>
  readdirSync(LUMI_DIR)
    .filter(name => STILL_FILE_PATTERN.test(name) && !name.endsWith(MOTION_SUFFIX))
    .sort()

/**
 * ルミの絵のフォルダから、動く版の SVG（`*-motion.svg`）のファイル名を名前順に返す
 */
const listLumiMotionFileNames = (): string[] =>
  readdirSync(LUMI_DIR)
    .filter(name => name.endsWith(MOTION_SUFFIX))
    .sort()

/**
 * 静止画のファイル名から、動く版のファイル名（`.svg` を `-motion.svg` にしたもの）を作る
 */
export const buildLumiMotionFileName = (stillFileName: string): string => stillFileName.replace(/\.svg$/, MOTION_SUFFIX)

export const forTesting = {
  listLumiMotionFileNames,
}
