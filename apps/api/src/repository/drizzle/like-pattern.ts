/**
 * text を含む値を LIKE・ILIKE で探すパターン（`%text%`）を作る。text の中の `\`・`%`・`_` はエスケープして、文字のまま探す（SQL 側は ESCAPE '\'）
 */
export const buildContainsLikePattern = (text: string): string => `%${text.replace(/[\\%_]/g, (character) => `\\${character}`)}%`
