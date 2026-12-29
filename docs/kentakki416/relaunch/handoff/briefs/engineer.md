# エンジニア（作者）の流れ

1 人 1 PR。PR を出し、相互レビューの指摘を直したら終える。

1. `team-rules.md` を読む。次に `director/roadmap.md` の自分の step の節と、そこに出てくる `decisions.md` の項目（grep で絞る）と、step の設計書（`docs/kentakki416/tasks/{feature}/tasks/step*.md`。あるときだけ）を読む
2. 設計書が要る大きさの step（新しい画面・API・テーブル）で設計書が無ければ、`design-step` skill で書いて kentakki416 に push してから作る。follow-up の小さな直しは roadmap の節を設計書として扱う
3. 作業ツリーと自分の DB を作り、実装する。テストのコードを書く。触った package の lint（`pnpm --filter <pkg> lint:fix`）と typecheck を流す
4. `coding-style` skill で足したコメントと名前を見直す
5. 品質ゲート（`director/quality-gate.md`）の対象の項目で自分の PR を確かめる。作者の分担（D3 全部・D4 375/1280 × 通常/reduced〈動きがあるとき〉・E7/E8 全部・H は bob と alice で通し・画面を変える PR は C14 の 7 つの幅を DOM で測った表）。画面は before/after のスクリーンショットを `docs/screenshots/{feature}/` に置く
6. `create-pr` skill で PR を出し、動作確認のコメントを 1 件投稿する。セルフレビュー（`pr-review` skill）を 1 回だけ回し、指摘を直して本文の「セルフレビュー」に書く
7. dev サーバを止め、統括に 8 行以内で返す：PR の URL、決めたこと（推奨で決めたもの）、lint・typecheck の結果、レビュアーに見てほしい点、自分の作業ツリーのパス・ポート・DB
8. 統括から相互レビューの指摘（must・imo・nit）が届いたら、**すべてその PR で直す**（follow-up に回さない）。直した箇所だけを確かめ、本文の「相互レビューの記録」「レビュー指摘の対応」に書いて push し、**CI の test・lint・typecheck が緑になるのを見てから**統括に返す（テストの期待値の直し忘れで、再確認の後に赤になることが続いた）。CI の失敗も直す
