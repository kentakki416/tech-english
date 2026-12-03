# LottieFiles への問い合わせの下書き

LottieFiles の公式のページ（商用利用の案内・利用規約・Lottie AI の規約・料金。どれも 2026-12-04 に読んだ）に書かれていなかった点を、support@lottiefiles.com に聞くための下書き。**まだ送っていない。オーナーが中身を確かめて送る。** 調べた結果は [tool-licenses.md](./tool-licenses.md#lottiefiles)。

## 聞くこと

| # | 聞くこと | 書かれていたこと | 答えで決まること |
| --- | --- | --- | --- |
| 1 | 商用利用の案内の「Starter」は、利用規約の「Free」と同じプランか | 案内は Starter、同じ日に改定した利用規約は Free と書く | 今のオーナーのプランが商用不可かの確認 |
| 2 | Team は 1 人で契約できるか。最低の年額はいくらか | 料金の表の「Editors」が Team だけ「2+」 | Team にするときの費用（1 人なら年 $299.88、2 人からなら年 $599.76） |
| 3 | 無料のときに Creator で作った・直したものを、Team に上げた後に商用で使えるか。作り直しが要るなら、開いて保存し直すだけで足りるか | 利用規約は「created under the Individual Plan or Free Plan」と、作ったときのプランで区切る書き方 | 今ある試作と `kenttaki-bot.lottie` を使えるか |
| 4 | Team をやめた後も、Team の期間に作ったものを商用で使い続けられるか | 書かれていない | Team を 1 年だけ契約する案が成り立つか |
| 5 | Creator MCP（AI のエージェントが Creator を操作する）と、Creator の中の AI の画像・音の生成は、Lottie AI の規約（どのプランでも商用可）に当たるか、プランの制限に当たるか | Lottie AI の規約の定義は「文章から動きを作るサービス」 | MCP で作ったものの扱い |
| 6 | 公開の無料素材（Lottie Simple License）を、無料プランの Creator で直したものを商用で使えるか。LottieFiles の外（JSON を手で直すなど）で直したものはどうか | 案内は「work you create, edit, or customize using LottieFiles services」を制限の対象にする | 無料素材を直して使えるか |
| 7 | 作者の欄が「LottieFiles」の `.lottie` は、LottieFiles の公式の無料素材か。元の素材のページを調べる方法はあるか | 書かれていない | `celebration.lottie` の出典の特定 |

## 下書き（英文）

`[ ]` はオーナーが埋める。個人の名前・メールアドレス・ワークスペースの名前は、送るときにオーナーが入れる。

```text
To: support@lottiefiles.com
Subject: Questions about commercial use, plan names, and Team plan seats

Hello LottieFiles team,

I am an individual developer building a subscription web app with in-app
advertising, and I plan to promote it on social media (Instagram and X).
I understand this counts as commercial use. I am currently on the free plan
(workspace: [workspace name]) and would like to confirm a few points before
deciding whether to upgrade. I have read the Commercial Use guide
(help.lottiefiles.com/commercial-use-guide), the Terms of Use and the
Lottie AI Terms (both last modified 10 November 2026), and the pricing page.

1. Plan names
   The Commercial Use guide lists "Starter" as a plan that does not allow
   commercial use, while the Terms of Use refer to the "Free Plan".
   Is the "Starter" plan the same as the Free plan?

2. Minimum seats on the Team plan
   The comparison table on the pricing page shows "2+" editors for Team.
   Can a single person subscribe to the Team plan with one seat, or is the
   minimum two seats? What is the minimum annual price?

3. Animations created on the free plan
   If I created or edited animations in Lottie Creator while on the free
   plan, may I use them commercially after upgrading to Team?
   If not, is it enough to open and re-save them in a Team workspace,
   or do they have to be recreated from scratch?

4. After a Team subscription ends
   If I create animations during a Team subscription and later cancel or
   downgrade, may I keep using those animations commercially (for example,
   files already shipped in my app or already published videos)?

5. Lottie Creator MCP and Creator AI features
   The Lottie AI Terms allow commercial use of Lottie AI outputs on every
   plan. Does this apply to animations made through the Lottie Creator MCP
   (an AI agent operating Creator), or to images and sounds generated with
   AI inside Creator? Or do these follow the commercial-use rules of my plan?

6. Editing free public animations
   Free public animations are under the Lottie Simple License, which allows
   commercial use. If I edit such an animation in Lottie Creator while on the
   free plan, may I use the edited version commercially?
   And if I edit it outside LottieFiles services (for example, by editing
   the JSON by hand), is only the Lottie Simple License relevant?

7. Identifying a free animation
   I have a .lottie file whose author metadata says "LottieFiles", but I no
   longer know its original page. Is a file with this metadata one of
   LottieFiles' official free animations? Is there a way to find the
   original listing (for example, by its file ID or metadata)?

Thank you for your help.

Best regards,
[Your name]
```

## 送った後

- 答えを [tool-licenses.md](./tool-licenses.md#lottiefiles) の「分からなかった 3 点」と「tech-english での可否」に写し、[legal-checklist.md](./legal-checklist.md#専門家に確かめる点) の #12 を閉じる。
- 2 と 3 の答えで、Team にするかを D39 (2) のとおりオーナーに諮る。
