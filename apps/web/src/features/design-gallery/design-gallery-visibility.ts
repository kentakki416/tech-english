import "server-only"

import { env } from "@/env"

/**
 * デザインの見本のページ（公開の前に外す一時的なページ）を出すかを返す。development なら常に出し、ほかでは env の SHOW_DESIGN_MENU が true のときだけ出す
 */
export const isDesignGalleryEnabled = (): boolean => env.NODE_ENV === "development" || env.SHOW_DESIGN_MENU
