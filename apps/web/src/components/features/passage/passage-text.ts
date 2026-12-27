/**
 * 英和辞書（EJDict-hand）の意味の文字列を、語義の区切りの ` / ` で語義ごとに分け、空の語義を除いて返す
 */
export const splitDictionarySenses = (meaningJa: string): string[] =>
  meaningJa
    .split(/\s+\/\s+/)
    .map(sense => sense.trim())
    .filter(sense => sense.length > 0)
