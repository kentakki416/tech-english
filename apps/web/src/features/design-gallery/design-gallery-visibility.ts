import "server-only"

import { env } from "@/env"

/**
 * 公開の前に外す一時的なページなので、本番のビルドでは env で明示したときだけ出す
 */
export const isDesignGalleryEnabled = (): boolean => env.NODE_ENV === "development" || env.SHOW_DESIGN_MENU
