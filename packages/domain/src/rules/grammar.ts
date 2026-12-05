import { GRAMMAR_SECTION_KEY_PATTERN, GRAMMAR_TEST_SECTION_NAME } from "../const/grammar"

export const buildGrammarTestKey = (chapterKey: string): string => `${chapterKey}.${GRAMMAR_TEST_SECTION_NAME}`

export const isGrammarTestKey = (key: string): boolean => key.endsWith(`.${GRAMMAR_TEST_SECTION_NAME}`)

export const splitGrammarSectionKey = (key: string): { chapterKey: string, name: string } | null => {
  if (!GRAMMAR_SECTION_KEY_PATTERN.test(key)) return null
  const [chapterKey, name] = key.split(".")
  return { chapterKey, name }
}
