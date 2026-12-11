import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

import { buildLumiMotionSvg } from "./lumi-motion/build-lumi-motion-svg"
import { buildLumiMotionFileName, listLumiStillFileNames, LUMI_DIR, LUMI_MOTION_CSS_PATH } from "./lumi-motion/lumi-files"

const motionCss = readFileSync(LUMI_MOTION_CSS_PATH, "utf8")

for (const stillFileName of listLumiStillFileNames()) {
  const stillSvg = readFileSync(join(LUMI_DIR, stillFileName), "utf8")
  writeFileSync(join(LUMI_DIR, buildLumiMotionFileName(stillFileName)), buildLumiMotionSvg(stillSvg, motionCss))
}
