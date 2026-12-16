# billing（決済・Stripe）

web の Pro のサブスクを Stripe でつなぐ。申し込みは Stripe Checkout、解約とカードの変更は Customer Portal、状態の反映は webhook。

## 目次

- [仕様の正本](#仕様の正本)
- [step](#step)

## 仕様の正本

この機能の仕様は relaunch の文書を正とし、ここには写さない。

| 何を | どこ |
| --- | --- |
| 範囲と完了条件 | `docs/kentakki416/relaunch/director/roadmap.md` の M8 |
| 最終確認画面の文面と実装への要求（C1〜C10） | `docs/kentakki416/relaunch/ads/legal-drafts/checkout-confirmation.md` |
| テーブルと webhook の方向 | `docs/kentakki416/relaunch/ads/engineering-requirements.md` の「Stripe をつなぐときに足すもの」 |
| 決めたこと | `docs/kentakki416/relaunch/decisions.md` の D175 |

## step

| step | 中身 | 状態 |
| --- | --- | --- |
| step1（M8-1） | 決済の api（Checkout・Portal・webhook・`resolvePlan`・退会での解約）。設計書なし（#319 の本文が設計） | マージ済み（#319） |
| [step2（M8-2）](./tasks/step2-web-checkout.md) | 申し込みと解約の画面（web） | 実装中 |
