import { readdirSync } from "node:fs"
import { resolve } from "node:path"

export const LUMI_DIR = resolve(import.meta.dirname, "../../public/characters/lumi")

export const LUMI_MOTION_CSS_PATH = resolve(import.meta.dirname, "lumi-motion.css")

const STILL_FILE_PATTERN = /^lumi-[a-z-]+\.svg$/

const MOTION_SUFFIX = "-motion.svg"

export const listLumiStillFileNames = (): string[] =>
  readdirSync(LUMI_DIR)
    .filter(name => STILL_FILE_PATTERN.test(name) && !name.endsWith(MOTION_SUFFIX))
    .sort()

const listLumiMotionFileNames = (): string[] =>
  readdirSync(LUMI_DIR)
    .filter(name => name.endsWith(MOTION_SUFFIX))
    .sort()

export const buildLumiMotionFileName = (stillFileName: string): string => stillFileName.replace(/\.svg$/, MOTION_SUFFIX)

export const forTesting = {
  listLumiMotionFileNames,
}
