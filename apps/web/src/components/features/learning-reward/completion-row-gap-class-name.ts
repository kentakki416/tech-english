import { defineClassNames } from "@/libs/class-names"

/**
 * 完了の区画の行の間。ふつうは 12px で、狭い窓・低い窓では、区画を低い画面に収めるため 8px に詰める
 */
export const COMPLETION_ROW_GAP_CLASS = defineClassNames("mt-3 cramped-window:mt-2")
