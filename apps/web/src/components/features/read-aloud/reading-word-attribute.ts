/**
 * 読み上げ中の語（読み上げの範囲にある単語とインラインコード）の要素に付ける属性の名前
 */
export const READING_WORD_ATTRIBUTE = "data-reading-word"

/**
 * 語の要素に付ける属性を返す。isReading なら READING_WORD_ATTRIBUTE を付け、そうでなければ付けない
 */
export const buildReadingWordAttributes = (isReading: boolean) => ({ [READING_WORD_ATTRIBUTE]: isReading || undefined })
