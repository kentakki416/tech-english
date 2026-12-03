# 道具ごとの商用利用

キャラクター（ルミ）・学習パスのボックス・アプリの演出・宣伝の素材を作る道具が、商用で使えるかを、作り始める前に調べた（[decisions.md](../decisions.md) の D40）。tech-english は有料のサブスクとアプリの中の広告で収益を出し、Instagram とオーナーの X で宣伝するので、**アプリの中の演出も宣伝の素材も商用での利用に当たる** として見る。

**この文書は法律の助言ではない。** 公式のライセンス・利用規約・料金のページを読んでまとめたもので、「専門家に確かめる」と書いた点は [legal-checklist.md](./legal-checklist.md#専門家に確かめる点) の #12〜#16 に足した。

調査日は 2026-12-04。「確かめた」は出典のページ（またはライセンスの原文）を開いて読んだもの、「二次情報」は公式のページを開けず、検索結果に出た公式の文や解説で読んだもの、「推測」は筆者の見立て。料金は調べた日の公式の表示で、ドル建ては税を含まない。

## 目次

- [結論](#結論)
- [推奨の組み合わせ](#推奨の組み合わせ)
- [LottieFiles](#lottiefiles)
- [Spline](#spline)
- [Blender と外部の 3D 素材](#blender-と外部の-3d-素材)
- [Three.js](#threejs)
- [Canva](#canva)
- [画像生成 AI](#画像生成-ai)
- [Remotion](#remotion)
- [書体](#書体)
- [専門家・提供元に確かめる点](#専門家提供元に確かめる点)
- [出典](#出典)

## 結論

「可」は使える、「条件つき」は条件を守れば使える、「不可」は使えない（または使わない方がよい）。

| 道具 | 判定 | プランと料金 | アプリの演出 | キャラクターの正本 | 宣伝の動画・画像 |
| --- | --- | --- | --- | --- | --- |
| LottieFiles の Creator（MCP を含む） | **無料では不可**。Team 以上で可 | 無料は商用不可。Team は $24.99/人・月（年払い）。比べる表では編集者「2+」で、2 人からなら年 $599.76 から（推測） | 不可（無料） | 不可 | 不可（無料） |
| LottieFiles の公開の無料素材（Lottie Simple License） | 可 | 無料。作者の表示は任意 | 可（LottieFiles の道具で直さない） | 不可（独占できない） | 可 |
| Lottie AI（lottie.ai で文章から動きを作る） | 条件つき | **無料プランでも商用可**（Lottie AI の規約） | 条件つき（紙吹雪など） | 不可（著作権で守られない場合がある） | 条件つき |
| Spline | 条件つき | 無料は web の書き出しに透かし。Hobby $12/席・月（年払い）で透かし無し。動画・コードの書き出しは Pro $25/席・月（年払い） | 条件つき（ランタイムが Spline の専有のソフト） | 可（自作のシーンだけ） | 可（動画の書き出しは Pro） |
| Blender | 可 | 無料。GPL は本体だけで、作品には及ばない | 可（glTF に書き出して Three.js で） | **可（3D の正本に向く）** | 可 |
| 外部の 3D 素材 | CC0 は可。CC BY は表示が要る。NC・Editorial は不可 | 無料 | 条件つき（CC0 の質感・環境光だけ） | 不可（正本に入れない） | 条件つき |
| Three.js | 可 | 無料（MIT。表示を残す） | **可** | 可（コードで作る形） | 可（書き出した画像・動画） |
| Canva | 条件つき | 無料 / プロ ¥1,180/月 | 不可（UI に Canva の素材を入れない） | **不可（商標の一部に使えない）** | 可 |
| 画像生成 AI | 条件つき | サービスごと | 不可 | **不可（著作物にならないおそれ）** | 条件つき（背景・挿絵） |
| Remotion | 可 | 個人と 3 人までの会社は無料。超えたら Creators $25/席・月 | 対象外 | 対象外 | **可** |
| 書体（Literata・IBM Plex Sans JP・IBM Plex Mono・Rubik） | 可 | 無料（OFL 1.1） | 可 | 可（ロゴにも使える） | 可（焼き込んでよい） |

いちばん大事なこと：

- **キャラクターの正本は人が作る**（手書きの SVG、または Blender / Three.js で人が作る 3D）。画像生成 AI の出力と Canva の素材を正本に入れない。正本に人の創作が無いと、著作権で守れず、商標にもしにくい。
- **LottieFiles の Creator（MCP を含む）は、無料のままでは本番にも宣伝にも出さない**（D38 のまま）。無料のときに作ったものは、後で Team に上げても商用に使えないと読むのが安全。新しく分かったのは、lottie.ai（文章から動きを作る）の出力は無料でも商用で使えること。
- **3D は Blender か Three.js なら費用 0 で権利もきれい**。Spline は無料だと web の書き出しに透かしが入り、アプリに埋め込むと Spline の専有のランタイムとサーバーに頼るので、使うなら静止画・動画の書き出しまでにする。

## 推奨の組み合わせ

### 費用 0 で権利がきれいな作り方

| 用途 | 作り方 | 理由 |
| --- | --- | --- |
| キャラクターの正本（2D） | 手書きの SVG のパーツ（今のまま。D10） | 自作で、著作権がオーナーに残る |
| キャラクターの正本（3D を採るなら） | Blender で自作のモデルを作り、静止画・連番の画像・glTF に書き出す | GPL は Blender の本体だけで、作品はオーナーのもの |
| 学習パスのボックス・報酬のボックス | Three.js で形をコードで作るか、Blender の glTF を読む。本番は CDN ではなく npm で入れて同梱する | MIT で費用 0。CDN から読むと外部へ通信が出る |
| 紙吹雪・光の粒 | CSS / SVG / Web Animations（D38）。Lottie にするなら、自分で書いた JSON を MIT のプレイヤー（`@lottiefiles/dotlottie-web`）で再生する | LottieFiles のサービスを通さなければ、プランの制限は掛からない（推測） |
| 質感・環境光 | Poly Haven / ambientCG の CC0 のテクスチャ・HDRI | 商用可で、表示も要らない |
| 宣伝の動画 | Remotion（個人は無料）+ Playwright で撮った画面 + 上の素材 | [instagram-playbook.md](./instagram-playbook.md) の方針のまま |
| SNS の画像 | Canva の無料プランで、自作の素材・書体・単純な線と図形で組む | Canva の素材は宣伝に使えるが、ロゴ・キャラクターには入れない |
| 書体 | Literata・IBM Plex Sans JP・IBM Plex Mono・Rubik | OFL。画像・動画・ロゴに焼き込んでよい |

```mermaid
flowchart LR
    cc0["CC0 の質感<br/>Poly Haven / ambientCG"] --> blender["Blender<br/>自作のモデル"]
    blender --> glb["glTF"]
    blender --> png["静止画・連番の画像"]
    svg["手書きの SVG<br/>（今の正本）"] --> app["アプリ"]
    glb --> three["Three.js（MIT）<br/>ボックス・演出"]
    three --> app
    png --> app
    svg --> remotion["Remotion<br/>宣伝の動画"]
    png --> remotion
    remotion --> insta["Instagram"]
```

### 費用をかけるなら

| 順 | どこに | いつ | 目安 |
| --- | --- | --- | --- |
| 1 | **3D を作れる人への依頼**（道具ではなく人の費用） | 3D の質感を本番に採ると決めたとき | Blender でモデルと骨組みを作ってもらうのが一番効く。契約で、著作権の譲渡・著作者人格権を行使しないこと・第三者の素材や AI の出力を使ったかの申告を決める（#15） |
| 2 | **商標の調査と出願**（弁理士） | 名前と姿を決めたら、公開の前 | ルミの名前と姿・ロゴ。O1 で公開前に調べると決めている（#14） |
| 3 | Spline Hobby | Spline で試作して、高い解像度の静止画を書き出したいとき | 年払いで $12/席・月（年 $144）。動画・コードの書き出しは Pro（年払いで $25/席・月）。Blender で足りるなら要らない |
| 4 | LottieFiles Team | **勧めない**。Creator が無いと作れない動きが出たときに、問い合わせの答えを見て決める（D39 (2)） | 2 人からなら年 $599.76 から（推測） |
| 5 | Canva プロ・画像生成 AI の有料プラン | 権利の面で足すものは無い | Canva のプロの素材も、ロゴ・キャラクターには使えないまま |

## LottieFiles

### 確かめたこと

| 点 | 中身 | 出典 |
| --- | --- | --- |
| 商用の可否 | 「The Individual Plan and Free Plan are strictly for non-commercial use only.」商用は Team・Team+・Enterprise。商用には、広告・マーケティング、製品の販売、収益化したコンテンツ、企業の発信、放送・配信、受託の案件が含まれる。違反するとサブスクの停止と法的措置がありうる | 利用規約（2026-11-10 改定） |
| 対象 | 「This applies to work you create, edit, or customize using LottieFiles services.」表は Starter・Individual が不可、Team・Enterprise が可 | 商用利用の案内（2026-11-10） |
| Team の条件 | LottieFiles で作る・直す・組み込むアニメーションは、有効な Team のサブスクの下で行う。1 つの会社のドメインで 10 人まで。超えたら Team+ か Enterprise | 利用規約の Team Account Terms |
| 公開の無料素材 | 「Free public animations are covered by the Lottie Simple License and can be used commercially.」Lottie Simple License は、複製・改変・配布・公開を商用を含めて許す。作者の表示は任意（表示するなら利用者に見える形で、と勧める）。改変したものも同じ条件で配る。LottieFiles から素材を集めて似たサービスを作ることは含まない | 商用利用の案内、Lottie Simple License（FL 9.13.21） |
| Lottie AI | **lottie.ai（文章から動きを作るサービス）の出力は、無料を含むどのプランでも商用で使える**（5.1）。この部分は利用規約の商用の制限を置き換える（5.2）。Creator で編集を続けても出力のまま扱うが、Creator で足したもの（マーケットの素材など）は利用規約とプランに従う（5.4）。Motion Copilot・Raster to Vector・Prompt to Vector などのほかの AI はプランに従う。出力は国によって著作権で守られず、他の人に似た結果が出ることがある（4.2）。権利の無い既存のキャラクター・マスコットを求めない（12.3）。書き出したファイルには Lottie AI で作ったことのメタデータが入る（11） | Lottie AI の規約（2026-11-10） |
| 料金 | Individual $19.99/人・月、Team $24.99/人・月（どちらも年払い）。比べる表の「Editors」は Team が「2+」。Team+・Enterprise は見積もり。AI のクレジットは Individual 300、Team 600/月 | 料金のページ |

### 分からなかった 3 点

| 点 | 調べた結果 | 見立て |
| --- | --- | --- |
| Starter は無料プランのことか | 商用利用の案内の表は「Starter・Individual・Team・Enterprise」、同じ日に改定した利用規約は「Free・Individual・Team・Team+・Enterprise」。料金のページに Starter という名前のプランは無く、よくある質問の見出し（「スタータープランでの共同作業は可能ですか？」、答えは空）にだけ残る | **書かれていない。** 表の同じ位置にあるので、無料プランの旧い名前と見るのが自然（推測）。問い合わせで確かめる |
| Team の最低席数 | 料金のページの比べる表で、Team の「Editors」が「2+」（確かめた）。プランのカードと日本語のページには席数の記載が無い。利用規約は上限（10 人）だけ | 2 人からと読める（推測）。そうなら最低で $24.99 × 2 人 × 12 か月 = 年 $599.76。問い合わせで確かめる |
| 無料のときに作ったものを、後で有料にすれば商用で使えるか | 書かれていない。利用規約は「Any use of animations created under the Individual Plan or Free Plan for commercial purposes」を違反としており、**作ったときのプラン** で区切る書き方（確かめた） | 後から上げても、無料のときに作った・直したものは商用に使えないと読むのが安全（推測）。使うなら Team にしてから作り直す。開き直して保存し直すだけで足りるかを問い合わせる |

### tech-english での可否

| 使い方 | 無料プランのまま | Team にしたら |
| --- | --- | --- |
| Creator（MCP を含む）で作った紙吹雪・ルミの動きをアプリに出す | 不可 | 可（Team の期間に作ったもの） |
| 同じものを Instagram の動画に出す | 不可（誘導が目的の宣伝なので商用） | 可 |
| チームの中で動きの案を見比べる試作 | 可（非商用） | 可 |
| 公開の無料素材をそのまま使う | 可（素材のページを特定できれば） | 可 |
| 公開の無料素材を Creator などで直して使う | 不可と読むのが安全（「edit, or customize using LottieFiles services」に当たる。推測） | 可 |
| lottie.ai で作った動きをそのまま使う | 可。ただし著作権で守られない場合があるので、キャラクターには使わない | 可 |
| 自分で書いた Lottie の JSON を MIT のプレイヤーで再生する | 可（LottieFiles のサービスを使っていない。推測） | 可 |
| `kenttaki-bot.lottie`（Creator 1.87.1 で作られた） | 作ったときのプランが分からない。無料なら不可（O6・D38 のとおり本番では使わない） | 同左 |

### 注意

- Creator MCP（AI のエージェントが Creator を操作する）が「Lottie AI」に当たるかは書かれていない。Lottie AI の規約の定義は「lottie.ai などで文章から動きを作るサービス」なので、Creator MCP は当たらず、プランの制限が掛かると見る（推測）。Creator の中の AI の画像・音の生成も同じ。問い合わせる。
- Lottie Simple License の素材は、配るときに同じ条件で配る決まりがある。アプリはファイルを利用者のブラウザに配るので、そのファイルには Lottie Simple License が付いたままになる。アプリの利用規約で、そのファイルの利用を狭める書き方をしない（推測）。
- `celebration.lottie` は元の素材のページが分からない。作者の欄が「LottieFiles」なので公式の無料素材の可能性が高いが、出典を特定できないまま本番に出さない（O6）。調べ方を問い合わせる。
- 問い合わせの下書きは [lottiefiles-inquiry-draft.md](./lottiefiles-inquiry-draft.md)。

## Spline

### 確かめたこと

| 点 | 中身 | 出典 |
| --- | --- | --- |
| 作ったものの権利 | 「you retain all ownership rights in your User Content」（5.2）。Spline には、サービスの運営と改善のための利用を許す（5.3）。個人を特定しない形にしたデータは Spline のものになり、商用にも使われる（6.2） | 利用規約（2026-09-29 改定、10-29 から有効） |
| プランと商用 | プランで商用と非商用を分ける条項は見当たらなかった | 同上 |
| 透かし | 無料は「Web exports with watermark」。Hobby は「No watermark on web exports」。Pro は 2D の web の埋め込みも透かし無し | 料金のページ |
| 書き出し | 無料：画像、web の書き出し（透かし）。Hobby：高い解像度の画像。Pro：動画、コードの書き出しのダウンロード、テクスチャ付きの GLTF・USDZ・STL、Apple・Android 向け。Enterprise：自前のサーバー向けの書き出し | 同上 |
| 料金 | 無料 $0、Hobby $15/席・月（年払いなら $12）、Pro $30（年払いなら $25）、Max $70（年払いなら $60）、Enterprise は見積もり。無料はファイルの数に制限があり、MCP は 1 日 20 回 | 同上 |
| ライブラリの素材 | コミュニティの素材は「Standard Commercial License」で、個人・商用で改変して使える | 利用規約 2 |
| ランタイム | npm の `@splinetool/runtime`（2.0.229）にライセンスの欄も LICENSE のファイルも無く、説明に「© 2026 Spline, Inc.」とある。利用規約 15 は「No rights or title to any of the Software used in connection with any Service is provided」。OSS ではなく Spline の専有のソフト | パッケージを開いて確かめた |
| AI | AI で作った形の権利を書いた条項は無い（User Content に含まれると読む余地はある） | 利用規約 |

### tech-english での可否

| 使い方 | 可否 | 理由 |
| --- | --- | --- |
| アプリの演出（ブラウザで 3D を動かす） | 条件つき | 無料だと透かしが入り、Hobby 以上で消える。ランタイムが専有のソフトで、シーンを Spline のサーバーから読む形だと、Spline の方針の変更や停止に左右され、外部送信（[legal-checklist.md](./legal-checklist.md#広告の-cookie-と外部送信)）にも当たりうる（推測）。Pro のコードの書き出しで自分のサーバーに置けるが、ランタイムを組み込んで配る条件は書かれていない（#16） |
| キャラクターの正本 | 条件つき | 自作のシーンの権利はオーナーに残る。コミュニティの素材と Spline の AI で作った形を正本に入れない（独占できない・権利が書かれていない） |
| 宣伝の動画・画像 | 可 | 無料でも画像は書き出せる（高い解像度は Hobby）。動画の書き出しは Pro |

## Blender と外部の 3D 素材

### Blender

| 点 | 中身 | 確かさ |
| --- | --- | --- |
| ライセンス | 本体は GPL（v3 以降と blender.org が案内） | 二次情報（blender.org が自動の取得を拒むため、検索結果に出た公式の文で読んだ） |
| 作品の権利 | 「The GPL only applies to the Blender application and **not** the artwork you create with it」 | 確かめた（公式マニュアルの原稿） |
| 出力 | 公式 FAQ：.blend の形の出力は、プログラムの出力で、利用者だけの著作権。画像・動画・.blend などは自由に使える。商用で使える | 二次情報（同上） |
| 料金 | 無料 | 確かめた |

注意：

- Blender に付いてくるスプラッシュ画面・アイコンは GPL で、デモのファイルは作者ごとのライセンス。流用しない（二次情報・推測）。
- .blend に Python のスクリプトを入れて配ると、スクリプトには GPL が掛かりうる（推測）。tech-english は .blend を配らないので関係しない。
- アドオンで作った形は、アドオンのライセンスと付属の素材の条件を見る（推測）。

### 外部の 3D 素材

| サイト | ライセンス | 商用 | 表示 | tech-english での扱い |
| --- | --- | --- | --- | --- |
| Poly Haven | CC0（HDRI・テクスチャ・モデル） | 可 | 不要 | 使える。サイトのロゴ・見本の画像は CC0 の外（確かめた） |
| ambientCG | CC0 1.0（素材と見本の画像） | 可 | 不要 | 使える（確かめた） |
| Sketchfab | モデルごとに違う。既定は CC BY。ほかに CC の各種・Standard・Editorial | CC BY・Standard は可、NC は不可、Editorial は商用・宣伝に使えない | CC0 を除き、作者と出典の表示が要る | 正本に入れない。使うなら CC0 か CC BY だけで、出典を一覧に書く（Standard・Editorial は確かめた、CC の扱いは二次情報） |

決まり（推奨）：

- **ルミとボックスそのもの（正本）には外部の素材を入れない。** 質感・環境光に CC0 を使うだけにする。
- CC BY を使うなら、アプリの出典の一覧と、動画の説明文に、作者・ライセンス・リンクを書く。CC BY-SA・NC・ND・Editorial は使わない（英文の許可リストと同じ考え方）。
- CC0 でも、ロゴや製品の形が写っている素材は使わない。CC0 は商標の権利を与えない（推測）。

## Three.js

| 点 | 中身 | 確かさ |
| --- | --- | --- |
| ライセンス | MIT（Copyright © 2010-2026 three.js authors）。商用・改変・配布ができる。条件は、著作権表示と許諾表示を「all copies or substantial portions of the Software」に含めること | 確かめた（LICENSE の原文） |
| 作った形・書き出した画像や動画 | MIT はソフトの利用の許諾で、出力に条件を付けていない。コードで作った形と書き出したものは作った人のもの | 推測 |
| 料金 | 無料 | 確かめた |

注意：

- 本番の JS に MIT の表示が残るようにするか、OSS のライセンスの一覧のページを作る。three.js に限らず、公開の前に OSS 全体で決める（推測）。
- D40 の検証は CDN から読むが、本番は npm で入れて同梱する。CDN から読むと、利用者の端末から CDN の事業者へ通信が出る（外部送信）（推測）。
- リポジトリの `examples` のモデル（`Soldier.glb`・`Michelle.glb`・`ferrari.glb`・`readyplayer.me.glb` など）・テクスチャ・書体は、MIT とは別の作者の素材で、ライセンスはそれぞれ。試作でも流用しない（ファイル名からの推測）。

## Canva

### 確かめたこと

| 点 | 中身 | 出典 |
| --- | --- | --- |
| 使ってよい用途 | 無料・プロの素材とも、広告・宣伝、動画・CM、SNS の投稿とプロフィール画像に使える（5.1、5.3） | コンテンツ使用許諾契約 |
| プロの素材の許諾 | 1 つのデザインごと（4）。無料の素材は複数のデザインで使える（6）。プロの素材をそのまま web に出すときは、1 ファイル 480,000 画素（600 × 800 など）まで（5A） | 同上 |
| 禁止 | 商標・意匠の印・商号・サービスマークの一部に使う（書体を除く。9.2）。素材を単体で使う・売る。素材を自分が作ったかのように見せる。製品に入れて素材が再配布・再利用される形にする。AI の学習に使う（9） | 同上 |
| ロゴ | 商標にできるのは、書体と、無料のライブラリの単純な線・図形と、自分の作品だけ。「Elements in a logo need to be exclusive to you.」写真・グラフィックの素材と、テンプレートのロゴは商標にできない | ヘルプ（ロゴと商標） |
| AI の出力 | 出力は利用者のもの。ただし Canva の素材を改変・組み込んだ出力は、その素材の許諾の範囲（2b、2c）。合法な目的に使えるが、他の人に似た出力が出ることがある（2d） | AI の規約（2026-11-30） |
| 料金（日本） | 無料 ¥0、Canva プロ ¥1,180/月（最初の 3 か月は ¥590。年額は表示されていなかった）、Canva ビジネス ¥1,880/人・月。Canva チームは新規の受付を止めている | 料金のページ |

マスコット・キャラクターという言葉は規約に無いが、ルミは商標にする可能性があり、9.2 とロゴのヘルプの「独占できる要素だけ」に当たる。

### tech-english での可否

| 使い方 | 可否 | 理由 |
| --- | --- | --- |
| キャラクターの正本・ロゴ | **不可** | 素材を使うと独占できず、商標にもできない。AI で作っても似た出力が他の人にも出る |
| アプリの演出・UI | 不可（Canva の素材を入れない） | 製品に入れて素材が再配布される形（9）と、画素の上限（5A）に当たりうる（推測）。自作の素材だけで組んだものを書き出すのは問題ない |
| 宣伝の画像・動画 | 可 | 規約で認められた用途。テンプレートを複製して何本も作るなら、プロの素材より無料の素材か自作の素材を使う方が、1 デザインごとの許諾の数え方に悩まない（推測） |

## 画像生成 AI

### サービスごとの規約

| サービス | 出力の権利 | 商用 | 注意 | 確かさ |
| --- | --- | --- | --- | --- |
| OpenAI（ChatGPT・API の画像生成） | 利用者のもの。OpenAI は持っている権利を利用者に譲る | 規約にプランでの制限は無い | 出力は一意ではなく、他の人に似た出力が出る | 確かめた（利用規約、2026-01-01 有効） |
| Google（Gemini アプリ・Imagen など） | 「Google won't claim ownership over that content.」 | 規約に明記は無い | 同じ・似た出力を他の人に出すことがある（Gemini API の規約の 2025 年の版）。Gemini アプリの画像の目に見える透かしは 2026-08 から切れるようになった（国・地域の例外あり）が、SynthID の見えない透かしと C2PA の情報は残る | 規約は確かめた（2026-07-30 有効）。ほかは二次情報 |
| Adobe Firefly | ガイドラインに明記は無い | 「Outputs from Adobe Firefly AI models are safe for commercial use.」提携先（他社）のモデルの出力は利用者が判断する | 知的財産の補償は条件を満たす企業の顧客だけ。Content Credentials が自動で付く。権利を侵す出力を狙ったプロンプトを禁止。無料のプランは 1 日の回数の制限つき（二次情報） | 確かめた（プランの FAQ、ガイドライン 2026-05-15） |
| Midjourney | 利用者のもの。ただし年の総売上が 100 万ドルを超える会社（とその従業員）は Pro か Mega が要る | 有料のプランで可 | 既定で公開され、他の人が使い・リミックスできる。非公開（Stealth）は Pro・Mega だけ | 二次情報（公式のページが自動の取得を拒み、検索結果に出た規約の文で読んだ） |

### 日本の著作権法での扱い（一般論）

文化庁の「AI と著作権に関する考え方について」（2024-03-15、文化審議会著作権分科会法制度小委員会）を読んで確かめた。法的な拘束力は無く、個別の判断は専門家に確かめる（#13）。

- 生成物が著作物になるかは、個々の生成物ごとに判断する。AI への指示が表現に至らないアイデアにとどまるなら、著作物にならない（p.39）。
- 判断の要素（p.40）：
  1. 指示・入力の分量と内容：創作的表現を具体的に示す詳細な指示は、創作的寄与と評価されやすい。長くてもアイデアを示すだけなら影響しない
  2. 生成の試行の回数：回数が多いだけでは影響しない。生成物を見て指示を直しながら繰り返すと、著作物と認められることもある
  3. 複数の生成物からの選択：選ぶだけでは影響しない
- 人が創作的表現といえる加筆・修正をした部分は、通常は著作物になる。それ以外の部分には影響しない（p.40）。
- 著作物でなくても、複製や利用が営業上の利益を侵すなら、不法行為として損害賠償が認められうる（p.40）。
- 生成物の利用が既存の著作物の侵害になるかは、人が作るときと同じく類似性と依拠性で判断する。既存の作品の画像を入力したり、作品名などの固有名詞を入れたりすると依拠性が認められる。利用者が知らなくても、AI の学習データにその作品が含まれていれば、通常は依拠性が推認される（p.33〜34）。
- サービスの規約の「出力は利用者のもの」は、サービスの会社が権利を主張しないという意味で、日本法で著作権が生じることまでは約束しない（推測）。Lottie AI の規約は「著作権で守られない場合がある」、OpenAI と Canva は「似た出力が他の人にも出る」と書いている。
- 3D モデルを作る生成 AI（Spline の AI を含む）も同じ考え方になる（推測）。

### tech-english での使い方

| 使い方 | 可否 | 理由・条件 |
| --- | --- | --- |
| キャラクターの正本 | **不可** | 著作権が生じないおそれがあり、真似されても守りにくい。似た出力が他の人にも出る。ルミは人が描いた SVG（または人が作った 3D）を正本にする |
| 案出し（色・ポーズの参考） | 条件つき | 見比べる参考にとどめ、出力を写したり下絵にしたりしない（推測。写すと、出力が既存の作品に似ていたときの問題を自分の作品に持ち込む） |
| 宣伝の背景・挿絵 | 条件つき | 既存のキャラクター名・作品名・作家名をプロンプトに入れない。他人の画像を入力しない。使うなら商用の利用を案内している Firefly のモデルにし、プロンプトと日時を残す |
| アプリの演出 | 不可 | 正本と同じ理由。見た目の一貫性も保ちにくい |

## Remotion

| 点 | 中身 | 確かさ |
| --- | --- | --- |
| 無料のライセンス | 個人、従業員 3 人までの営利の組織、非営利の組織、評価中の人が対象。商用を含め、動画と画像を作るために使える。Remotion を改変して売ることは不可 | 確かめた（LICENSE.md） |
| 会社のライセンス（4 人以上） | Creators：$25/席・月（人が手で作る）。Automators：1 レンダーあたり $0.01、最低 $100/月（自動で大量に作る、Player をアプリに入れる） | 確かめた（料金のページ） |
| 人数の数え方 | 法人でも、合計の人数が 3 人以下なら無料。外部の制作会社やフリーランスに同じ案件で Remotion を操作させると、人数が合算される | 確かめた（FAQ） |
| 次の版 | LICENSE.md の冒頭に「Remotion 5.0 でライセンスが少し変わる」とある | 確かめた。5.0 に上げるときに読み直す |

tech-english では、オーナーが個人で作るなら無料（推測。個人事業主も「an individual」に当たると読む）。外注で人が増えたら数え直す。書き出した動画の権利はオーナーにあり、動画に入れる素材（書体・画面・キャラクター・英文）の権利は素材ごとに見る（英文は [legal-checklist.md](./legal-checklist.md#instagram-の動画で英文を見せるとき)）。

## 書体

| 書体 | ライセンス | 著作権者 |
| --- | --- | --- |
| Literata | SIL Open Font License 1.1 | The Literata Project Authors |
| IBM Plex Sans JP / IBM Plex Mono | SIL Open Font License 1.1（予約フォント名「Plex」） | IBM Corp. |
| Rubik | SIL Open Font License 1.1 | The Rubik Project Authors |

Google Fonts の配布のメタデータと OFL.txt で確かめた。OFL の FAQ（確かめた）：

- どんなデザインにも使え、ロゴも含む（1.1）。書体で作った画像や物の権利は作った人のもの（1.1.1）。
- 書体を文書に埋め込んでも文書のライセンスは変わらず、書体で作った画像は OFL の対象にならない（1.13）。
- 書体だけを売ることはできない（3.3）。OFL は商標の権利を与えない（3.7）。

tech-english では、**動画・画像に焼き込んでよく、表示も要らない。ロゴに使ってよい**（ロゴの商標は別に調べる。#14）。

注意：書体のファイルを自分でサブセット化・形式変換して配ると「改変」に当たり、予約フォント名を名乗れない（FAQ 2.2、2.6）。今の `next/font/google` は Google Fonts が配るファイルを使うので、自分で改変していない（推測）。日本語の書体を軽くするために自分でサブセットを作るときは、IBM Plex の名前を変えるか、Google Fonts の配る形のまま使う。

## 専門家・提供元に確かめる点

[legal-checklist.md](./legal-checklist.md#専門家に確かめる点) の #12〜#16 に足した。

| # | 確かめる点 | 相手 |
| --- | --- | --- |
| 12 | LottieFiles：Starter は無料プランか、Team の最低席数、無料のときに作ったものを Team に上げた後に商用で使えるか、Creator MCP の出力の扱い、公開の無料素材を Creator で直したものの扱い | LottieFiles のサポート（[下書き](./lottiefiles-inquiry-draft.md)） |
| 13 | 画像生成 AI の出力をキャラクター・ロゴの元にしたときに著作権で守られるか、既存のキャラクターに似ていないかの確かめ方 | 弁護士（著作権） |
| 14 | ルミの名前と姿、ロゴの商標の調査と出願 | 弁理士 |
| 15 | 3D モデルや演出を外に頼むときの契約 | 弁護士（著作権） |
| 16 | Spline のランタイムでシーンをアプリに組み込んで配るときの条件と、Spline のサーバーから読む形が外部送信に当たるか | Spline のサポート、弁護士（#5 と一緒に） |

## 出典

| 内容 | URL | 種類 |
| --- | --- | --- |
| LottieFiles の商用利用の案内 | https://help.lottiefiles.com/commercial-use-guide | 公式（確かめた） |
| LottieFiles の利用規約（商用の制限・Team Account Terms） | https://lottiefiles.com/page/terms-and-conditions | 公式（確かめた） |
| Lottie AI の規約 | https://lottiefiles.com/page/lottie-ai-terms | 公式（確かめた） |
| Lottie Simple License | https://lottiefiles.com/page/license | 公式（確かめた） |
| LottieFiles の料金 | https://lottiefiles.com/pricing 、https://lottiefiles.com/jp/pricing | 公式（確かめた） |
| LottieFiles の公正利用の方針 | https://lottiefiles.com/page/fair-usage-policy | 公式（確かめた） |
| Spline の料金 | https://spline.design/pricing | 公式（確かめた） |
| Spline の利用規約 | https://spline.design/terms | 公式（確かめた） |
| Spline のランタイム | https://www.npmjs.com/package/@splinetool/runtime | 公式（パッケージを開いて確かめた） |
| Blender のマニュアル（GPL と作品） | https://projects.blender.org/blender/blender-manual/src/branch/main/manual/getting_started/about/license.rst | 公式（原稿を確かめた） |
| Blender のライセンスと FAQ | https://www.blender.org/about/license/ 、https://www.blender.org/support/faq/ | 公式（自動の取得を拒まれ、検索結果で読んだ） |
| Poly Haven のライセンス | https://polyhaven.com/license | 公式（確かめた） |
| ambientCG のライセンス | https://docs.ambientcg.com/license/ | 公式（確かめた） |
| Sketchfab のライセンス | https://sketchfab.com/licenses 、https://sketchfab.com/developers/download-api/guidelines | 公式（Standard・Editorial は確かめた、CC は検索結果で読んだ） |
| three.js の LICENSE | https://github.com/mrdoob/three.js/blob/dev/LICENSE | 公式（確かめた） |
| Canva のコンテンツ使用許諾契約 | https://www.canva.com/policies/content-license-agreement/ | 公式（確かめた） |
| Canva のロゴと商標 | https://www.canva.com/help/trademarks-logo/ | 公式（確かめた） |
| Canva の AI の規約 | https://www.canva.com/policies/ai-product-terms/ | 公式（確かめた） |
| Canva の料金 | https://www.canva.com/ja_jp/pricing/ | 公式（確かめた） |
| OpenAI の利用規約 | https://openai.com/policies/row-terms-of-use/ | 公式（確かめた） |
| Google の利用規約 | https://policies.google.com/terms | 公式（確かめた） |
| Gemini API の追加の規約（2025 年の版） | https://ai.google.dev/gemini-api/terms-archive/terms_10_07_25 | 公式（検索結果で読んだ） |
| Gemini の透かしの設定 | https://support.google.com/gemini/answer/17405358 | 公式（検索結果で読んだ） |
| Adobe Firefly のプランの FAQ | https://www.adobe.com/cc-shared/fragments/products/firefly/plans/faq.plain.html | 公式（確かめた） |
| Adobe の生成 AI のガイドライン | https://www.adobe.com/legal/licenses-terms/adobe-gen-ai-user-guidelines.html | 公式（確かめた） |
| Midjourney の商用利用・規約・Stealth | https://docs.midjourney.com/hc/en-us/articles/27870375276557-Using-Images-Commercially 、https://docs.midjourney.com/docs/terms-of-service 、https://docs.midjourney.com/docs/stealth | 公式（自動の取得を拒まれ、検索結果で読んだ） |
| 文化庁「AI と著作権に関する考え方について」 | https://www.bunka.go.jp/seisaku/bunkashingikai/chosakuken/pdf/94037901_01.pdf （一覧：https://www.bunka.go.jp/seisaku/chosakuken/aiandcopyright.html ） | 公式（確かめた） |
| Remotion のライセンス・料金・FAQ | https://github.com/remotion-dev/remotion/blob/main/LICENSE.md 、https://www.remotion.dev/docs/license/pricing 、https://www.remotion.dev/docs/license/faq | 公式（確かめた） |
| 書体のライセンス | https://github.com/google/fonts/tree/main/ofl/literata 、https://github.com/google/fonts/tree/main/ofl/ibmplexsansjp 、https://github.com/google/fonts/tree/main/ofl/ibmplexmono 、https://github.com/google/fonts/tree/main/ofl/rubik | 公式（確かめた） |
| OFL の FAQ | https://openfontlicense.org/ofl-faq/ | 公式（確かめた） |
