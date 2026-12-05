import { splitHighlightedText } from "../src/markdown/split-highlighted-text"

describe("splitHighlightedText", () => {
  describe("正常系", () => {
    it("先頭の [[...]] をほどく", () => {
      expect(splitHighlightedText("[[Is]] it used?")).toEqual([
        { highlight: true, text: "Is" },
        { highlight: false, text: " it used?" },
      ])
    })

    it("途中の [[...]] をほどく", () => {
      expect(splitHighlightedText("This callback [[is called]] after each render.")).toEqual([
        { highlight: false, text: "This callback " },
        { highlight: true, text: "is called" },
        { highlight: false, text: " after each render." },
      ])
    })

    it("末尾の [[...]] をほどく", () => {
      expect(splitHighlightedText("The request [[was rejected]]")).toEqual([
        { highlight: false, text: "The request " },
        { highlight: true, text: "was rejected" },
      ])
    })

    it("2 つの [[...]] をほどく", () => {
      expect(splitHighlightedText("[[Is]] this variable [[used]] anywhere else?")).toEqual([
        { highlight: true, text: "Is" },
        { highlight: false, text: " this variable " },
        { highlight: true, text: "used" },
        { highlight: false, text: " anywhere else?" },
      ])
    })

    it("[ か ] を含む [[...]] は強調にしない", () => {
      expect(splitHighlightedText("[[items[0]]] is undefined.")).toEqual([{ highlight: false, text: "[[items[0]]] is undefined." }])
    })
  })
})
