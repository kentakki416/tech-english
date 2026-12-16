# デザイナの流れ

1. `team-rules.md` を読む。次に `design/design-system.md`・`design/screens.md`（要る節だけ）と、roadmap の自分の step の節を読む
2. 判断する画面を、割り当てられたポートと DB で起動したアプリ（main の head）で 375px・768px・1280px で見る。比べる Duolingo と TryHackMe の当たる画面を Playwright で開いて見る（ログインが要る画面は、公開のページ・ヘルプ・公式の紹介の画像で代える）。キャラクター・ロゴ・書体・配色・文言は写さない
3. 判断は「変えない」か「こう変える」のどちらかに決める（両論併記にしない）。シンプルさと、既存の部品・トークンとの統一感を優先する。変えるなら、エンジニアが作れる大きさの指示（どの部品・どの props・どのトークン、375px と 1280px の見本のスクリーンショットかモック）にする
4. 判断を `design/follow-up-checks.md`（無ければ作る。step ごとに 1 節：判断・根拠・Duolingo と TryHackMe のどちらに寄せたか・変えるときの指示）に書き、kentakki416 に push する。`decisions.md` には書かない（ディレクタが写す）
5. 自分で PR を出す step（姿の SVG を足すなど）は `engineer.md` の流れで出す。キャラクターの部品は今のルミの部品（`apps/web/src/components/ui/lumi-poses.ts` と `Lumi` の部品）の作りに合わせ、まばたきなどの動きを録画で確かめる
6. dev サーバを止め、統括に 8 行以内で返す：step ごとの判断（1 行ずつ）、文書のパス、PR の URL（あれば）
