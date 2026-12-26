import { createSeenStore } from "@/libs/seen-store"

/**
 * 値は最後に知らせた救済の日（`YYYY-MM-DD`）
 */
export const RESCUE_NOTICE_STORAGE_KEY = "tech-english:streak-rescue-notice"

export const rescueNoticeStore = createSeenStore(RESCUE_NOTICE_STORAGE_KEY)
