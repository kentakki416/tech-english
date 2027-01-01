import {
  buildConnectorPath,
  buildNextCardTrackMargin,
  buildLumiStandLeft,
  buildTileLeft,
  buildTileX,
  calculateStepRevealTarget,
  calculateCardBottomInset,
  calculateScrollTarget,
  calculateSwing,
  calculateTilePoints,
  calculateTrackHeight,
  findStuckUnitKey,
  isCardCoveredByNotice,
  isNextCardOnLeft,
  resolveCagePoint,
  resolveCageSide,
  resolveLumiStand,
  resolveTileOffset,
} from "@/features/path/path-layout"

describe("calculateSwing", () => {
  describe("正常系", () => {
    it("幅 360px 以上は振れ幅を縮めない", () => {
      expect(calculateSwing(360)).toBe(1)
      expect(calculateSwing(480)).toBe(1)
    })

    it("幅 328px（375px の画面の左右 16px を除いた幅）は約 0.88 倍に縮める", () => {
      expect(calculateSwing(328)).toBeCloseTo(0.877, 3)
    })
  })

  describe("異常系", () => {
    it("100px 以下でも負にしない", () => {
      expect(calculateSwing(80)).toBe(0)
    })
  })
})

describe("resolveTileOffset", () => {
  describe("正常系", () => {
    it("6 つのずれを繰り返す", () => {
      expect([0, 1, 2, 3, 4, 5, 6].map(index => resolveTileOffset(index, 0))).toEqual([-30, 40, 68, 10, -70, -104, -30])
    })

    it("奇数番目のユニットは左右を反転する", () => {
      expect(resolveTileOffset(0, 1)).toBe(30)
      expect(resolveTileOffset(5, 1)).toBe(104)
    })
  })
})

describe("calculateTilePoints", () => {
  describe("正常系", () => {
    it("CSS の式と同じく中央からのずれに振れ幅を掛け、縦は 125px 間隔", () => {
      expect(calculateTilePoints({ boardWidth: 480, tileCount: 3, unitIndex: 0 })).toEqual([
        { x: 210, y: 100 },
        { x: 280, y: 225 },
        { x: 308, y: 350 },
      ])
    })

    it("狭いボードでは振れ幅を縮める（buildTileLeft の CSS の式と同じ値）", () => {
      expect(calculateTilePoints({ boardWidth: 328, tileCount: 1, unitIndex: 0 })).toEqual([{ x: 138, y: 100 }])
    })
  })
})

describe("buildTileLeft / buildTileX", () => {
  describe("正常系", () => {
    it("コンテナの幅で振れ幅を縮める calc を返す", () => {
      expect(buildTileLeft(-30)).toBe("calc(50% + -30 * min(1px, (100cqw - 100px) / 260))")
    })

    it("疑似要素の中でも同じ値になるよう、50% の代わりに 50cqw を使う", () => {
      expect(buildTileX(40)).toBe("calc(50cqw + 40 * min(1px, (100cqw - 100px) / 260))")
    })
  })
})

describe("buildLumiStandLeft", () => {
  describe("正常系", () => {
    it("マスの横の位置の式に、マスの中心から足までの横の差を px で足す", () => {
      expect(buildLumiStandLeft(-30, 6)).toBe(`calc(${buildTileLeft(-30)} + 6px)`)
    })
  })
})

describe("calculateTrackHeight", () => {
  describe("正常系", () => {
    it("上 100px・間 125px・下 72px", () => {
      expect(calculateTrackHeight(5)).toBe(672)
    })
  })

  describe("異常系", () => {
    it("マスが 0 でも負にしない", () => {
      expect(calculateTrackHeight(0)).toBe(172)
    })
  })
})

describe("buildConnectorPath", () => {
  describe("正常系", () => {
    it("右へ進むときは弧を右に膨らませ、マスの下端から次のマスの上端へつなぐ", () => {
      expect(buildConnectorPath({ x: 210, y: 100 }, { x: 280, y: 225 })).toBe("M210 134 Q271 162.5 280 189")
    })

    it("左へ進むときは左に膨らませる", () => {
      expect(buildConnectorPath({ x: 308, y: 350 }, { x: 250, y: 475 })).toBe("M308 384 Q253 412.5 250 439")
    })
  })
})

describe("resolveLumiStand・resolveCagePoint", () => {
  describe("正常系", () => {
    it("ふつうのマスは中心から 20px 上", () => {
      expect(resolveLumiStand({ isReward: false, offset: -70 })).toEqual({ x: 0, y: -20 })
    })

    it("左の報酬のマスは籠が左奥、ルミが右手前", () => {
      expect(resolveCagePoint(-70)).toEqual({ x: -22, y: -12 })
      expect(resolveLumiStand({ isReward: true, offset: -70 })).toEqual({ x: 24, y: 6 })
    })

    it("右の報酬のマスは籠が右奥、ルミが左手前", () => {
      expect(resolveCagePoint(70)).toEqual({ x: 22, y: -12 })
      expect(resolveLumiStand({ isReward: true, offset: 70 })).toEqual({ x: -24, y: 6 })
    })
  })

  describe("境界値", () => {
    it("籠の側の境目はカードと同じ（ずれ 20px までは籠が左、カードは右）", () => {
      expect(resolveCageSide(20)).toBe("left")
      expect(isNextCardOnLeft(20)).toBe(false)
      expect(resolveCageSide(21)).toBe("right")
      expect(isNextCardOnLeft(21)).toBe(true)
    })
  })
})

describe("isNextCardOnLeft", () => {
  describe("正常系", () => {
    it("中央より 20px を超えて右のマスはカードを左に出す", () => {
      expect(isNextCardOnLeft(40)).toBe(true)
      expect(isNextCardOnLeft(20)).toBe(false)
      expect(isNextCardOnLeft(-104)).toBe(false)
    })
  })
})

describe("buildNextCardTrackMargin", () => {
  describe("正常系", () => {
    it("カードが最後のマスなら、置き場所と下の段の分をそのまま足す", () => {
      expect(buildNextCardTrackMargin(0)).toBe("max(0px, calc(var(--next-card-space) + var(--next-card-footer-space) - 0px))")
    })

    it("カードより後ろのマスがあれば、その数 × 125px だけ減らす（最後から 2 つめでも、はみ出す分は足す）", () => {
      expect(buildNextCardTrackMargin(1)).toBe("max(0px, calc(var(--next-card-space) + var(--next-card-footer-space) - 125px))")
      expect(buildNextCardTrackMargin(3)).toBe("max(0px, calc(var(--next-card-space) + var(--next-card-footer-space) - 375px))")
    })
  })
})

describe("calculateCardBottomInset", () => {
  const CARD = { left: 55, right: 355 }

  describe("正常系", () => {
    it("画面の下に重ねた知らせがカードと横に重なるときは、知らせの上端から空ける", () => {
      expect(calculateCardBottomInset({ card: CARD, gap: 16, marginBottom: 61, notice: { left: 16, right: 359, top: 497 }, viewportHeight: 667 })).toBe(186)
    })
  })

  describe("異常系", () => {
    it("知らせが無ければ、下のタブの分から空ける", () => {
      expect(calculateCardBottomInset({ card: CARD, gap: 16, marginBottom: 61, notice: null, viewportHeight: 667 })).toBe(77)
    })

    it("知らせがカードと横に重ならない（1024px 以上の右下）ときは、知らせを見ない", () => {
      expect(calculateCardBottomInset({ card: { left: 355, right: 595 }, gap: 16, marginBottom: 0, notice: { left: 872, right: 1256, top: 678 }, viewportHeight: 800 })).toBe(16)
    })
  })
})

describe("isCardCoveredByNotice", () => {
  const NOTICE = { left: 16, right: 359, top: 497 }

  describe("正常系", () => {
    it("カードの下端から gap までが知らせの上端より下にあれば、覆う", () => {
      expect(isCardCoveredByNotice({ card: { bottom: 527, left: 20, right: 320 }, gap: 16, notice: NOTICE })).toBe(true)
    })
  })

  describe("境界値", () => {
    it("カードの下端から gap がちょうど知らせの上端なら、覆わない", () => {
      expect(isCardCoveredByNotice({ card: { bottom: 481, left: 20, right: 320 }, gap: 16, notice: NOTICE })).toBe(false)
    })
  })

  describe("異常系", () => {
    it("知らせがカードと横に重ならない（1024px 以上の右下）ときは、覆わない", () => {
      expect(isCardCoveredByNotice({ card: { bottom: 760, left: 580, right: 820 }, gap: 16, notice: { left: 872, right: 1256, top: 685 } })).toBe(false)
    })
  })
})

describe("calculateScrollTarget", () => {
  describe("正常系", () => {
    it("マスが画面の上から 40% に来るスクロールの位置を返す", () => {
      expect(calculateScrollTarget({ action: { bottom: 960, top: 906 }, actionTopInset: 0, bottomInset: 0, cardBottom: 1000, elementTop: 900, lumiTop: 800, scrollY: 0, topInset: 0, viewportHeight: 800 })).toBe(580)
    })

    it("40% に送ってもカードの下端が画面に入らないときは、カードが入るまで送る", () => {
      expect(calculateScrollTarget({ action: { bottom: 1200, top: 1146 }, actionTopInset: 60, bottomInset: 72, cardBottom: 1300, elementTop: 900, lumiTop: 800, scrollY: 0, topInset: 60, viewportHeight: 667 })).toBe(705)
    })
  })

  describe("境界値", () => {
    it("カードの下端まで送るとルミの頭が上のバーに隠れるときは、ルミの頭がバーの下に来る位置で止める", () => {
      expect(calculateScrollTarget({ action: { bottom: 1150, top: 1096 }, actionTopInset: 60, bottomInset: 72, cardBottom: 1300, elementTop: 900, lumiTop: 700, scrollY: 0, topInset: 60, viewportHeight: 667 })).toBe(640)
    })

    it("ルミの頭と主要ボタンの両方は入らないときは、主要ボタンが入るまで送る（ルミは上に隠れる）", () => {
      expect(calculateScrollTarget({ action: { bottom: 1250, top: 1196 }, actionTopInset: 60, bottomInset: 72, cardBottom: 1300, elementTop: 900, lumiTop: 600, scrollY: 0, topInset: 60, viewportHeight: 667 })).toBe(655)
    })

    it("長いページから戻ってルミが上のバーより上に隠れていれば、ルミが見える位置まで戻す", () => {
      expect(calculateScrollTarget({ action: { bottom: 350, top: 296 }, actionTopInset: 60, bottomInset: 72, cardBottom: 400, elementTop: 100, lumiTop: 10, scrollY: 600, topInset: 60, viewportHeight: 667 })).toBe(550)
    })

    it("今の位置で主要ボタンが上の帯の裏に隠れていれば、主要ボタンの上端が帯の下に来る位置まで戻す", () => {
      expect(calculateScrollTarget({ action: { bottom: 104, top: 50 }, actionTopInset: 116, bottomInset: 72, cardBottom: 120, elementTop: -20, scrollY: 900, topInset: 116, viewportHeight: 667 })).toBe(834)
    })
  })

  describe("異常系", () => {
    it("ジャンプの演出が無ければルミの頭では止めず、カードの下端まで送る。主要ボタンが見えていれば上には戻さない", () => {
      expect(calculateScrollTarget({ action: { bottom: 1150, top: 1096 }, actionTopInset: 60, bottomInset: 72, cardBottom: 1300, elementTop: 900, scrollY: 0, topInset: 60, viewportHeight: 667 })).toBe(705)
      expect(calculateScrollTarget({ action: { bottom: 350, top: 296 }, actionTopInset: 60, bottomInset: 72, cardBottom: 400, elementTop: 100, scrollY: 600, topInset: 60, viewportHeight: 667 })).toBeNull()
    })

    it("マスもカードも見えていれば動かさない", () => {
      expect(calculateScrollTarget({ action: { bottom: 380, top: 326 }, actionTopInset: 0, bottomInset: 0, cardBottom: 420, elementTop: 200, lumiTop: 100, scrollY: 0, topInset: 0, viewportHeight: 800 })).toBeNull()
    })

    it("今の位置が 40% の位置より下でも、ルミと主要ボタンが見えていれば戻さない", () => {
      expect(calculateScrollTarget({ action: { bottom: 380, top: 326 }, actionTopInset: 60, bottomInset: 0, cardBottom: 420, elementTop: 200, lumiTop: 100, scrollY: 300, topInset: 60, viewportHeight: 800 })).toBeNull()
    })
  })

  describe("低い画面の下の知らせ", () => {
    // 375×380 の画面で、上のバーと縮めた帯の下端に輪の 4px を足した scroll-margin-top が 116px
    const LOW_WINDOW = { actionTopInset: 116, scrollY: 0, topInset: 116, viewportHeight: 380 }

    it("主要ボタンが上の帯と知らせの間に入るなら、カードの下端を知らせの上に出す位置へ送る", () => {
      expect(calculateScrollTarget({ ...LOW_WINDOW, action: { bottom: 997, top: 943 }, bottomInset: 186, cardBottom: 1013, elementTop: 900 })).toBe(819)
    })

    it("主要ボタンが上の帯と知らせの間に入りきらないときは、主要ボタンの上端を上の帯の下に合わせ、知らせを主要ボタンに重ねる", () => {
      expect(calculateScrollTarget({ ...LOW_WINDOW, action: { bottom: 997, top: 943 }, bottomInset: 255, cardBottom: 1013, elementTop: 900 })).toBe(827)
    })

    it("主要ボタンが上の帯と知らせの間にちょうど入るなら、主要ボタンの下端を知らせの上に出す位置へ送る", () => {
      expect(calculateScrollTarget({ ...LOW_WINDOW, action: { bottom: 997, top: 943 }, bottomInset: 210, cardBottom: 997, elementTop: 900 })).toBe(827)
    })
  })

  describe("ユニットの帯", () => {
    const STICKY_BAND = { bottom: 112, top: 64 }

    it("送った位置で帯が上で途中から切れるなら、帯を丸ごと隠す（縮めた帯が出る）位置まで送る", () => {
      expect(calculateScrollTarget({ action: { bottom: 960, top: 906 }, actionTopInset: 60, bottomInset: 72, cardBottom: 1000, elementTop: 900, scrollY: 0, stickyBand: STICKY_BAND, topInset: 60, unitHeader: { bottom: 708, top: 505 }, viewportHeight: 812 })).toBe(596)
    })

    it("帯の位置が小数でも、丸めた後に帯の下端が縮めた帯の下端より下に残らないよう切り上げて送る", () => {
      expect(calculateScrollTarget({ action: { bottom: 960, top: 906 }, actionTopInset: 60, bottomInset: 72, cardBottom: 1000, elementTop: 900, scrollY: 0, stickyBand: STICKY_BAND, topInset: 60, unitHeader: { bottom: 708.3, top: 505 }, viewportHeight: 812 })).toBe(597)
    })

    it("帯を隠すとルミの頭が縮めた帯の下に入らないときは、帯が丸ごと見える位置まで戻す", () => {
      expect(calculateScrollTarget({ action: { bottom: 960, top: 906 }, actionTopInset: 60, bottomInset: 72, cardBottom: 1000, elementTop: 900, lumiTop: 780, scrollY: 0, stickyBand: STICKY_BAND, topInset: 200, unitHeader: { bottom: 708, top: 505 }, viewportHeight: 812 })).toBe(441)
    })

    it("ページの終わりまで送っても帯を隠せないときは、帯が丸ごと見える位置まで戻す", () => {
      expect(calculateScrollTarget({ action: { bottom: 960, top: 906 }, actionTopInset: 60, bottomInset: 72, cardBottom: 1000, elementTop: 900, maxScrollY: 590, scrollY: 0, stickyBand: STICKY_BAND, topInset: 60, unitHeader: { bottom: 708, top: 505 }, viewportHeight: 812 })).toBe(441)
    })

    it("帯を隠せず、見せるとカードの下端が画面から出るときは、帯が切れたままにする（カードを先にする）", () => {
      expect(calculateScrollTarget({ action: { bottom: 1200, top: 1146 }, actionTopInset: 60, bottomInset: 72, cardBottom: 1300, elementTop: 900, lumiTop: 780, scrollY: 0, stickyBand: STICKY_BAND, topInset: 200, unitHeader: { bottom: 708, top: 505 }, viewportHeight: 812 })).toBe(575)
    })

    it("帯が丸ごと隠れるか丸ごと見える位置なら、ずらさない", () => {
      expect(calculateScrollTarget({ action: { bottom: 960, top: 906 }, actionTopInset: 60, bottomInset: 72, cardBottom: 1000, elementTop: 900, scrollY: 0, stickyBand: STICKY_BAND, topInset: 60, unitHeader: { bottom: 503, top: 300 }, viewportHeight: 812 })).toBe(575)
      expect(calculateScrollTarget({ action: { bottom: 960, top: 906 }, actionTopInset: 60, bottomInset: 72, cardBottom: 1000, elementTop: 900, scrollY: 0, stickyBand: STICKY_BAND, topInset: 60, unitHeader: { bottom: 903, top: 700 }, viewportHeight: 812 })).toBe(575)
    })
  })

  describe("カードの字の行と縮めた帯の下端", () => {
    // 667×375 の画面で、縮めた帯が 16〜68px、上の限り（scroll-margin-top）が 72px、下の知らせの上端が 207px（16px 空けて 191px まで）。
    // 行が無ければ、カードの下端を知らせの上に出す 893 へ送り、ユニットの帯（〜700）は縮めた帯の裏に隠れている
    const SHORT_WINDOW = {
      action: { bottom: 1070, top: 1016 },
      actionTopInset: 72,
      bottomInset: 184,
      cardBottom: 1084,
      elementTop: 860,
      scrollY: 0,
      stickyBand: { bottom: 68, top: 16 },
      topInset: 72,
      unitHeader: { bottom: 700, top: 500 },
      viewportHeight: 375,
    }
    // 小見出し・見出し・説明の 2 行。893 では見出し（59〜79px）を縮めた帯の下端が横切る
    const HEADING_LINES = [{ bottom: 946, top: 935 }, { bottom: 972, top: 952 }, { bottom: 990, top: 974 }, { bottom: 1006, top: 990 }]

    it("帯の下端が行の途中を横切るなら、行を帯の下に全部出す位置と帯の裏に全部入れる位置のうち、近いほう（出す位置）へずらす", () => {
      expect(calculateScrollTarget({ ...SHORT_WINDOW })).toBe(893)
      expect(calculateScrollTarget({ ...SHORT_WINDOW, headingLines: HEADING_LINES })).toBe(884)
    })

    it("帯の裏に入れる位置のほうが近ければ、そちらへずらす", () => {
      // 893 では見出し（57〜73px）の下の 5px を帯の下端が横切る
      const headingLines = [{ bottom: 944, top: 933 }, { bottom: 966, top: 950 }, { bottom: 984, top: 968 }]
      expect(calculateScrollTarget({ ...SHORT_WINDOW, headingLines })).toBe(898)
    })

    it("行を帯の下に出すと、ユニットの帯が縮めた帯の下から出てくるときは、帯の裏に入れる位置へずらす", () => {
      // 893 で見出し（67〜87px）の上の 1px を帯の下端が横切る。ユニットの帯は 893 でちょうど隠れるので、上へは戻せない
      const headingLines = [{ bottom: 954, top: 943 }, { bottom: 980, top: 960 }, { bottom: 998, top: 982 }]
      expect(calculateScrollTarget({ ...SHORT_WINDOW, headingLines, unitHeader: { bottom: 961, top: 761 } })).toBe(912)
    })

    it("行を帯の下に出すと主要ボタンの下端が知らせに隠れるときは、帯の裏に入れる位置へずらす（主要ボタンの上端は上の限りの下に残る）", () => {
      // カードの下端が主要ボタンの下端と同じで、主要ボタンの下端を知らせの上に出す 879 へ送る。879 では見出し（67〜87px）の上の 1px を帯の下端が横切る
      const headingLines = [{ bottom: 940, top: 929 }, { bottom: 966, top: 946 }, { bottom: 984, top: 968 }]
      expect(calculateScrollTarget({ ...SHORT_WINDOW, cardBottom: 1070, headingLines })).toBe(898)
    })

    it("帯の裏に入れると主要ボタンの上端が上の限りを越えるときは、遠くても出す位置へずらす", () => {
      // 主要ボタンの上端を縮めた帯の下端から 12px 下に残す（976 − 80 = 896 まで）。893 では説明（57〜73px）の下の 5px を帯の下端が横切り、入れる位置 898 のほうが近い
      expect(calculateScrollTarget({ ...SHORT_WINDOW, action: { bottom: 1030, top: 976 }, actionTopInset: 80, headingLines: [{ bottom: 966, top: 950 }] })).toBe(882)
    })

    it("帯の裏に入れるとルミの頭が上のバーの裏に入るときは、遠くても出す位置へずらす", () => {
      // ルミの頭（968px）を上のバー（72px）の下に残す（896 まで）。893 では説明（57〜73px）の下の 5px を帯の下端が横切り、入れる位置 898 のほうが近い
      expect(calculateScrollTarget({ ...SHORT_WINDOW, headingLines: [{ bottom: 966, top: 950 }], lumiTop: 968 })).toBe(882)
    })

    it("行の位置が小数なら、出す位置は切り捨て、入れる位置は切り上げる", () => {
      expect(calculateScrollTarget({ ...SHORT_WINDOW, headingLines: [{ bottom: 972.6, top: 952.6 }] })).toBe(884)
      expect(calculateScrollTarget({ ...SHORT_WINDOW, headingLines: [{ bottom: 965.4, top: 949.4 }] })).toBe(898)
    })

    it("出す位置も入れる位置も限りを越えるときは、ずらさない", () => {
      expect(calculateScrollTarget({ ...SHORT_WINDOW, headingLines: [{ bottom: 980, top: 960 }], maxScrollY: 905, unitHeader: { bottom: 961, top: 761 } })).toBe(893)
    })

    it("送った位置でユニットの帯が見えていて縮めた帯が出ないなら、行は見ない", () => {
      // 帯を隠すとルミの頭が縮めた帯の下に入らず、帯が丸ごと見える 441 へ戻す。441 では行（99〜119px）を縮めた帯の下端（112px）の高さが横切るが、縮めた帯は出ない
      expect(calculateScrollTarget({ action: { bottom: 960, top: 906 }, actionTopInset: 60, bottomInset: 72, cardBottom: 1000, elementTop: 900, headingLines: [{ bottom: 560, top: 540 }], lumiTop: 780, scrollY: 0, stickyBand: { bottom: 112, top: 64 }, topInset: 200, unitHeader: { bottom: 708, top: 505 }, viewportHeight: 812 })).toBe(441)
    })
  })
})

describe("calculateStepRevealTarget", () => {
  // 812px の画面で、上のバーと縮めた帯（120px）と下のタブ（72px）を除いた範囲
  const VISIBLE = { bottom: 740, top: 120 }

  describe("正常系", () => {
    it("籠が画面の上の外にあれば、籠の上に出る開く動きと塗るマスを合わせた範囲を、見える範囲の中ほどに置く位置を返す", () => {
      expect(calculateStepRevealTarget({ cage: { bottom: -248, top: -300 }, isCageOpening: true, tile: { bottom: -354, top: -420 }, maxScrollY: 3000, scrollY: 1200, visible: VISIBLE })).toBe(436)
    })

    it("塗るマスと籠が見える範囲に入りきらなければ、籠の下端を見える範囲の下端にそろえる", () => {
      expect(calculateStepRevealTarget({ cage: { bottom: -248, top: -300 }, isCageOpening: true, tile: { bottom: -834, top: -900 }, maxScrollY: 3000, scrollY: 1200, visible: VISIBLE })).toBe(212)
    })

    it("籠が見えていても、塗るマスが見える範囲の外なら、マスと籠を合わせた範囲を見える範囲の中ほどに置く", () => {
      expect(calculateStepRevealTarget({ cage: { bottom: 600, top: 548 }, isCageOpening: true, tile: { bottom: 100, top: 34 }, maxScrollY: 3000, scrollY: 1200, visible: VISIBLE })).toBe(1087)
    })

    it("籠の無い歩（その場で塗るだけ）なら、画面の外の塗るマスを見える範囲の中ほどに置く", () => {
      expect(calculateStepRevealTarget({ cage: null, isCageOpening: true, tile: { bottom: -354, top: -420 }, maxScrollY: 3000, scrollY: 1200, visible: VISIBLE })).toBe(383)
    })

    it("跳ぶ間のルミの頭が上のバーの下より上に出るなら、頭と塗るマスと着くマスを合わせた範囲を中ほどに置く（頭は上のバーの下まで、マスは見える範囲で数える）", () => {
      expect(calculateStepRevealTarget({ cage: null, isCageOpening: true, jump: { apex: { allowedTop: 64, top: 40 }, landing: { bottom: 666, top: 600 } }, maxScrollY: 3000, scrollY: 1200, tile: { bottom: 366, top: 300 }, visible: VISIBLE })).toBe(1151)
    })

    it("ユニットをまたぐ跳びでは、籠の上に出る開く動きと、ルミの頭と、着くマスを合わせて見せる", () => {
      expect(calculateStepRevealTarget({ cage: { bottom: 152, top: 100 }, isCageOpening: true, jump: { apex: { allowedTop: 64, top: 40 }, landing: { bottom: 666, top: 600 } }, maxScrollY: 3000, scrollY: 1200, tile: { bottom: 366, top: 300 }, visible: VISIBLE })).toBe(1129)
    })

    it("動きを減らす設定で籠が開く動きをしないときは、籠の上に開く動きの分を足さずに中ほどに置く", () => {
      expect(calculateStepRevealTarget({ cage: { bottom: 152, top: 100 }, isCageOpening: false, maxScrollY: 3000, scrollY: 1200, tile: { bottom: 366, top: 300 }, visible: VISIBLE })).toBe(1003)
    })

    it("跳ぶ間の頭と着くマスが入りきらなければ、頭を上のバーの下に置き、着くマスをできるだけ見せる", () => {
      expect(calculateStepRevealTarget({ cage: null, isCageOpening: true, jump: { apex: { allowedTop: 64, top: 40 }, landing: { bottom: 866, top: 800 } }, maxScrollY: 3000, scrollY: 1200, tile: { bottom: 366, top: 300 }, visible: VISIBLE })).toBe(1176)
    })

    it("動きを減らす設定で弧を描かない（頭の最高点が無い）跳びでは、塗るマスと着くマスを見せる", () => {
      expect(calculateStepRevealTarget({ cage: null, isCageOpening: false, jump: { landing: { bottom: 766, top: 700 } }, maxScrollY: 3000, scrollY: 1200, tile: { bottom: 366, top: 300 }, visible: VISIBLE })).toBe(1303)
    })
  })

  describe("境界値", () => {
    it("塗るマスと籠が見える範囲にちょうど入っていれば動かさない", () => {
      expect(calculateStepRevealTarget({ cage: { bottom: 740, top: 688 }, isCageOpening: true, tile: { bottom: 500, top: 434 }, maxScrollY: 3000, scrollY: 1200, visible: VISIBLE })).toBeNull()
    })

    it("籠の無い歩で、塗るマスが見える範囲にちょうど入っていれば動かさない", () => {
      expect(calculateStepRevealTarget({ cage: null, isCageOpening: true, tile: { bottom: 740, top: 674 }, maxScrollY: 3000, scrollY: 1200, visible: VISIBLE })).toBeNull()
    })

    it("跳ぶ間のルミの頭がちょうど上のバーの下にあり、塗るマスと着くマスが見える範囲に入っていれば動かさない", () => {
      expect(calculateStepRevealTarget({ cage: null, isCageOpening: true, jump: { apex: { allowedTop: 64, top: 64 }, landing: { bottom: 666, top: 600 } }, maxScrollY: 3000, scrollY: 1200, tile: { bottom: 366, top: 300 }, visible: VISIBLE })).toBeNull()
    })

    it("跳ぶ間のルミの頭は縮めた帯に重なってよく、見える範囲の上端より上でも上のバーの下なら動かさない", () => {
      expect(calculateStepRevealTarget({ cage: null, isCageOpening: true, jump: { apex: { allowedTop: 64, top: 80 }, landing: { bottom: 666, top: 600 } }, maxScrollY: 3000, scrollY: 1200, tile: { bottom: 366, top: 300 }, visible: VISIBLE })).toBeNull()
    })

    it("ページの終わりより先へは送らない", () => {
      expect(calculateStepRevealTarget({ cage: { bottom: 952, top: 900 }, isCageOpening: true, tile: { bottom: 846, top: 780 }, maxScrollY: 1200, scrollY: 1000, visible: VISIBLE })).toBe(1200)
    })
  })

  describe("異常系", () => {
    it("頭と塗るマスまで入らないほど高く跳ぶなら、塗るマスだけを見える範囲の中ほどに置く", () => {
      expect(calculateStepRevealTarget({ cage: null, isCageOpening: true, jump: { apex: { allowedTop: 64, top: -400 }, landing: { bottom: 666, top: 600 } }, maxScrollY: 3000, scrollY: 1200, tile: { bottom: 366, top: 300 }, visible: VISIBLE })).toBe(1103)
    })

    it("ページの終わりにいて、それより先へしか送れないときは動かさない", () => {
      expect(calculateStepRevealTarget({ cage: { bottom: 952, top: 900 }, isCageOpening: true, tile: { bottom: 846, top: 780 }, maxScrollY: 1200, scrollY: 1200, visible: VISIBLE })).toBeNull()
    })
  })
})

describe("findStuckUnitKey", () => {
  const REVEAL_BOTTOM = 112

  describe("正常系", () => {
    it("帯の下端が縮めた帯の下端より上に出て、まだ終わっていないユニットを返す", () => {
      expect(findStuckUnitKey([
        { bottom: 800, headerBottom: 100, key: "passive-voice" },
        { bottom: 1800, headerBottom: 1040, key: "relative-clauses" },
      ], REVEAL_BOTTOM)).toBe("passive-voice")
    })

    it("次のユニットの帯が上に出たら、そのユニットに替える", () => {
      expect(findStuckUnitKey([
        { bottom: -140, headerBottom: -900, key: "passive-voice" },
        { bottom: 860, headerBottom: 100, key: "relative-clauses" },
      ], REVEAL_BOTTOM)).toBe("relative-clauses")
    })
  })

  describe("異常系", () => {
    it("帯が縮めた帯より下に見えている間は出さない", () => {
      expect(findStuckUnitKey([{ bottom: 900, headerBottom: 200, key: "passive-voice" }], REVEAL_BOTTOM)).toBeNull()
    })

    it("ユニットの終わりまで上に出て、次のユニットの帯がまだ見えていれば出さない", () => {
      expect(findStuckUnitKey([
        { bottom: 100, headerBottom: -660, key: "passive-voice" },
        { bottom: 1100, headerBottom: 340, key: "relative-clauses" },
      ], REVEAL_BOTTOM)).toBeNull()
    })
  })
})
