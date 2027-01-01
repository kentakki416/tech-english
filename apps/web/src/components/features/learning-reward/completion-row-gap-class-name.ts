import { defineClassNames } from "@/libs/class-names"

/**
 * 完了の区画の行の間。ふつうは 12px で、幅 360px 未満の窓と高さ 500px 以下の窓では、区画を低い画面に収めるため 8px に詰める
 */
export const COMPLETION_ROW_GAP_CLASS = defineClassNames("mt-3 max-[360px]:mt-2 short-window:mt-2")
