import type { GetAdminMeResponse } from "@repo/api-schema"

/**
 * admin の表示名を返す。名前があれば名前、無ければ（Google で一度もサインインしていない admin）email
 */
export const resolveAdminDisplayName = (admin: Pick<GetAdminMeResponse, "email" | "name">): string =>
  admin.name || admin.email
