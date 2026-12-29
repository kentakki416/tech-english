import {
  appendCardSwipeSample,
  calculateCardSwipeLabelOpacity,
  calculateCardSwipeSpeed,
  calculateCardSwipeTilt,
  decideCardSwipeGrade,
  isBeyondTapSlop,
} from "@/features/vocabulary/card-swipe"

describe("calculateCardSwipeTilt", () => {
  describe("正常系", () => {
    it("動かした量を 20 で割った角度にし、右へ動かすと右回り（正）に傾く", () => {
      expect(calculateCardSwipeTilt(60)).toBe(3)
      expect(calculateCardSwipeTilt(-60)).toBe(-3)
    })

    it("左右とも 12 度で止まる", () => {
      expect(calculateCardSwipeTilt(240)).toBe(12)
      expect(calculateCardSwipeTilt(400)).toBe(12)
      expect(calculateCardSwipeTilt(-400)).toBe(-12)
    })
  })
})

describe("calculateCardSwipeLabelOpacity", () => {
  describe("正常系", () => {
    it("右へ動かすと覚えたの札だけが、96px で不透明度 1 になるように出る", () => {
      expect(calculateCardSwipeLabelOpacity(48)).toEqual({ forgot: 0, remembered: 0.5 })
      expect(calculateCardSwipeLabelOpacity(96)).toEqual({ forgot: 0, remembered: 1 })
    })

    it("左へ動かすとまだの札だけが出て、96px を超えても 1 で止まる", () => {
      expect(calculateCardSwipeLabelOpacity(-24)).toEqual({ forgot: 0.25, remembered: 0 })
      expect(calculateCardSwipeLabelOpacity(-200)).toEqual({ forgot: 1, remembered: 0 })
    })

    it("動かしていなければどちらの札も出ない", () => {
      expect(calculateCardSwipeLabelOpacity(0)).toEqual({ forgot: 0, remembered: 0 })
    })
  })
})

describe("isBeyondTapSlop", () => {
  describe("正常系", () => {
    it("8px までは押しただけと見なし、8px を超えたら動かしたと見なす", () => {
      expect(isBeyondTapSlop(8)).toBe(false)
      expect(isBeyondTapSlop(-8)).toBe(false)
      expect(isBeyondTapSlop(9)).toBe(true)
      expect(isBeyondTapSlop(-9)).toBe(true)
    })
  })
})

describe("appendCardSwipeSample", () => {
  describe("正常系", () => {
    it("足した記録から 100ms より前の記録を捨てる（100ms ちょうどは残す）", () => {
      const samples = [{ time: 0, x: 0 }, { time: 50, x: 10 }, { time: 120, x: 30 }]
      expect(appendCardSwipeSample(samples, { time: 150, x: 40 })).toEqual([{ time: 50, x: 10 }, { time: 120, x: 30 }, { time: 150, x: 40 }])
    })
  })
})

describe("calculateCardSwipeSpeed", () => {
  describe("正常系", () => {
    it("最初の記録から最後の記録までの横の速さ（px/ms）を返す", () => {
      expect(calculateCardSwipeSpeed([{ time: 0, x: 100 }, { time: 40, x: 60 }, { time: 80, x: 20 }])).toBe(-1)
    })
  })

  describe("異常系", () => {
    it("記録が 1 つか、時刻が同じなら 0 を返す", () => {
      expect(calculateCardSwipeSpeed([])).toBe(0)
      expect(calculateCardSwipeSpeed([{ time: 10, x: 0 }])).toBe(0)
      expect(calculateCardSwipeSpeed([{ time: 10, x: 0 }, { time: 10, x: 30 }])).toBe(0)
    })
  })
})

describe("decideCardSwipeGrade", () => {
  describe("正常系", () => {
    it("右へ 96px を超えて離すと覚えた、左なら まだ で答える", () => {
      expect(decideCardSwipeGrade({ offsetX: 97, speedPxPerMs: 0 })).toBe("remembered")
      expect(decideCardSwipeGrade({ offsetX: -97, speedPxPerMs: 0 })).toBe("forgot")
    })

    it("96px ちょうどで、速さも 0.5px/ms ちょうどなら答えずに戻す", () => {
      expect(decideCardSwipeGrade({ offsetX: 96, speedPxPerMs: 0.5 })).toBeNull()
    })

    it("量が足りなくても、動かした向きへ 0.5px/ms を超えて離せば答える", () => {
      expect(decideCardSwipeGrade({ offsetX: 30, speedPxPerMs: 0.6 })).toBe("remembered")
      expect(decideCardSwipeGrade({ offsetX: -30, speedPxPerMs: -0.6 })).toBe("forgot")
    })

    it("量が足りず、速さが動かした向きと逆（真ん中へ戻しながら離した）なら答えない", () => {
      expect(decideCardSwipeGrade({ offsetX: 30, speedPxPerMs: -0.8 })).toBeNull()
    })

    it("量が 96px を超えていれば、真ん中へ戻しながら離しても答える", () => {
      expect(decideCardSwipeGrade({ offsetX: 120, speedPxPerMs: -0.8 })).toBe("remembered")
    })
  })

  describe("異常系", () => {
    it("横に動いていなければ、速さがあっても答えない", () => {
      expect(decideCardSwipeGrade({ offsetX: 0, speedPxPerMs: 1 })).toBeNull()
    })
  })
})
