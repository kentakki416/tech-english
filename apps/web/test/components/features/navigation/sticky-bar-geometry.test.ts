import { calculateFocusScroll, calculateRevealScroll, forTesting, isStuckToBottom, resolveCoverTop } from "@/components/features/navigation/sticky-bar-geometry"

const { FOCUS_CLEARANCE } = forTesting

describe("isStuckToBottom", () => {
  describe("正常系", () => {
    it("sticky で、本来の位置より 1px を超えて上にあれば張り付いている", () => {
      expect(isStuckToBottom({ barBottom: 553, isSticky: true, naturalBottom: 900 })).toBe(true)
    })

    it("本来の位置にあれば張り付いていない", () => {
      expect(isStuckToBottom({ barBottom: 553, isSticky: true, naturalBottom: 553 })).toBe(false)
    })

    it("ずれがちょうど 1px なら張り付いていない（小数の丸めのずれ。境界値）", () => {
      expect(isStuckToBottom({ barBottom: 553, isSticky: true, naturalBottom: 554 })).toBe(false)
    })
  })

  describe("異常系", () => {
    it("sticky でなければ（640px 以上）位置が離れていても張り付いていない", () => {
      expect(isStuckToBottom({ barBottom: 553, isSticky: false, naturalBottom: 900 })).toBe(false)
    })
  })
})

describe("calculateFocusScroll", () => {
  describe("正常系", () => {
    it("要素の下端と 8px の間が線より上なら送らない", () => {
      expect(calculateFocusScroll({ coverTop: 300, targetBottom: 300 - FOCUS_CLEARANCE })).toBe(0)
    })

    it("線の裏に入っていれば、要素の下端が線の 8px 上に来るまで送る", () => {
      expect(calculateFocusScroll({ coverTop: 300, targetBottom: 340 })).toBe(48)
    })

    it("小数は切り上げる（1px 足りずに線に触れないように。境界値）", () => {
      expect(calculateFocusScroll({ coverTop: 300, targetBottom: 292.2 })).toBe(1)
    })
  })
})

describe("resolveCoverTop", () => {
  describe("正常系", () => {
    it("区画が下のタブの上に張り付いていれば、区画の上端", () => {
      expect(resolveCoverTop({ barBottom: 610, barHeight: 73, barTop: 537, tabTop: 610 })).toBe(537)
    })

    it("低い画面で区画が張り付く位置より下に押されていても、張り付く位置での上端（送った後に区画が上がる分を見込む）", () => {
      expect(resolveCoverTop({ barBottom: 330, barHeight: 73, barTop: 257, tabTop: 323 })).toBe(250)
    })

    it("区画の下端が下のタブの上端から 1px 上でも、重なっているとみなす（小数の丸めのずれ。境界値）", () => {
      expect(resolveCoverTop({ barBottom: 609, barHeight: 73, barTop: 536, tabTop: 610 })).toBe(537)
    })
  })

  describe("異常系", () => {
    it("区画の下端が下のタブの上端から 2px 以上上なら、下のタブの上端（境界値）", () => {
      expect(resolveCoverTop({ barBottom: 608, barHeight: 73, barTop: 535, tabTop: 610 })).toBe(610)
    })

    it("区画が本来の位置で画面の中にあれば（一番下までスクロールした）、下のタブの上端", () => {
      expect(resolveCoverTop({ barBottom: 473, barHeight: 73, barTop: 400, tabTop: 610 })).toBe(610)
    })

    it("区画が下のタブより下（画面の外）や画面の上の外にあれば、下のタブの上端", () => {
      expect(resolveCoverTop({ barBottom: 773, barHeight: 73, barTop: 700, tabTop: 610 })).toBe(610)
      expect(resolveCoverTop({ barBottom: -127, barHeight: 73, barTop: -200, tabTop: 610 })).toBe(610)
    })
  })
})

describe("calculateRevealScroll", () => {
  describe("正常系", () => {
    it("区画の下端が線の裏にあれば、下端が線に来るまで送る", () => {
      expect(calculateRevealScroll({ coverTop: 533, keepTop: 400, revealBottom: 700, topEdge: 104 })).toBe(167)
    })

    it("区画を全部入れると残したい要素が上の線の裏に入るときは、残したい要素の上端が上の線に来るところで止める", () => {
      expect(calculateRevealScroll({ coverTop: 533, keepTop: 294, revealBottom: 960, topEdge: 104 })).toBe(190)
    })

    it("区画を入れる量の小数は切り上げる（境界値）", () => {
      expect(calculateRevealScroll({ coverTop: 533, keepTop: 400, revealBottom: 533.2, topEdge: 104 })).toBe(1)
    })

    it("残す側で止めるときの小数は切り捨て、残したい要素を上の線の裏へ入れない（境界値）", () => {
      expect(calculateRevealScroll({ coverTop: 533, keepTop: 260.4, revealBottom: 960, topEdge: 104 })).toBe(156)
    })
  })

  describe("異常系", () => {
    it("区画の下端が線より上にあれば送らない", () => {
      expect(calculateRevealScroll({ coverTop: 533, keepTop: 400, revealBottom: 520, topEdge: 104 })).toBe(0)
    })

    it("残したい要素がもう上の線の裏にあれば送らない（上へは戻さない）", () => {
      expect(calculateRevealScroll({ coverTop: 533, keepTop: 80, revealBottom: 700, topEdge: 104 })).toBe(0)
    })
  })
})
