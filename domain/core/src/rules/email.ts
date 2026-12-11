/**
 * 大文字小文字や前後の空白だけが違う email を、照合と登録で同じ email として扱うためにそろえる。前後の空白を除いて小文字にした email を返す
 */
export const normalizeEmail = (email: string): string => email.trim().toLowerCase()
