import "server-only"

import { env } from "@/env"

/**
 * デザインの見本のページを出すかを返す。development なら常に出し、ほかでは env の SHOW_DESIGN_MENU が true のときだけ出す
 * （公開の前に外す一時的なページのため）
 */
export const isDesignGalleryEnabled = (): boolean => env.NODE_ENV === "development" || env.SHOW_DESIGN_MENU
