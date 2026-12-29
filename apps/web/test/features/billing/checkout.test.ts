import {
  buildCheckoutCompleteRows,
  buildCheckoutOptions,
  buildCheckoutQuote,
  buildCheckoutTermsRows,
  buildCreatedCheckoutQuote,
  isSameCheckoutQuote,
  parseCheckoutInterval,
} from "@/features/billing/checkout"

const CANCELLATION_TEXT = "いつでも「設定」→「プラン」→「支払いの管理」から解約できます（メールでも受け付けます）。"
  + "解約すると次の更新日からの請求が止まり、今の期間の終わりまでは Pro を使えます。解約の手数料はかかりません。支払い済みの期間の日割りの返金はありません"

describe("parseCheckoutInterval", () => {
  describe("正常系", () => {
    it("month・year をそのまま返す", () => {
      expect(parseCheckoutInterval("month")).toBe("month")
      expect(parseCheckoutInterval("year")).toBe("year")
    })
  })

  describe("異常系", () => {
    it("ほかの値・複数・無いときは null", () => {
      expect(parseCheckoutInterval("week")).toBeNull()
      expect(parseCheckoutInterval(["month", "year"])).toBeNull()
      expect(parseCheckoutInterval(undefined)).toBeNull()
    })
  })
})

describe("buildCheckoutQuote", () => {
  describe("正常系", () => {
    it("年額で体験を使えるなら、体験の終わりを 7 日と Session を開いておける 60 分の後にする", () => {
      expect(buildCheckoutQuote({ interval: "year", isYearlyTrialAvailable: true, now: new Date("2027-01-01T05:32:10.000Z") })).toEqual({
        hasTrial: true,
        quotedAt: "2027-01-01T05:32:10.000Z",
        trialEndsAt: "2027-01-08T06:32:10.000Z",
      })
    })

    it("体験を使ったことのある年額と月額は、体験なし", () => {
      const now = new Date("2027-01-01T05:32:10.000Z")
      expect(buildCheckoutQuote({ interval: "year", isYearlyTrialAvailable: false, now })).toEqual({ hasTrial: false, quotedAt: now.toISOString(), trialEndsAt: null })
      expect(buildCheckoutQuote({ interval: "month", isYearlyTrialAvailable: true, now })).toEqual({ hasTrial: false, quotedAt: now.toISOString(), trialEndsAt: null })
    })
  })
})

describe("buildCheckoutTermsRows", () => {
  describe("正常系", () => {
    it("月額は、申し込みの内容を月額の文面で、次の更新日を利用者のタイムゾーンで出す", () => {
      const quote = buildCheckoutQuote({ interval: "month", isYearlyTrialAvailable: true, now: new Date("2026-12-16T03:00:00.000Z") })
      expect(buildCheckoutTermsRows("month", quote, "Asia/Tokyo")).toEqual([
        { label: "プラン", strongText: null, text: "tech-english Pro（月額）" },
        { label: "契約の期間", strongText: null, text: "1 か月ごとの自動更新。次の更新日は 2027年1月16日で、以後も解約するまで同じ条件で更新されます" },
        { label: "料金", strongText: "月額 980\u00a0円（税込）", text: "1 年間続けた場合の合計の目安：11,760\u00a0円（税込）" },
        { label: "支払いの時期と方法", strongText: null, text: "クレジットカード。今日の申し込みのときに 1 回目の 980\u00a0円を支払い、以後は更新日ごとに自動で請求します" },
        { label: "使い始め", strongText: null, text: "支払いが終わると、すぐに Pro を使えます" },
        { label: "申し込みの期間", strongText: null, text: "定めはありません" },
        { label: "解約", strongText: null, text: CANCELLATION_TEXT },
      ])
    })

    /**
     * 期待値は、Stripe の sandbox の test clock で、それぞれの時刻に始めた購読の 1 回目の更新の請求が来た日（日本時間）
     */
    it.each([
      { expected: "2027年5月31日", interval: "month", startedAt: "2027-05-01T05:00:00+09:00", title: "月額・前の月が 30 日の月の 1 日 5 時（日本時間）" },
      { expected: "2027年3月29日", interval: "month", startedAt: "2027-03-01T05:00:00+09:00", title: "月額・前の月が 28 日の月の 1 日 5 時" },
      { expected: "2027年3月1日", interval: "month", startedAt: "2027-02-01T05:00:00+09:00", title: "月額・前の月が 31 日の月の 1 日 5 時" },
      { expected: "2027年3月1日", interval: "month", startedAt: "2027-01-31T05:00:00+09:00", title: "月額・月末の 5 時" },
      { expected: "2027年2月28日", interval: "month", startedAt: "2027-01-31T12:00:00+09:00", title: "月額・月末の 12 時" },
      { expected: "2028年5月1日", interval: "year", startedAt: "2027-05-01T05:00:00+09:00", title: "年額・1 日 5 時" },
      { expected: "2028年2月29日", interval: "month", startedAt: "2028-01-31T12:00:00+09:00", title: "月額・うるう年の 1 月の月末" },
      { expected: "2029年2月28日", interval: "year", startedAt: "2028-02-29T12:00:00+09:00", title: "年額・うるう年の 2 月 29 日" },
    ] as const)("次の更新日は Stripe と同じく UTC の暦で 1 期間後にし、同じ日が無い月は UTC の月末にする（$title）", ({ expected, interval, startedAt }) => {
      const quote = buildCheckoutQuote({ interval, isYearlyTrialAvailable: false, now: new Date(startedAt) })
      expect(buildCheckoutTermsRows(interval, quote, "Asia/Tokyo")[1]?.text).toContain(`次の更新日は ${expected}で`)
    })

    it.each([
      {
        expected: "次の更新日は 2027年3月1日（Stripe の画面で 2027年1月31日 09:00 以降に「登録」を押したときは 2027年2月28日）で",
        quotedAt: "2027-01-31T08:59:00+09:00",
        title: "月末の 8:59。9:00 に UTC の日が変わり、1 日早い 2 月 28 日になる",
      },
      { expected: "次の更新日は 2027年2月28日で", quotedAt: "2027-01-31T09:01:00+09:00", title: "月末の 9:01。Session が閉じるまで日は変わらない" },
      {
        expected: "次の更新日は 2027年3月29日（Stripe の画面で 2027年3月1日 09:00 以降に「登録」を押したときは 2027年4月1日）で",
        quotedAt: "2027-03-01T08:59:00+09:00",
        title: "3 月 1 日の 8:59。9:00 に UTC の月が変わり、4 月 1 日になる",
      },
      { expected: "次の更新日は 2027年4月1日で", quotedAt: "2027-03-01T09:01:00+09:00", title: "3 月 1 日の 9:01" },
      {
        expected: "次の更新日は 2027年2月16日（Stripe の画面で 2027年1月17日 00:00 以降に「登録」を押したときは 2027年2月17日）で",
        quotedAt: "2027-01-16T23:30:00+09:00",
        title: "日本時間の 0 時の 30 分前。0 時に申し込みの日が変わり、更新日も 1 日後になる",
      },
    ])("Session が閉じるまでに Stripe で登録する時刻で次の更新日が変わるなら、変わる時刻とその後の日も出す（$title）", ({ expected, quotedAt }) => {
      const quote = buildCheckoutQuote({ interval: "month", isYearlyTrialAvailable: false, now: new Date(quotedAt) })
      expect(buildCheckoutTermsRows("month", quote, "Asia/Tokyo")[1]?.text).toContain(expected)
    })

    it("次の更新日は利用者のタイムゾーンの日付で出す", () => {
      const quote = buildCheckoutQuote({ interval: "month", isYearlyTrialAvailable: false, now: new Date("2027-01-30T20:00:00.000Z") })
      expect(buildCheckoutTermsRows("month", quote, "Asia/Tokyo")[1]?.text).toContain("次の更新日は 2027年3月1日で")
      expect(buildCheckoutTermsRows("month", quote, "UTC")[1]?.text).toContain("次の更新日は 2027年2月28日で")
    })

    it("年額で体験ありは、体験の終わる日時に請求することを料金の行の初めに出し、日時を分まで出す", () => {
      const quote = buildCheckoutQuote({ interval: "year", isYearlyTrialAvailable: true, now: new Date("2027-01-01T05:32:10.000Z") })
      expect(buildCheckoutTermsRows("year", quote, "Asia/Tokyo")).toEqual([
        { label: "プラン", strongText: null, text: "tech-english Pro（年額・7 日間の無料体験つき）" },
        { label: "契約の期間", strongText: null, text: "7 日間の無料体験の後、1 年ごとの自動更新。体験の終わる 2027年1月8日から、解約するまで同じ条件で更新されます" },
        { label: "料金", strongText: "2027年1月8日 15:32 に 7,800\u00a0円（税込）を請求します", text: "無料体験の間（2027年1月1日〜2027年1月8日 15:32）は 0\u00a0円です。以後は 1 年ごとに 7,800\u00a0円（税込）" },
        { label: "支払いの時期と方法", strongText: null, text: "クレジットカード。今日はカードを登録するだけで、請求はありません。2027年1月8日 15:32 に 1 回目の 7,800\u00a0円を支払い、以後は更新日ごとに自動で請求します" },
        { label: "使い始め", strongText: null, text: "申し込みが終わると、すぐに Pro を使えます" },
        { label: "申し込みの期間", strongText: null, text: "定めはありません。無料体験は 1 人 1 回までです" },
        {
          label: "解約",
          strongText: null,
          text: "無料体験の間に解約すると、料金はかかりません（解約した時点で Free に戻ります）。2027年1月8日 15:32 までに「設定」→「プラン」→「支払いの管理」から解約してください（メールでも受け付けます）。"
            + "体験の後に解約すると、次の更新日からの請求が止まり、今の期間の終わりまでは Pro を使えます。解約の手数料はかかりません。支払い済みの期間の日割りの返金はありません",
        },
      ])
    })

    it("年額で体験なしは、体験を使えない理由を料金の行に足し、1 年の目安の行を出さない", () => {
      const quote = buildCheckoutQuote({ interval: "year", isYearlyTrialAvailable: false, now: new Date("2027-01-01T05:32:10.000Z") })
      expect(buildCheckoutTermsRows("year", quote, "Asia/Tokyo")).toEqual([
        { label: "プラン", strongText: null, text: "tech-english Pro（年額）" },
        { label: "契約の期間", strongText: null, text: "1 年ごとの自動更新。次の更新日は 2028年1月1日で、以後も解約するまで同じ条件で更新されます" },
        { label: "料金", strongText: "年額 7,800\u00a0円（税込）", text: "無料体験は 1 人 1 回までのため、今日のお申し込みから請求します" },
        { label: "支払いの時期と方法", strongText: null, text: "クレジットカード。今日の申し込みのときに 1 回目の 7,800\u00a0円を支払い、以後は更新日ごとに自動で請求します" },
        { label: "使い始め", strongText: null, text: "支払いが終わると、すぐに Pro を使えます" },
        { label: "申し込みの期間", strongText: null, text: "定めはありません" },
        { label: "解約", strongText: null, text: CANCELLATION_TEXT },
      ])
    })
  })
})

describe("isSameCheckoutQuote", () => {
  describe("正常系", () => {
    it("体験の終わりが同じ分なら同じ（秒の違いは見ない）", () => {
      expect(isSameCheckoutQuote({ hasTrial: true, trialEndsAt: "2027-01-08T05:32:10.000Z" }, { has_trial: true, trial_ends_at: "2027-01-08T05:32:59.999Z" })).toBe(true)
    })

    it("体験なし同士は同じ", () => {
      expect(isSameCheckoutQuote({ hasTrial: false, trialEndsAt: null }, { has_trial: false, trial_ends_at: null })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("体験の終わりの分が違えば違う", () => {
      expect(isSameCheckoutQuote({ hasTrial: true, trialEndsAt: "2027-01-08T05:32:59.000Z" }, { has_trial: true, trial_ends_at: "2027-01-08T05:33:00.000Z" })).toBe(false)
    })

    it("画面は体験ありで、作った申し込みが体験なしなら違う", () => {
      expect(isSameCheckoutQuote({ hasTrial: true, trialEndsAt: "2027-01-08T05:32:10.000Z" }, { has_trial: false, trial_ends_at: null })).toBe(false)
    })
  })
})

describe("buildCreatedCheckoutQuote", () => {
  describe("正常系", () => {
    it("作った申し込みの体験の終わりと、その 7 日と 60 分前を内容を決めた時刻にする", () => {
      const quote = buildCheckoutQuote({ interval: "year", isYearlyTrialAvailable: true, now: new Date("2027-01-01T05:32:10.000Z") })
      expect(buildCreatedCheckoutQuote(quote, { has_trial: true, trial_ends_at: "2027-01-08T06:35:00.000Z" }))
        .toEqual({ hasTrial: true, quotedAt: "2027-01-01T05:35:00.000Z", trialEndsAt: "2027-01-08T06:35:00.000Z" })
    })

    it("体験なしになったら、内容を決めた時刻は画面のまま", () => {
      const quote = buildCheckoutQuote({ interval: "year", isYearlyTrialAvailable: true, now: new Date("2027-01-01T05:32:10.000Z") })
      expect(buildCreatedCheckoutQuote(quote, { has_trial: false, trial_ends_at: null }))
        .toEqual({ hasTrial: false, quotedAt: "2027-01-01T05:32:10.000Z", trialEndsAt: null })
    })
  })
})

describe("buildCheckoutCompleteRows", () => {
  const session = {
    amount: 7800,
    cancel_at_period_end: false,
    currency: "jpy",
    current_period_ends_at: "2027-01-08T05:32:10.000Z",
    interval: "year" as const,
    status: "trialing" as const,
    trial_ends_at: "2027-01-08T05:32:10.000Z",
  }

  describe("正常系", () => {
    it("プラン・次の請求の日時と金額・解約の方法を出す", () => {
      expect(buildCheckoutCompleteRows(session, "Asia/Tokyo")).toEqual([
        { label: "プラン", strongText: null, text: "tech-english Pro（年額）" },
        { label: "次の請求", strongText: "2027年1月8日 14:32 に 7,800\u00a0円（税込）", text: null },
        { label: "解約", strongText: null, text: "「設定」→「プラン」→「支払いの管理」から、いつでも解約できます" },
      ])
    })

    it("解約を予約していれば、次の請求は無く、期間の終わりに Free に戻ることを出す", () => {
      expect(buildCheckoutCompleteRows({ ...session, cancel_at_period_end: true, interval: "month" }, "Asia/Tokyo")[1])
        .toEqual({ label: "次の請求", strongText: null, text: "ありません（解約を予約しています。2027年1月8日 14:32 に Free に戻ります）" })
    })
  })
})

describe("buildCheckoutOptions", () => {
  describe("正常系", () => {
    it("月額・年額の順に、最終確認画面へのリンクと税込みの料金を返す。年額は体験を使えるときだけ体験つきと書く", () => {
      expect(buildCheckoutOptions(true).map(({ href, note, price }) => ({ href, note, price }))).toEqual([
        { href: "/settings/plan/checkout?interval=month", note: "1 か月ごとに自動で更新します", price: "980\u00a0円" },
        { href: "/settings/plan/checkout?interval=year", note: "初めての方は 7 日間の無料体験つき。体験の後に請求します", price: "7,800\u00a0円" },
      ])
      expect(buildCheckoutOptions(false)[1]?.note).toBe("1 年ごとに自動で更新します")
    })
  })
})
