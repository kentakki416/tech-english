import type { GrammarCatalogExample } from "../types"

export const splitHighlightedText = (en: string): GrammarCatalogExample["enSegments"] =>
  en
    .split(/(\[\[[^\]]+\]\])/)
    .filter((part) => part !== "")
    .map((part) => (part.startsWith("[[") ? { highlight: true, text: part.slice(2, -2) } : { highlight: false, text: part }))
