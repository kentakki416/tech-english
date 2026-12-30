export type EjdictEntry = {
  headword: string
  meaningJa: string
}

/**
 * 小文字化で同じ見出し語になったものの意味をつなげる区切り
 */
const MEANING_SEPARATOR = " / "

/**
 * EJDict-hand（https://github.com/kujirahand/EJDict）の行（`見出し語<TAB>意味`）を、前後の空白を除いて小文字にした見出し語ごとの行にし、見出し語が最初に出てきた順で返す。
 * 空行・TAB の無い行・意味が空の行は捨て、カンマ区切りの見出し語（`color,colour`）はそれぞれ同じ意味で登録し、同じ見出し語になったもの（`Polish` / `polish`）の意味は重なりを除いて ` / ` でつなげる
 */
export const convertEjdictLinesToEntries = (lines: string[]): EjdictEntry[] => {
  const meaningsByHeadword = new Map<string, string[]>()
  for (const line of lines) {
    const tabIndex = line.indexOf("\t")
    if (tabIndex === -1) continue
    const meaningJa = line.slice(tabIndex + 1).trim()
    if (meaningJa.length === 0) continue
    // dictionary_entries は CHECK 制約で小文字の見出し語だけを許し、headword が unique なので、小文字にそろえた見出し語ごとに意味をまとめる
    const headwords = line
      .slice(0, tabIndex)
      .split(",")
      .map((headword) => headword.trim().toLowerCase())
      .filter((headword) => headword.length > 0)
    for (const headword of headwords) {
      const meanings = meaningsByHeadword.get(headword)
      if (!meanings) {
        meaningsByHeadword.set(headword, [meaningJa])
      } else if (!meanings.includes(meaningJa)) {
        meanings.push(meaningJa)
      }
    }
  }
  return Array.from(meaningsByHeadword, ([headword, meanings]) => ({
    headword,
    meaningJa: meanings.join(MEANING_SEPARATOR),
  }))
}
