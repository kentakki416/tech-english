import {
  buildPlanComparisonRows,
  buildPlanPageHref,
  describeCurrentPlan,
  describePlanPeriod,
  describePromoEndingNotice,
  describeTrialEndingHomeNotice,
  describeTrialEndingNotice,
  formatPlanName,
  resolvePlanPageEntryPoint,
} from "@/features/plan/plan-page"

const FREE_ENTITLEMENTS = {
  can_change_playback_rate: false,
  can_follow_highlight: false,
  can_play_by_paragraph: false,
  can_practice_all_grammar_chapters: false,
  can_see_detailed_analytics: false,
  daily_new_passage_limit: 3,
  should_show_ads: true,
  vocabulary_card_limit: 200,
  vocabulary_daily_review_limit: 20,
}

const PRO_ENTITLEMENTS = {
  can_change_playback_rate: true,
  can_follow_highlight: true,
  can_play_by_paragraph: true,
  can_practice_all_grammar_chapters: true,
  can_see_detailed_analytics: true,
  daily_new_passage_limit: null,
  should_show_ads: false,
  vocabulary_card_limit: null,
  vocabulary_daily_review_limit: null,
}

describe("buildPlanPageHref", () => {
  describe("正常系", () => {
    it("リンクを置いた場所を ?from= に付ける", () => {
      expect(buildPlanPageHref("ad_slot")).toBe("/settings/plan?from=ad_slot")
      expect(buildPlanPageHref("analytics_teaser")).toBe("/settings/plan?from=analytics_teaser")
      expect(buildPlanPageHref("avatar_menu")).toBe("/settings/plan?from=avatar_menu")
      expect(buildPlanPageHref("daily_limit_wall")).toBe("/settings/plan?from=daily_limit_wall")
      expect(buildPlanPageHref("locked_chapter")).toBe("/settings/plan?from=locked_chapter")
      expect(buildPlanPageHref("playback_rate")).toBe("/settings/plan?from=playback_rate")
      expect(buildPlanPageHref("promo_ending_notice")).toBe("/settings/plan?from=promo_ending_notice")
      expect(buildPlanPageHref("settings")).toBe("/settings/plan?from=settings")
      expect(buildPlanPageHref("trial_ending_notice")).toBe("/settings/plan?from=trial_ending_notice")
    })
  })
})

describe("resolvePlanPageEntryPoint", () => {
  describe("正常系", () => {
    it("リンクを置いた場所の値は、そのまま返す", () => {
      expect(resolvePlanPageEntryPoint("ad_slot")).toBe("ad_slot")
      expect(resolvePlanPageEntryPoint("analytics_teaser")).toBe("analytics_teaser")
      expect(resolvePlanPageEntryPoint("avatar_menu")).toBe("avatar_menu")
      expect(resolvePlanPageEntryPoint("daily_limit_wall")).toBe("daily_limit_wall")
      expect(resolvePlanPageEntryPoint("promo_ending_notice")).toBe("promo_ending_notice")
      expect(resolvePlanPageEntryPoint("settings")).toBe("settings")
      expect(resolvePlanPageEntryPoint("trial_ending_notice")).toBe("trial_ending_notice")
    })

    it("?from= が無ければ direct", () => {
      expect(resolvePlanPageEntryPoint(undefined)).toBe("direct")
    })
  })

  describe("異常系", () => {
    it("決まっていない値と、2 つ以上付いた値は direct", () => {
      expect(resolvePlanPageEntryPoint("<script>")).toBe("direct")
      expect(resolvePlanPageEntryPoint(["avatar_menu", "daily_limit_wall"])).toBe("direct")
    })
  })
})

describe("formatPlanName", () => {
  describe("正常系", () => {
    it("プランの表示名を返す", () => {
      expect(formatPlanName("free")).toBe("Free")
      expect(formatPlanName("pro")).toBe("Pro")
    })
  })
})

describe("describePlanPeriod", () => {
  describe("正常系", () => {
    it("Free は無料で使えることを返す", () => {
      expect(describePlanPeriod({ ends_at: null, is_promo_pro: false, plan: "free" }, "Asia/Tokyo")).toBe("無料で使えます")
    })

    it("期限の無い Pro は、期限が無いことを返す", () => {
      expect(describePlanPeriod({ ends_at: null, is_promo_pro: false, plan: "pro" }, "Asia/Tokyo")).toBe("期限はありません")
    })

    it("期限つきの Pro は、終わる日時を利用者のタイムゾーンで出し、過ぎると Free に戻ることを返す", () => {
      expect(describePlanPeriod({ ends_at: "2027-01-31T14:59:59.000Z", is_promo_pro: false, plan: "pro" }, "Asia/Tokyo"))
        .toBe("2027年1月31日 23:59 まで。過ぎると Free に戻ります")
      expect(describePlanPeriod({ ends_at: "2027-01-31T14:59:59.000Z", is_promo_pro: false, plan: "pro" }, "UTC"))
        .toBe("2027年1月31日 14:59 まで。過ぎると Free に戻ります")
    })

    it("全員 Pro の期間だけで Pro なら、公開記念の期間で全員が使えることと、終わる日時を利用者のタイムゾーンで出し、料金も手続きも要らずに Free に戻ることを返す", () => {
      expect(describePlanPeriod({ ends_at: "2027-01-31T15:00:00.000Z", is_promo_pro: true, plan: "pro" }, "Asia/Tokyo"))
        .toBe("公開記念の期間中は、全員が Pro を使えます（2027年2月1日 00:00 まで）。過ぎると自動で Free に戻ります。料金はかからず、手続きも要りません")
      expect(describePlanPeriod({ ends_at: "2027-01-31T15:00:00.000Z", is_promo_pro: true, plan: "pro" }, "UTC"))
        .toBe("公開記念の期間中は、全員が Pro を使えます（2027年1月31日 15:00 まで）。過ぎると自動で Free に戻ります。料金はかからず、手続きも要りません")
    })
  })
})

describe("describeCurrentPlan", () => {
  const subscription = {
    cancel_at_period_end: false,
    current_period_ends_at: "2027-02-01T03:00:00.000Z",
    interval: "month" as const,
    status: "active" as const,
    trial_ends_at: null,
  }

  describe("正常系", () => {
    it("支払い中は、月額か年額と次の請求の日時を返す", () => {
      expect(describeCurrentPlan({ ends_at: "2027-02-02T03:00:00.000Z", is_promo_pro: false, plan: "pro", subscription }, "Asia/Tokyo"))
        .toBe("月額。次の請求は 2027年2月1日 12:00 です")
    })

    it("解約を予約していれば、期間の終わりに Free に戻ることを返す", () => {
      expect(describeCurrentPlan({ ends_at: "2027-02-01T03:00:00.000Z", is_promo_pro: false, plan: "pro", subscription: { ...subscription, cancel_at_period_end: true, interval: "year" } }, "Asia/Tokyo"))
        .toBe("年額。解約を予約しています。2027年2月1日 12:00 に Free に戻ります")
    })

    it("体験中は、体験の終わる日時と請求の金額を返す", () => {
      expect(describeCurrentPlan({
        ends_at: "2027-01-09T05:32:00.000Z",
        is_promo_pro: false,
        plan: "pro",
        subscription: { ...subscription, current_period_ends_at: "2027-01-08T05:32:00.000Z", interval: "year", status: "trialing", trial_ends_at: "2027-01-08T05:32:00.000Z" },
      }, "Asia/Tokyo")).toBe("年額・無料体験中。2027年1月8日 14:32 に 7,800\u00a0円（税込）を請求します")
    })

    it("体験の途中で解約したら、料金がかからないことを返す", () => {
      expect(describeCurrentPlan({
        ends_at: null,
        is_promo_pro: false,
        plan: "free",
        subscription: { ...subscription, cancel_at_period_end: true, interval: "year", status: "trialing", trial_ends_at: "2027-01-08T05:32:00.000Z" },
      }, "Asia/Tokyo")).toBe("無料体験を解約しました。料金はかかりません")
    })

    it("支払いに失敗していれば、カードを確かめる場所を返す", () => {
      expect(describeCurrentPlan({ ends_at: "2027-01-20T03:00:00.000Z", is_promo_pro: false, plan: "pro", subscription: { ...subscription, status: "past_due" } }, "Asia/Tokyo"))
        .toBe("月額。お支払いに失敗しました。「支払いの管理を開く」からカードを確かめてください")
    })

    it("更新を続ける購読（支払い中・体験中）には、Pro の終わり（ends_at）で「過ぎると Free に戻ります」と出さない", () => {
      const trialingSubscription = { ...subscription, interval: "year" as const, status: "trialing" as const, trial_ends_at: "2027-01-08T05:32:00.000Z" }
      expect(describeCurrentPlan({ ends_at: "2027-02-02T03:00:00.000Z", is_promo_pro: false, plan: "pro", subscription }, "Asia/Tokyo")).not.toContain("Free に戻ります")
      expect(describeCurrentPlan({ ends_at: "2027-01-09T05:32:00.000Z", is_promo_pro: false, plan: "pro", subscription: trialingSubscription }, "Asia/Tokyo")).not.toContain("Free に戻ります")
    })

    it("購読が無く全員 Pro の期間だけで Pro なら、公開記念の文を返す", () => {
      expect(describeCurrentPlan({ ends_at: "2027-01-31T14:59:59.000Z", is_promo_pro: true, plan: "pro", subscription: null }, "Asia/Tokyo"))
        .toBe("公開記念の期間中は、全員が Pro を使えます（2027年1月31日 23:59 まで）。過ぎると自動で Free に戻ります。料金はかからず、手続きも要りません")
    })

    it("購読が無い・終わった購読なら、プランの期間の文を返す", () => {
      expect(describeCurrentPlan({ ends_at: null, is_promo_pro: false, plan: "free", subscription: null }, "Asia/Tokyo")).toBe("無料で使えます")
      expect(describeCurrentPlan({ ends_at: null, is_promo_pro: false, plan: "free", subscription: { ...subscription, status: "canceled" } }, "Asia/Tokyo")).toBe("無料で使えます")
    })
  })
})

describe("describePromoEndingNotice", () => {
  describe("正常系", () => {
    it("知らせを出すなら、終わる日時を利用者のタイムゾーンで入れた文を返す", () => {
      expect(describePromoEndingNotice({ ends_at: "2027-01-31T15:00:00.000Z", should_show_promo_ending_notice: true }, "Asia/Tokyo"))
        .toBe("公開記念で全員が Pro を使える期間は、2027年2月1日 00:00 までです。過ぎると自動で Free に戻ります")
      expect(describePromoEndingNotice({ ends_at: "2027-01-31T15:00:00.000Z", should_show_promo_ending_notice: true }, "UTC"))
        .toBe("公開記念で全員が Pro を使える期間は、2027年1月31日 15:00 までです。過ぎると自動で Free に戻ります")
    })
  })

  describe("異常系", () => {
    it("知らせを出さないなら、終わる日時があっても null", () => {
      expect(describePromoEndingNotice({ ends_at: "2027-01-31T15:00:00.000Z", should_show_promo_ending_notice: false }, "Asia/Tokyo")).toBeNull()
    })

    it("終わる日時が無ければ、知らせを出すとされても null", () => {
      expect(describePromoEndingNotice({ ends_at: null, should_show_promo_ending_notice: true }, "Asia/Tokyo")).toBeNull()
    })
  })
})

describe("describeTrialEndingNotice", () => {
  describe("正常系", () => {
    it("知らせを出すなら、続けない場合の解約の手順と、無料体験中の解約は料金がかからないことを返す", () => {
      expect(describeTrialEndingNotice({ should_show_trial_ending_notice: true }))
        .toBe("無料体験はまもなく終わります。続けない場合は、それまでに下の「支払いの管理を開く」から解約してください。無料体験中に解約すれば、料金はかかりません")
    })
  })

  describe("異常系", () => {
    it("知らせを出さないなら null", () => {
      expect(describeTrialEndingNotice({ should_show_trial_ending_notice: false })).toBeNull()
    })
  })
})

describe("describeTrialEndingHomeNotice", () => {
  const trialingSubscription = {
    cancel_at_period_end: false,
    current_period_ends_at: "2027-01-08T05:32:00.000Z",
    interval: "year" as const,
    status: "trialing" as const,
    trial_ends_at: "2027-01-08T05:32:00.000Z",
  }

  describe("正常系", () => {
    it("知らせを出すなら、体験の終わる日時（利用者のタイムゾーン）と、請求する支払いの期間の単位と金額を入れた文を返す", () => {
      expect(describeTrialEndingHomeNotice({ should_show_trial_ending_notice: true, subscription: trialingSubscription }, "Asia/Tokyo"))
        .toBe("無料体験は 2027年1月8日 14:32 に終わり、年額 7,800\u00a0円（税込）を請求します。続けない場合は、それまでに解約してください")
    })
  })

  describe("異常系", () => {
    it("知らせを出さないなら null", () => {
      expect(describeTrialEndingHomeNotice({ should_show_trial_ending_notice: false, subscription: trialingSubscription }, "Asia/Tokyo")).toBeNull()
    })

    it("知らせを出すとされても、購読か体験の終わりが無ければ null", () => {
      expect(describeTrialEndingHomeNotice({ should_show_trial_ending_notice: true, subscription: null }, "Asia/Tokyo")).toBeNull()
      expect(describeTrialEndingHomeNotice({ should_show_trial_ending_notice: true, subscription: { ...trialingSubscription, trial_ends_at: null } }, "Asia/Tokyo")).toBeNull()
    })
  })
})

describe("buildPlanComparisonRows", () => {
  describe("正常系", () => {
    it("新しい問題の 1 日の上限・単語帳の上限・文法の問題を解ける章・読み上げの使い方・詳しい分析・広告の有無を、api が返したプランの順に並べる", () => {
      const rows = buildPlanComparisonRows([
        { entitlements: FREE_ENTITLEMENTS, plan: "free" },
        { entitlements: PRO_ENTITLEMENTS, plan: "pro" },
      ])

      expect(rows).toEqual([
        {
          cells: [{ plan: "free", text: "1\u00a0日 3\u00a0問まで" }, { plan: "pro", text: "無制限" }],
          label: "新しい問題",
          note: "解き直しと再開は数えません",
        },
        {
          cells: [{ plan: "free", text: "カード 200\u00a0枚・復習\u00a01\u00a0日 20\u00a0枚まで" }, { plan: "pro", text: "無制限" }],
          label: "単語帳",
          note: "定着した単語は数えません。新しい単語が 1\u00a0日に出る数は、Free と Pro で同じです",
        },
        {
          cells: [{ plan: "free", text: "Pro の印が無い章" }, { plan: "pro", text: "すべての章" }],
          label: "文法の問題",
          note: "確認問題と章末テスト。解説はどの章も読めます",
        },
        {
          cells: [{ plan: "free", text: "等速で全文" }, { plan: "pro", text: "速さの変更・段落ごと・単語の追従" }],
          label: "読み上げ",
          note: "全文の再生はどちらも使えます",
        },
        {
          cells: [{ plan: "free", text: "設問の種類別まで" }, { plan: "pro", text: "タグ別・読む速さ・間違えた設問" }],
          label: "詳しい分析",
          note: "進捗の画面。設問の種類別の正答率はどちらも見られます",
        },
        {
          cells: [{ plan: "free", text: "あり" }, { plan: "pro", text: "なし" }],
          label: "広告",
          note: "解いている間・復習の間は出しません",
        },
      ])
    })

    it("単語帳の上限が片方だけなら、その上限だけを出す", () => {
      const rows = buildPlanComparisonRows([{ entitlements: { ...FREE_ENTITLEMENTS, vocabulary_card_limit: null }, plan: "free" }])

      expect(rows.find((row) => row.label === "単語帳")?.cells).toEqual([{ plan: "free", text: "復習\u00a01\u00a0日 20\u00a0枚まで" }])
    })

    it("読み上げは、api が使えると返した使い方だけを並べる", () => {
      const rows = buildPlanComparisonRows([{ entitlements: { ...FREE_ENTITLEMENTS, can_play_by_paragraph: true }, plan: "free" }])

      expect(rows.find((row) => row.label === "読み上げ")?.cells).toEqual([{ plan: "free", text: "段落ごと" }])
    })
  })
})
