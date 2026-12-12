import { createSeenStore } from "@/libs/seen-store"

/**
 * 値は最後に知らせた救済の日（`YYYY-MM-DD`）
 */
export const rescueNoticeStore = createSeenStore("tech-english:streak-rescue-notice")
