# step4: 節の解説の画面（M3-4）

> **決めたこと（D78 (2)、M3-4 の PR で実装）**：`loading.tsx` はページ全体に置かない。無い節の 404 は目次（`GET /api/grammar`、データキャッシュ）だけで決め、`Suspense` の外で `notFound()` にするので、HTTP の status は 404 になる（dev と本番のビルドで `curl` で確かめた）。見出し・目次・確認問題の数・前後の節も目次の項目（`summary`・`kind`・`minutes`・`exercise_count`）から描き、本文のブロック（`GET /api/grammar/sections/:sectionKey`）だけを `Suspense` の中で取り、そこにだけ骨組み（`GrammarSectionBodySkeleton`）を出す。`generateStaticParams` と `dynamicParams = false` は採らなかった：web は `@repo/api-schema` のほかの package（教材のカタログ）を読めない（frontend-boundary の lint）ので、目次を `next build` の中で api から取ることになり、api に届かない build（CI・Docker）が落ちる（README の SEO の行の `sitemap.ts` を `force-dynamic` にする理由と同じ）。目次と本文の取得の間に節が消えたとき（api の 404）だけは `Suspense` の中の `notFound()` になり「200 + `noindex`」になるが、教材の更新は 1 時間に 1 回しか反映されないので許す。step3・step6 も同じ形（目次で 404 を決めてから `Suspense`）にできる

`/grammar/{章のキー}/{節の名前}` に、文法の節を「左の目次 + 紙の頁の本文 + 末尾の確認問題の枠 + 前後の節」で描く。本文は api（M3-9）が返すブロックの JSON を web の部品で描き（`dangerouslySetInnerHTML` を使わない）、例文は出どころの札・場面・学ぶ部分の蛍光ペン・和訳のカードに、構文図は役割の札を並べた HTML にする。仕様は README の [解説書の構造](../README.md#解説書の構造)・[必要な画面の「節のページ」](../README.md#節のページ)、設計は [中身の API とキャッシュ](../README.md#中身の-api-とキャッシュレート制限と-seo)・[web の作り](../README.md#web-の作り)。見た目の値は [screens.md の「文法の解説書」](../../../relaunch/design/screens.md#文法の解説書) と [design-system.md](../../../relaunch/design/design-system.md) が正本。

この step は **読むだけ**。確認問題は問題の数を出す枠（`GrammarExerciseSlot`）だけを置き、答える部品・完了・目次の完了の印は step5（M3-5）が足す（README の [未決 2](../README.md#未決事項)）。`/grammar` はまだログインが要る（公開は step8〈M3-8〉）。ナビの「文法」・章の一覧・章のトップは step3（M3-3）なので、この step の時点ではナビから辿れず、パンくずの `/grammar`・`/grammar/{章}` と章末テストへのリンク（step6〈M3-6〉）は開くと 404 になる（ナビに出ていない開発中の画面なので許す）。

中身は token を付けない取得で Next のデータキャッシュに 1 時間置く（`revalidate: 3600`）。ログインしていない人が増えても api の IP の枠（1 分 300 回）を使わない作りを、公開の前のこの step で入れておく（リスク P1）。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
- [使う API](#使う-api)
- [依存](#依存)
- [画面の構成](#画面の構成)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [D3 のシナリオ](#d3-のシナリオ)
  - [スクリーンショットと比較表](#スクリーンショットと比較表)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 画面（Next.js Route）

| Route | コンポーネント | 概要 |
| --- | --- | --- |
| `/grammar/[chapterKey]/[sectionName]` | Server（`app/(with-nav)/grammar/[chapterKey]/[sectionName]/page.tsx`）+ Client（`GrammarTocDrawer`・`GrammarTranslationScope`・`GrammarTranslationToggle`・`AppShellFrame`） | 節の解説 |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/libs/public-api-client.ts`（新規） | `server-only`。token を付けない GET（`revalidate`・`tags` を受ける） |
| `apps/web/src/features/grammar/grammar-content.api.ts`（新規） | `grammarContentApi.getCatalog`・`getSection`（`getTest` は step6） |
| `apps/web/src/features/grammar/grammar-toc.ts`（新規） | URL の組み立て・章と節の位置・節の番号・前後の節・所要時間の文言の純関数 |
| `apps/web/src/features/grammar/grammar-labels.ts`（新規） | 出どころ・節の種類・構文図の役割の名前と札の文字・色の系統 |
| `apps/web/src/features/grammar/grammar-example.ts`（新規） | 例文の `code` を行に分け、英文の行に印の区切りを当てる |
| `apps/web/src/features/grammar/grammar-translation.ts`（新規） | 和訳の状態の cookie の名前（`GRAMMAR_TRANSLATION_COOKIE`）と値の判定（`isTranslationHiddenCookie`）。Server と Client の両方が読む |
| `apps/web/src/components/features/grammar/GrammarToc.tsx`（新規） | 左の目次（Server） |
| `apps/web/src/components/features/grammar/GrammarTocDrawer.tsx`（新規） | 1024px 未満の目次の引き出し（Client。`<dialog>`） |
| `apps/web/src/components/features/grammar/GrammarSectionHeader.tsx`（新規） | パンくず・番号・読む / 解く・所要時間・名前・要約・和訳の切り替え |
| `apps/web/src/components/features/grammar/GrammarBlocks.tsx`（新規） | ブロックの描画（見出し・段落・箇条書き・表・コード・例文・図・メモ） |
| `apps/web/src/components/features/grammar/GrammarRuns.tsx`（新規） | 段落の中の太字・コード |
| `apps/web/src/components/features/grammar/GrammarExampleCard.tsx`（新規） | 例文のカード |
| `apps/web/src/components/features/grammar/GrammarTranslationScope.tsx`（新規） | 和訳の表示 / 非表示の状態（Client。cookie に覚える） |
| `apps/web/src/components/features/grammar/GrammarTranslationToggle.tsx`（新規） | 「和訳を隠す」のボタン（Client） |
| `apps/web/src/components/features/grammar/SentenceDiagram.tsx`（新規） | 構文図（役割の札を並べる HTML） |
| `apps/web/src/components/features/grammar/GrammarNote.tsx`（新規） | ポイント（`tip`）・気をつけること（`pitfall`）の囲み |
| `apps/web/src/components/features/grammar/GrammarSectionNav.tsx`（新規） | 前の節・次の節 |
| `apps/web/src/components/features/grammar/GrammarExerciseSlot.tsx`（新規） | 確認問題の枠（問題の数だけ） |
| `apps/web/src/components/features/grammar/GrammarKindIcon.tsx`（新規） | 読む節（本）・解く節（鉛筆）のアイコン |
| `apps/web/src/components/features/navigation/nav-items.ts` | `isCompactNavPath` を足す |
| `apps/web/src/components/features/navigation/AppShellFrame.tsx`（新規） | 今のパスでナビを畳むかを `data-nav-compact` に出す（Client） |
| `apps/web/src/components/features/navigation/AppShell.tsx`・`NavLinks.tsx`・`NavStatus.tsx`・`AvatarMenu.tsx`・`components/ui/Wordmark.tsx` | サイドバーを文字つきに広げるクラスを `lg:` から `nav-wide:`（`globals.css` の `@custom-variant`。1024px 以上で、`data-nav-compact="true"` の枠の中でないとき）にする。`Wordmark` の `isTextHiddenBelowLg` は `isTextHiddenInIconNav` にする。`AppShell` の上の `scroll-margin` に `--top-sticky-bar-h`（既定 0）を足す |
| `apps/web/src/app/globals.css` | 構文図の役割の色（`role-*`）のトークンと、`nav-wide` の variant |
| `apps/web/src/app/(with-nav)/grammar/[chapterKey]/[sectionName]/page.tsx`（新規） | 取得と配置、`generateMetadata`（タイトルだけ） |
| `apps/web/src/components/features/grammar/GrammarSectionBody.tsx`・`GrammarSectionBodySkeleton.tsx`（新規） | 本文のブロックの取得（`Suspense` の中）と、その骨組み。`loading.tsx` は置かない（冒頭の「決めたこと」） |
| `apps/web/src/components/features/grammar/GrammarTable.tsx`・`GrammarList.tsx`（新規）・`features/grammar/grammar-table.ts`（新規） | 表（見出しの行の左上が空なら左の列を `th scope="row"` にする。`hasRowHeaderColumn`）と箇条書き（本文と囲みで共有） |
| `apps/web/src/components/ui/Skeleton.tsx` | 紙の頁の上の骨組みの色（`isOnPaper`） |
| `apps/web/test/features/grammar/grammar-toc.test.ts`・`grammar-labels.test.ts`・`grammar-example.test.ts`・`grammar-translation.test.ts`（新規） | 純関数のテスト |
| `apps/web/test/features/grammar/catalog-fixture.ts`（新規） | テストの目次と節のデータ |
| `apps/web/test/components/features/grammar/SentenceDiagram.test.tsx`（新規） | 札の文字と読み上げ |
| `apps/web/test/components/features/navigation/nav-items.test.ts` | `isCompactNavPath` |
| `docs/screenshots/web-grammar-section/` | after（新規の画面のため before なし） |

## 使う API

| メソッド / パス | 呼ぶとき | 経路 | 認証 |
| --- | --- | --- | --- |
| `GET /api/grammar` | 節のページを描くとき（目次・前後の節・パンくず） | Server Component（`grammarContentApi.getCatalog`、キャッシュ 1 時間） | 不要（token を付けない） |
| `GET /api/grammar/sections/:sectionKey` | 同上 | Server Component（`grammarContentApi.getSection`、キャッシュ 1 時間） | 不要 |

レスポンスは step9（M3-9）の `getGrammarCatalogResponseSchema`（型 `GetGrammarCatalogResponse`）と `getGrammarSectionResponseSchema`（型 `GetGrammarSectionResponse`）。

`GET /api/grammar/sections/passive-voice.basics`（抜粋）：

```json
{
  "blocks": [
    { "anchor": "ドキュメントはされる側を主語にする", "level": 2, "text": "ドキュメントは「される側」を主語にする", "type": "heading" },
    {
      "runs": [
        { "bold": false, "code": false, "text": "API のリファレンスやエラーメッセージでは、関数・設定・リクエストのような " },
        { "bold": true, "code": false, "text": "動作を受ける側" },
        { "bold": false, "code": false, "text": " を主語にした文がよく出てくる。" }
      ],
      "type": "paragraph"
    },
    {
      "example": {
        "code": null,
        "context_ja": "コールバックの説明",
        "en_segments": [
          { "highlight": false, "text": "This callback " },
          { "highlight": true, "text": "is called" },
          { "highlight": false, "text": " after each render." }
        ],
        "id": "callback-called",
        "ja": "このコールバックは、毎回の描画の後に呼ばれる。",
        "source": "api_reference"
      },
      "type": "example"
    },
    {
      "figure": {
        "caption_ja": "受動態の骨組み。時制は be 動詞が持ち、する側は by で添える。",
        "id": "passive-structure",
        "kind": "sentence_diagram",
        "segments": [
          { "label_ja": "主語（される側）", "role": "subject", "text": "The request" },
          { "label_ja": "be 動詞（時制を持つ）", "role": "be", "text": "was" },
          { "label_ja": "過去分詞", "role": "past_participle", "text": "rejected" },
          { "label_ja": "する側（書かないことが多い）", "role": "agent", "text": "by the server" }
        ],
        "sentence": "The request was rejected by the server."
      },
      "type": "figure"
    },
    {
      "blocks": [{ "runs": [{ "bold": false, "code": true, "text": "The package is installed." }], "type": "paragraph" }],
      "tone": "pitfall",
      "type": "note"
    }
  ],
  "chapter_key": "passive-voice",
  "exercises": [
    {
      "choices": ["throws", "is thrown", "is throwing", "has thrown"],
      "context_ja": null,
      "hint_ja": null,
      "key": "error-thrown",
      "prompt_ja": "空所に入る最も適切なものを選んでください。",
      "sentence": "If the file cannot be found, an error ____.",
      "source": "docs",
      "type": "choice"
    }
  ],
  "key": "passive-voice.basics",
  "kind": "read",
  "minutes": 9,
  "name": "basics",
  "number": 1,
  "summary": "be 動詞 + 過去分詞で「〜される」「〜されている」を表す。",
  "title": "受動態の基本 ── 「誰がするか」を書かない文"
}
```

- 設問に正解（`answer`・`answers`・`accepted`）・解説（`explanation_ja`）・よくある間違い（`mistake_ja`）は無い（M3-9 のマッパーが除く）。この step は設問の数しか使わない
- 下書きの節は、api の `GRAMMAR_SHOW_DRAFTS`（ローカルの既定は真）が偽なら 404 で、目次にも出ない

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step9（M3-9） | `GET /api/grammar`・`/api/grammar/sections/:sectionKey`、`@repo/api-schema` の `grammar.ts`（スキーマ・型・パスの検証） | 前提 |
| step1（M3-1） | 見本の章（受動態、下書き） | 前提（ローカルは下書きが見える） |
| M1-3 | `components/ui/`（`ButtonLink`・`Panel`・`IconButton`） | 前提 |
| M1-2 | 紙のトークン（`paper`・`paper-deep`・`paper-edge`・`ink`・`ink-muted`・`ink-primary`・`marker`） | 前提（main にある） |
| M1-5 | `AppShell`・`NavLinks`・`nav-items.ts`・route group `(with-nav)` | 前提。1024px 以上でナビを畳む variant を足す |
| step2（M3-2） | ― | 依存しない（進み具合は step3・step5） |

## 画面の構成

README の [節のページ](../README.md#節のページ) を正とする。ここでは足りない細部だけを書く。

| 区画 | この step で描くもの | step5 以降で足すもの |
| --- | --- | --- |
| 目次 | 章の番号と名前、節の行（番号・種類のアイコンと「読む」「解く」・名前・「9 分」）、いまの節（`raised` の地・左に 3px の `select` の線・太字・`aria-current="page"`）、章末テストの行（「章末テスト 9 問」）、「ほかの章」（`<details>` でたたむ。開くと章の番号と名前のリンク） | 進み具合のバー・完了の ✓・途中（step5）、章末テストの最高点（step6） |
| 頁の見出し | パンくず（文字だけ。リンクは step3）、「6-1」の札・`GrammarKindIcon` と「読む節」・「約 9 分」、名前（h1）、要約、右上に「和訳を隠す」 | ― |
| 本文 | 全部のブロック | ヒントで光らせる（公開の後） |
| 確認問題 | `GrammarExerciseSlot`：暗い地のカードに「確認問題」と「3 問」。`id="exercises"` | 答える部品（step5）、ログインの案内（step8） |
| 前後の節 | 「← 6-1 受動態の基本」「6-3 by と決まった言い回し →」。章の最後の節の次は「章末テスト →」、章の最初の節は前が無い（左は空ける） | ― |

ブロックの見た目：

| ブロック | 見た目 |
| --- | --- |
| `heading` | h2 は Plex Sans JP 700 の 20px、上に 40px の間。h3 は 17px、上に 28px。`id` は `anchor` |
| `paragraph` | 16px、行の高さ 1.9、`ink`。太字は `font-bold`、コードは `font-code` の 0.9em・`paper-deep` の地・角丸 |
| `list` | 箇条書きは黒丸、番号付きは数字。項目の間 6px |
| `table` | 枠の中だけ横にスクロール（`overflow-x-auto`）。見出しの行は `paper-deep` の地、線は `paper-edge`。セルの中のコードは段落と同じ |
| `code` | 暗いコードの箱（`canvas` の地・`fg` の文字・`font-code` 13px）。横にスクロール。`lang` は右上に小さく（`fg-faint`） |
| `example` | 下の [例文のカード](#例文のカード) |
| `figure` | 下の [構文図](#構文図)。挿絵（`illustration`）は `<img>` に `width`・`height`・`alt`（M3 の教材には無い） |
| `note` | `tip`：「ポイント」の見出し、左に 4px の `primary-deep` の線、地は `marker` の半分。`pitfall`：警告のアイコンと「気をつけること」の見出し、左に 4px の `wrong-deep` の線、地は `wrong` の 8%。どちらも文字は `ink`。ルミの `point` は素材が届くまで出さない |

#### 例文のカード

| 部品 | 見た目 |
| --- | --- |
| 枠 | 紙の上のカード（`paper` の地・1px の `paper-edge`・角丸 `rounded-control`・内側 16px） |
| 1 行目 | 出どころの札（`ink-primary` の文字と 40% の枠、12px 700）と場面の説明（12px `ink-muted`） |
| 英文 | Literata 18px / 1.75、最大 68ch。`highlight` の区切りは `<mark>`（蛍光ペン：`marker` を文字の高さの 12〜92% だけ塗る）+ 600 の太さ（色だけに頼らない）。`error_message`・`log`・`cli` は `font-code` の 15px |
| コード | `code` があれば、英文の行の代わりに暗いコードの箱を出し、英文と同じ行だけ印を付けて描く |
| 和訳 | 英文の下に「訳」の小さな札と和訳（15px `ink-muted`）。「和訳を隠す」で全部の例文の和訳を隠す |

#### 構文図

- `<figure>` の中に `<ol>`。区切りごとに `<li>`：キーキャップの形の箱（1.5px の枠と地は役割の色、地はその 14%、下に 2px の厚み）に英語（Literata 17px）、箱の下に札（S・V・O・C・M の文字。役割の色の地に白でなく `paper` の文字）と `label_ja`（12px `ink`）
- S / V / O / C 以外の役割（`be`・`past_participle`・`agent` など）は札の文字を出さず、色の系統だけ寄せる（`grammar-labels.ts` の表）。`label_ja` はいつも出すので色だけで伝えない
- 375px では箱が折り返す（`flex-wrap`）。箱は文字に合わせて伸び、最小 44px
- `<figcaption>` に図の説明。読み上げは「主語 The request、主語（される側）」の順になるよう、札の文字は `aria-hidden` にして `sr-only` の役割の名前を置く

幅ごと：

| 幅 | 置き方 |
| --- | --- |
| 1024px 以上 | サイドバーはアイコンだけ（72px）+ 目次 240px（`surface`・画面の高さに追従・自分でスクロール）+ 頁（最大 720px、内側 56px / 48px） |
| 640〜1023px | サイドバー（アイコン）+ 頁。頁の上に固定の「目次」ボタン（「6-1 / 4 受動態」）。押すと左から目次の引き出し |
| 640px 未満 | 上のバーの下に固定の「目次」ボタン。押すと下から目次の引き出し（高さ最大 80dvh）。頁は画面幅（左右 8px、内側 24px / 20px） |

キーボード：

| キー | 動き |
| --- | --- |
| `Tab` | 目次 → 和訳の切り替え → 本文の中のリンク（無い）→ 前後の節。1024px 未満は「目次」ボタン → 頁 |
| `Enter` / `Space` | 「目次」ボタンで引き出しを開く |
| `Esc` | 引き出しを閉じ、フォーカスを「目次」ボタンに戻す（`<dialog>` の既定） |

引き出しを開いている間は背面が `inert` になり、フォーカスが外に出ない（`showModal()` の既定。C7）。目次のリンクを押したら引き出しを閉じる。

## 処理フロー

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant P as page.tsx（Server）
    participant G as grammarContentApi
    participant C as Next のデータキャッシュ
    participant API as api

    U->>P: /grammar/passive-voice/basics
    P->>P: 節のキーの形を確かめる（合わなければ notFound）
    P->>G: getCatalog()
    G->>C: GET /api/grammar（token なし・revalidate 3600・tag grammar-content）
    alt キャッシュに無い・古い
        C->>API: GET /api/grammar
        API-->>C: 目次
    end
    C-->>G: 目次
    P->>P: 目次に節があるか（無ければ notFound。api を呼ばない）
    P->>G: getSection("passive-voice.basics")
    G->>C: GET /api/grammar/sections/passive-voice.basics
    C-->>G: 節（正解なし）
    P->>P: 位置・前後の節・番号・和訳の cookie
    P-->>U: 目次・紙の頁・確認問題の枠・前後の節
```

### 処理の流れ

1. `params` の `chapterKey` と `sectionName` から節のキー（`{chapterKey}.{sectionName}`）を作り、M3-9 のパスの検証のスキーマ（節のキーの正規表現と 100 文字まで）で確かめる。合わなければ `notFound()`
2. 目次（`getCatalog`）を取る。`findGrammarSectionPosition` で節が目次に無ければ `notFound()`（存在しない URL のときに api を呼ばない。下書きで隠れた節も目次に無い）
3. 節（`getSection`）を取る。api の 404（目次の取得と節の取得の間に中身が変わった）も `notFound()`
4. `resolveAdjacentGrammarPages` で前後の節、`formatGrammarSectionNumber` で「6-1」を作る
5. `grammar_translation` の cookie を読み、和訳を隠す状態で最初から描く（読み込み後に隠すとずれる）
6. 目次・見出し・ブロック・確認問題の枠・前後の節を描く。`loadSection` は `cache()` で包み、`generateMetadata` と同じ取得にする
7. 1024px 以上では `AppShellFrame` が今のパスを見て `data-nav-compact="true"` を付け、サイドバーをアイコンだけにする

## 設計方針

- **中身は token を付けずに取得し、Next のデータキャッシュに 1 時間置く**（README の [中身の API とキャッシュ](../README.md#中身の-api-とキャッシュレート制限と-seo)・[未決 17](../README.md#未決事項)）。今の `apiClient` は cookie の token を付けるので使わない。中身は誰が見ても同じで、token を付けると取得がユーザーごとに数えられるうえ、キャッシュの鍵が同じでもリクエストの中身が人によって変わる。ページは cookie を読む（和訳の状態・step3 以降の進み）ので動的に描くが、データキャッシュは動的なページでも効く
- **存在しない節は目次で弾き、api を呼ばない**。目次はキャッシュから出るので、存在しない URL を連打されても api の IP の枠を使わない
- **本文は Server Component**。ブロックを `switch` で部品に振り分け、HTML を差し込まない（`dangerouslySetInnerHTML` を使わない）。JS を送るのは目次の引き出し・和訳の切り替え・ナビを畳む枠だけ
- **和訳の表示は cookie に覚える**（README の [未決 10](../README.md#未決事項) の「ブラウザに覚える」）。localStorage にすると、隠した人は読み込みの後に和訳が消えて本文が上にずれ、CLS になる。cookie ならサーバーが最初から隠した状態で描ける。切り替えは CSS（`group-data-[translation-hidden=true]/translation:hidden`）で行い、ページを描き直さない。cookie は `path=/grammar`・1 年・`SameSite=Lax`、値は `hidden` だけ（表示が既定）
- **構文図は HTML**（README の [資料の食い違い](../README.md#資料の食い違いと採ったもの)）。固定の座標の SVG は 375px で折り返せない。札の色は新しいトークン `role-subject`・`role-verb`・`role-object`・`role-complement`（値は screens.md の「文の要素」の表）で、ほかの役割は `ink-muted` の系統。色だけで伝えないよう、S / V / O / C / M の文字と日本語のラベルを必ず出す
- **蛍光ペンは `<mark>` + 太字**。`marker` の地だけでは色の見分けに頼るので、太さでも区別する
- **目次の引き出しは `<dialog>` の `showModal()`**。背面の `inert`・`Esc`・フォーカスの閉じ込めがブラウザの既定で付く。今の `Dialog`（中央のモーダル）は閉じ方を呼び出し側が持つ作りで、引き出しの形に合わないので使わない
- **節のページではサイドバーをアイコンだけに畳む**（要件のグローバルナビ・README の [web の作り](../README.md#web-の作り)）。`AppShell` は Server Component でパスを知らないので、パスを見る Client Component（`AppShellFrame`）が外枠に `data-nav-compact` を付け、1024px 以上で切り替わるクラスに `lg:group-data-[nav-compact=true]/shell:…` の variant を足して 640〜1023px と同じ見た目に戻す。どのパスで畳むかは `isCompactNavPath`（純関数）の 1 か所
- **「目次」ボタンの固定の位置は、640px 未満は上のバーの下（`top-(--nav-bar-h)`）、640px 以上は `top-0`**。M1-5 の `--nav-bar-h` を読む
- **目次の完了の印は出さない**（README の [未決 2](../README.md#未決事項)）。この step は記録の API（M3-2）より前に作れ、M3-2 の migration を待たずに web の列が進む。C-2 の比較表はこの step で作り、完了の行は step5 で埋め直す
- **正解はページに無い**。中身の API が返さないので、HTML にも RSC のペイロードにも載らない。動作確認で見本の節の解説の文がページに無いことを確かめる
- **ルミの `point` は使わない**（素材が無い。`LumiPose` に足すとテストに足すまで型エラーになる作りなので、素材が届いた step で足す。D31 (3)）
- `generateMetadata` はタイトルだけ（「{節の名前} | 文法」）。説明・canonical・サイトマップは step8
- 1 行の長さ：日本語は頁の内側 608px に 16px で約 38 字、英文の段落と例文は `max-w-[68ch]`（C-2 の ★「1 行 68 文字まで」）

## 対応内容

### `apps/web/src/libs/public-api-client.ts`（新規）

```ts
import "server-only"

import { env } from "@/env"

import { ApiClientError } from "./api-client"

type PublicGetOptions = {
  revalidate: number
  tags: string[]
}

export const publicApiClient = {
  get: async <T>(path: string, options: PublicGetOptions): Promise<T> => {
    const res = await fetch(`${env.API_URL}${path}`, {
      headers: { Accept: "application/json" },
      method: "GET",
      next: { revalidate: options.revalidate, tags: options.tags },
    })
    if (!res.ok) throw new ApiClientError(res.status, await res.json().catch(() => undefined))
    return (await res.json()) as T
  },
}
```

- 関数の上の `/** */` に「token を付けない。誰が見ても同じ中身（文法の解説）だけに使い、Next のデータキャッシュに置く。ログインしている人の情報を返す API には使わない」を書く

### `apps/web/src/features/grammar/grammar-content.api.ts`（新規）

```ts
import "server-only"

import {
  type GetGrammarCatalogResponse,
  getGrammarCatalogResponseSchema,
  type GetGrammarSectionResponse,
  getGrammarSectionResponseSchema,
} from "@repo/api-schema"

import { publicApiClient } from "@/libs/public-api-client"

export const GRAMMAR_CONTENT_REVALIDATE_SECONDS = 3600

const GRAMMAR_CONTENT_TAGS = ["grammar-content"]

const CACHE_OPTIONS = { revalidate: GRAMMAR_CONTENT_REVALIDATE_SECONDS, tags: GRAMMAR_CONTENT_TAGS }

export const grammarContentApi = {
  getCatalog: async (): Promise<GetGrammarCatalogResponse> => {
    const raw = await publicApiClient.get<unknown>("/api/grammar", CACHE_OPTIONS)
    return getGrammarCatalogResponseSchema.parse(raw)
  },
  getSection: async (sectionKey: string): Promise<GetGrammarSectionResponse> => {
    const raw = await publicApiClient.get<unknown>(`/api/grammar/sections/${encodeURIComponent(sectionKey)}`, CACHE_OPTIONS)
    return getGrammarSectionResponseSchema.parse(raw)
  },
}
```

- `GRAMMAR_CONTENT_REVALIDATE_SECONDS` の上の `/** */` に「api をデプロイしてから最大この秒数、古い中身が残る。急ぐときは web を再デプロイする」を書く

### `apps/web/src/features/grammar/grammar-toc.ts`（新規）

```ts
import type { GetGrammarCatalogResponse } from "@repo/api-schema"

export type GrammarCatalog = GetGrammarCatalogResponse

export type GrammarChapter = GrammarCatalog["parts"][number]["chapters"][number]

export type GrammarSectionSummary = GrammarChapter["sections"][number]

export type GrammarSectionPosition = {
  chapter: GrammarChapter
  section: GrammarSectionSummary
  sectionIndex: number
}

export type GrammarPageLink = {
  href: string
  label: string
}

export const buildGrammarChapterHref = (chapterKey: string): string => `/grammar/${chapterKey}`

export const buildGrammarSectionHref = (sectionKey: string): string => `/grammar/${sectionKey.replace(".", "/")}`

export const buildGrammarTestHref = (chapterKey: string): string => `/grammar/${chapterKey}/test`

export const buildGrammarSectionKey = (chapterKey: string, sectionName: string): string => `${chapterKey}.${sectionName}`

export const listGrammarChapters = (catalog: GrammarCatalog): GrammarChapter[] =>
  catalog.parts.flatMap((part) => part.chapters)

export const findGrammarChapter = (catalog: GrammarCatalog, chapterKey: string): GrammarChapter | null =>
  listGrammarChapters(catalog).find((chapter) => chapter.key === chapterKey) ?? null

export const findGrammarSectionPosition = (catalog: GrammarCatalog, sectionKey: string): GrammarSectionPosition | null => {
  for (const chapter of listGrammarChapters(catalog)) {
    const sectionIndex = chapter.sections.findIndex((section) => section.key === sectionKey)
    if (sectionIndex >= 0) return { chapter, section: chapter.sections[sectionIndex], sectionIndex }
  }
  return null
}

export const formatGrammarSectionNumber = (chapterNumber: number, sectionNumber: number): string =>
  `${chapterNumber}-${sectionNumber}`

export const formatGrammarMinutes = (minutes: number): string => `約 ${minutes} 分`

export const resolveAdjacentGrammarPages = (
  position: GrammarSectionPosition,
): { next: GrammarPageLink | null; previous: GrammarPageLink | null } => {
  const { chapter, sectionIndex } = position
  const previousSection = chapter.sections[sectionIndex - 1]
  const nextSection = chapter.sections[sectionIndex + 1]
  return {
    next: nextSection
      ? {
          href: buildGrammarSectionHref(nextSection.key),
          label: `${formatGrammarSectionNumber(chapter.number, nextSection.number)} ${nextSection.title}`,
        }
      : { href: buildGrammarTestHref(chapter.key), label: "章末テスト" },
    previous: previousSection
      ? {
          href: buildGrammarSectionHref(previousSection.key),
          label: `${formatGrammarSectionNumber(chapter.number, previousSection.number)} ${previousSection.title}`,
        }
      : null,
  }
}
```

- `buildGrammarSectionHref` は M2-5 の `resolveTileHref` の文法の分岐（`convertSectionKeyToPath`）と同じ規則。上の `/** */` に「節のキーの最初の `.` を `/` にする（章のキーにも節の名前にも `.` は無い）」を書く
- `resolveAdjacentGrammarPages` の上の `/** */` に「前後は章の中だけ。章の最初の節に前は無く、章の最後の節の次は章末テスト」を書く

### `apps/web/src/features/grammar/grammar-labels.ts`（新規）

```ts
import type { GetGrammarSectionResponse, GrammarExample, GrammarSentenceDiagramSegment } from "@repo/api-schema"

export type GrammarExampleSource = GrammarExample["source"]

export type GrammarSectionKind = GetGrammarSectionResponse["kind"]

export type GrammarFigureRole = GrammarSentenceDiagramSegment["role"]

export type GrammarRoleTone = "complement" | "object" | "other" | "subject" | "verb"

export const GRAMMAR_SOURCE_LABELS: Record<GrammarExampleSource, string> = {
  api_reference: "API リファレンス",
  changelog: "変更履歴",
  chat: "チャット",
  cli: "コマンド",
  code_comment: "コードのコメント",
  code_review: "PR のレビュー",
  commit_message: "コミットメッセージ",
  docs: "ドキュメント",
  error_message: "エラーメッセージ",
  issue: "Issue",
  log: "ログ",
  pull_request: "PR の説明",
}

export const GRAMMAR_SECTION_KIND_LABELS: Record<GrammarSectionKind, { long: string; short: string }> = {
  practice: { long: "解く節", short: "解く" },
  read: { long: "読む節", short: "読む" },
}

export const GRAMMAR_ROLE_DISPLAY: Record<GrammarFigureRole, { letter: string | null; name: string; tone: GrammarRoleTone }> = {
  agent: { letter: null, name: "する側", tone: "other" },
  auxiliary: { letter: null, name: "助動詞", tone: "verb" },
  base_verb: { letter: null, name: "動詞の原形", tone: "verb" },
  be: { letter: null, name: "be 動詞", tone: "verb" },
  complement: { letter: "C", name: "補語", tone: "complement" },
  connector: { letter: null, name: "つなぐ語", tone: "other" },
  determiner: { letter: null, name: "限定詞", tone: "other" },
  head: { letter: null, name: "中心の名詞", tone: "other" },
  modal: { letter: null, name: "助動詞", tone: "verb" },
  modifier: { letter: "M", name: "修飾", tone: "other" },
  not: { letter: null, name: "否定", tone: "other" },
  object: { letter: "O", name: "目的語", tone: "object" },
  particle: { letter: null, name: "小さな語", tone: "verb" },
  past_participle: { letter: null, name: "過去分詞", tone: "verb" },
  preposition: { letter: null, name: "前置詞", tone: "other" },
  subject: { letter: "S", name: "主語", tone: "subject" },
  there: { letter: null, name: "there", tone: "other" },
  verb: { letter: "V", name: "動詞", tone: "verb" },
}

export const isMonospaceSource = (source: GrammarExampleSource): boolean =>
  source === "cli" || source === "error_message" || source === "log"
```

- 型の名前（`GrammarExample`・`GrammarSentenceDiagramSegment`）は step9 の api-schema の export に合わせる。step9 が別の名前にしたら、`GetGrammarSectionResponse` から引く形にする（web で同じ形の型を作らない。F6）
- `GRAMMAR_ROLE_DISPLAY` は `Record<GrammarFigureRole, …>` なので、M3-1 の `GRAMMAR_FIGURE_ROLES` に役割が足されると型エラーで気付ける
- 「Issue」「PR」は GitHub の物の名前で、品質ゲートの B5（英語の表示名を増やさない）が止める「START」のような飾りの英語ではない、と PR に書く

### `apps/web/src/features/grammar/grammar-example.ts`（新規）

```ts
import type { GrammarExample } from "@repo/api-schema"

export type ExampleCodeLine = {
  segments: GrammarExample["en_segments"] | null
  text: string
}

export const joinExampleText = (segments: GrammarExample["en_segments"]): string =>
  segments.map((segment) => segment.text).join("")

export const buildExampleCodeLines = (example: Pick<GrammarExample, "code" | "en_segments">): ExampleCodeLine[] => {
  if (example.code === null) return []
  const plain = joinExampleText(example.en_segments)
  return example.code.split("\n").map((line) => {
    const start = line.indexOf(plain)
    if (start < 0) return { segments: null, text: line }
    return {
      segments: [
        { highlight: false, text: line.slice(0, start) },
        ...example.en_segments,
        { highlight: false, text: line.slice(start + plain.length) },
      ].filter((segment) => segment.text !== ""),
      text: line,
    }
  })
}
```

- 上の `/** */` に「英文がそのまま入っている行だけに印を付ける。入っていない `code`（教材の検査で注意を出す）は印なしで出す」を書く

### `apps/web/src/app/globals.css`

`@theme` の色のトークンに、名前の順で足す（値は screens.md の「文の要素」の表。紙の上で 5.1〜6.5:1）。

```css
  --color-role-complement: #0f6b62;
  --color-role-object: #9a4a12;
  --color-role-subject: #4845a5;
  --color-role-verb: #4b660a;
```

### `apps/web/src/components/features/grammar/SentenceDiagram.tsx`（新規）

```tsx
import type { GrammarSentenceDiagram } from "@repo/api-schema"

import { GRAMMAR_ROLE_DISPLAY, type GrammarRoleTone } from "@/features/grammar/grammar-labels"
import { defineClassNames } from "@/libs/class-names"

const BOX_CLASS: Record<GrammarRoleTone, string> = defineClassNames({
  complement: "border-role-complement bg-role-complement/14 shadow-[0_2px_0_var(--color-role-complement)]",
  object: "border-role-object bg-role-object/14 shadow-[0_2px_0_var(--color-role-object)]",
  other: "border-ink-muted bg-ink-muted/10 shadow-[0_2px_0_var(--color-ink-muted)]",
  subject: "border-role-subject bg-role-subject/14 shadow-[0_2px_0_var(--color-role-subject)]",
  verb: "border-role-verb bg-role-verb/14 shadow-[0_2px_0_var(--color-role-verb)]",
})

const LETTER_CLASS: Record<GrammarRoleTone, string> = defineClassNames({
  complement: "bg-role-complement",
  object: "bg-role-object",
  other: "bg-ink-muted",
  subject: "bg-role-subject",
  verb: "bg-role-verb",
})

export function SentenceDiagram({ figure }: { figure: GrammarSentenceDiagram }) {
  return (
    <figure className="my-8">
      <ol className="flex flex-wrap items-start gap-x-2 gap-y-4">
        {figure.segments.map((segment, index) => {
          const display = GRAMMAR_ROLE_DISPLAY[segment.role]
          return (
            <li key={`${index}-${segment.text}`} className="flex min-w-11 flex-col items-center gap-1.5">
              <span className={`rounded-[10px] border-[1.5px] px-3 py-1.5 font-reading text-[17px] text-ink ${BOX_CLASS[display.tone]}`}>
                <span className="sr-only">{display.name} </span>
                {segment.text}
              </span>
              <span className="flex items-center gap-1 text-xs text-ink">
                {display.letter && (
                  <span aria-hidden className={`grid size-5 place-items-center rounded-full text-[11px] font-bold text-paper ${LETTER_CLASS[display.tone]}`}>
                    {display.letter}
                  </span>
                )}
                {segment.label_ja}
              </span>
            </li>
          )
        })}
      </ol>
      <figcaption className="mt-4 text-sm leading-[1.8] text-ink-muted">{figure.caption_ja}</figcaption>
    </figure>
  )
}
```

- 札の文字の地（`role-*`）の上の `paper` の文字は 5.1:1 以上（地と文字を入れ替えた組み合わせ）。PR のコントラストの表に載せる
- `bg-role-*/14` などの割合は Tailwind の `/14` の書き方。lint（`no-custom-classname`）が通るかを確かめる

### `apps/web/src/components/features/grammar/GrammarExampleCard.tsx`（新規）

```tsx
import type { GrammarExample } from "@repo/api-schema"

import { buildExampleCodeLines } from "@/features/grammar/grammar-example"
import { GRAMMAR_SOURCE_LABELS, isMonospaceSource } from "@/features/grammar/grammar-labels"
import { defineClassNames } from "@/libs/class-names"

const MARK_CLASS = defineClassNames(
  "bg-[linear-gradient(transparent_12%,var(--color-marker)_12%,var(--color-marker)_92%,transparent_92%)] font-semibold text-ink",
)

function ExampleSegments({ segments }: { segments: GrammarExample["en_segments"] }) {
  return segments.map((segment, index) =>
    segment.highlight
      ? <mark key={index} className={MARK_CLASS}>{segment.text}</mark>
      : <span key={index}>{segment.text}</span>,
  )
}

export function GrammarExampleCard({ example }: { example: GrammarExample }) {
  const codeLines = buildExampleCodeLines(example)
  return (
    <div className="my-6 rounded-control border border-paper-edge bg-paper p-4">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="rounded-md border border-ink-primary/40 px-2 py-0.5 text-xs font-bold text-ink-primary">
          {GRAMMAR_SOURCE_LABELS[example.source]}
        </span>
        {example.context_ja && <span className="text-xs text-ink-muted">{example.context_ja}</span>}
      </p>
      {codeLines.length > 0
        ? (
            <pre className="mt-3 overflow-x-auto rounded-control bg-canvas p-3 font-code text-[13px] leading-[1.7] text-fg">
              {codeLines.map((line, index) => (
                <span key={index} className="block">
                  {line.segments ? <ExampleSegments segments={line.segments} /> : line.text}
                </span>
              ))}
            </pre>
          )
        : (
            <p className={`mt-3 max-w-[68ch] ${isMonospaceSource(example.source) ? "font-code text-[15px] leading-[1.8]" : "font-reading text-lg leading-[1.75]"} text-ink`} lang="en">
              <ExampleSegments segments={example.en_segments} />
            </p>
          )}
      <p className="mt-2 flex gap-2 text-[15px] leading-[1.8] text-ink-muted group-data-[translation-hidden=true]/translation:hidden">
        <span aria-hidden className="mt-1 shrink-0 rounded-sm border border-ink-faint px-1 text-[11px] leading-4">訳</span>
        <span>{example.ja}</span>
      </p>
    </div>
  )
}
```

- 暗いコードの箱の中の `<mark>` は、紙の上と同じ `marker` の地だと `fg` の文字が読みにくい。コードの箱の中だけ `text-on-primary` と `bg-primary/70` にするか、`ink` の文字のままにするかを、コントラストの表で決めて PR に書く（4.5:1 以上）

### `apps/web/src/components/features/grammar/GrammarTranslationScope.tsx`・`GrammarTranslationToggle.tsx`（新規）

```tsx
"use client"

import { createContext, useContext, useState } from "react"

import { GRAMMAR_TRANSLATION_COOKIE } from "@/features/grammar/grammar-translation"

type TranslationState = { isHidden: boolean; toggle: () => void }

const TranslationContext = createContext<TranslationState | null>(null)

const saveTranslationHidden = (isHidden: boolean): void => {
  document.cookie = isHidden
    ? `${GRAMMAR_TRANSLATION_COOKIE}=hidden; path=/grammar; max-age=31536000; samesite=lax`
    : `${GRAMMAR_TRANSLATION_COOKIE}=; path=/grammar; max-age=0; samesite=lax`
}

export function GrammarTranslationScope({ children, isInitiallyHidden }: { children: React.ReactNode; isInitiallyHidden: boolean }) {
  const [isHidden, setIsHidden] = useState(isInitiallyHidden)
  const toggle = () => {
    const next = !isHidden
    saveTranslationHidden(next)
    setIsHidden(next)
  }
  return (
    <TranslationContext value={{ isHidden, toggle }}>
      <div className="group/translation" data-translation-hidden={isHidden}>{children}</div>
    </TranslationContext>
  )
}

export const useGrammarTranslation = (): TranslationState => {
  const state = useContext(TranslationContext)
  if (!state) throw new Error("useGrammarTranslation must be used inside GrammarTranslationScope")
  return state
}
```

```tsx
"use client"

import { Button } from "@/components/ui/Button"

import { useGrammarTranslation } from "./GrammarTranslationScope"

export function GrammarTranslationToggle() {
  const { isHidden, toggle } = useGrammarTranslation()
  return (
    <Button aria-pressed={isHidden} size="sm" variant="ghost" onClick={toggle}>
      {isHidden ? "和訳を出す" : "和訳を隠す"}
    </Button>
  )
}
```

- `features/grammar/grammar-translation.ts` は `export const GRAMMAR_TRANSLATION_COOKIE = "grammar_translation"` と `export const isTranslationHiddenCookie = (value: string | undefined): boolean => value === "hidden"` だけ。ページ（Server）と `GrammarTranslationScope`（Client）の両方から import する
- `Button` の variant と size の名前は M1-3 の `button-class-name.ts` に合わせる
- cookie を書くのは `setIsHidden` の更新の関数の外にする（更新の関数は Strict Mode で 2 回呼ばれる）

### `apps/web/src/components/features/grammar/GrammarBlocks.tsx`・`GrammarRuns.tsx`・`GrammarNote.tsx`（新規）

```tsx
import type { GrammarBlock } from "@repo/api-schema"

import { GrammarExampleCard } from "./GrammarExampleCard"
import { GrammarNote } from "./GrammarNote"
import { GrammarRuns } from "./GrammarRuns"
import { SentenceDiagram } from "./SentenceDiagram"

export function GrammarBlocks({ blocks }: { blocks: GrammarBlock[] }) {
  return blocks.map((block, index) => <GrammarBlockView key={index} block={block} />)
}

function GrammarBlockView({ block }: { block: GrammarBlock }) {
  switch (block.type) {
    case "heading":
      return block.level === 2
        ? <h2 className="mt-10 scroll-mt-24 text-xl leading-[1.4] font-bold text-ink" id={block.anchor}>{block.text}</h2>
        : <h3 className="mt-7 scroll-mt-24 text-[17px] leading-[1.5] font-bold text-ink" id={block.anchor}>{block.text}</h3>
    case "paragraph":
      return <p className="mt-4 text-base leading-[1.9] text-ink"><GrammarRuns runs={block.runs} /></p>
    case "list": {
      const List = block.ordered ? "ol" : "ul"
      return (
        <List className={`mt-4 space-y-1.5 pl-6 text-base leading-[1.9] text-ink ${block.ordered ? "list-decimal" : "list-disc"}`}>
          {block.items.map((runs, index) => <li key={index}><GrammarRuns runs={runs} /></li>)}
        </List>
      )
    }
    case "table":
      return (
        <div className="mt-5 overflow-x-auto rounded-control border border-paper-edge">
          <table className="w-full border-collapse text-left text-[15px] leading-[1.7] text-ink">
            <thead className="bg-paper-deep">
              <tr>{block.header.map((runs, index) => <th key={index} className="border-b border-paper-edge px-3 py-2 font-bold" scope="col"><GrammarRuns runs={runs} /></th>)}</tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={rowIndex} className="border-t border-paper-edge">
                  {row.map((runs, cellIndex) => <td key={cellIndex} className="px-3 py-2 align-top"><GrammarRuns runs={runs} /></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case "code":
      return (
        <div className="relative mt-5">
          {block.lang && <span className="absolute top-2 right-3 font-code text-[11px] text-fg-faint">{block.lang}</span>}
          <pre className="overflow-x-auto rounded-control bg-canvas p-4 font-code text-[13px] leading-[1.7] text-fg"><code>{block.text}</code></pre>
        </div>
      )
    case "example":
      return <GrammarExampleCard example={block.example} />
    case "figure":
      return block.figure.kind === "sentence_diagram"
        ? <SentenceDiagram figure={block.figure} />
        : (
            <figure className="my-8">
              <img alt={block.figure.alt} className="mx-auto h-auto max-w-full" height={block.figure.height} loading="lazy" src={block.figure.src} width={block.figure.width} />
              {block.figure.caption_ja && <figcaption className="mt-3 text-sm text-ink-muted">{block.figure.caption_ja}</figcaption>}
            </figure>
          )
    case "note":
      return <GrammarNote blocks={block.blocks} tone={block.tone} />
  }
}
```

```tsx
import type { GrammarRun } from "@repo/api-schema"

export function GrammarRuns({ runs }: { runs: GrammarRun[] }) {
  return runs.map((run, index) => {
    if (run.code) return <code key={index} className="rounded-[4px] bg-paper-deep px-1 font-code text-[0.9em]">{run.text}</code>
    if (run.bold) return <strong key={index} className="font-bold">{run.text}</strong>
    return <span key={index}>{run.text}</span>
  })
}
```

```tsx
import type { GrammarNoteBlock } from "@repo/api-schema"

import { defineClassNames } from "@/libs/class-names"

import { GrammarRuns } from "./GrammarRuns"

const NOTE_CLASS: Record<GrammarNoteBlock["tone"], string> = defineClassNames({
  pitfall: "border-wrong-deep bg-wrong/8",
  tip: "border-primary-deep bg-marker/50",
})

const NOTE_TITLE: Record<GrammarNoteBlock["tone"], string> = {
  pitfall: "気をつけること",
  tip: "ポイント",
}

export function GrammarNote({ blocks, tone }: Pick<GrammarNoteBlock, "blocks" | "tone">) {
  return (
    <aside aria-label={NOTE_TITLE[tone]} className={`my-6 rounded-r-control border-l-4 px-4 py-3 ${NOTE_CLASS[tone]}`}>
      <p className="text-sm font-bold text-ink">{NOTE_TITLE[tone]}</p>
      {blocks.map((block, index) =>
        block.type === "paragraph"
          ? <p key={index} className="mt-1.5 text-[15px] leading-[1.85] text-ink"><GrammarRuns runs={block.runs} /></p>
          : (
              <ul key={index} className="mt-1.5 list-disc space-y-1 pl-5 text-[15px] leading-[1.85] text-ink">
                {block.items.map((runs, itemIndex) => <li key={itemIndex}><GrammarRuns runs={runs} /></li>)}
              </ul>
            ),
      )}
    </aside>
  )
}
```

- `GrammarBlockView` の `switch` は全部の `type` を書き、`default` を書かない（M3-9 でブロックの種類が増えたら型エラーで気付く）
- 挿絵の `<img>` は `next/image` にしない（SVG を受けない設定。README の技術設計の「イラストの置き方」）。`@next/next/no-img-element` の lint が出たら、その行だけ理由を書いて無効にする
- `GrammarRun`・`GrammarNoteBlock`・`GrammarSentenceDiagram` の型の名前は step9 の export に合わせる

### `apps/web/src/components/features/grammar/GrammarToc.tsx`（新規）

```tsx
import Link from "next/link"

import {
  buildGrammarChapterHref,
  buildGrammarSectionHref,
  buildGrammarTestHref,
  formatGrammarSectionNumber,
  type GrammarCatalog,
  type GrammarChapter,
  listGrammarChapters,
} from "@/features/grammar/grammar-toc"
import { GRAMMAR_SECTION_KIND_LABELS } from "@/features/grammar/grammar-labels"

import { GrammarKindIcon } from "./GrammarKindIcon"

export function GrammarToc({ catalog, chapter, currentKey }: { catalog: GrammarCatalog; chapter: GrammarChapter; currentKey: string }) {
  const otherChapters = listGrammarChapters(catalog).filter((candidate) => candidate.key !== chapter.key)
  return (
    <nav aria-label={`第 ${chapter.number} 章の目次`} className="px-3 py-5">
      <p className="px-2 text-xs font-bold text-fg-faint">第 {chapter.number} 章</p>
      <p className="mt-1 px-2 text-[15px] font-bold text-fg">{chapter.title}</p>
      <ol className="mt-4 space-y-1">
        {chapter.sections.map((section) => {
          const isCurrent = section.key === currentKey
          return (
            <li key={section.key}>
              <Link
                aria-current={isCurrent ? "page" : undefined}
                className={`relative flex min-h-11 items-center gap-2 rounded-control px-2 py-2 text-sm transition-[background-color] duration-[160ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                  isCurrent
                    ? "bg-raised font-bold text-fg before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-select"
                    : "text-fg-muted hover:bg-raised/60 hover:text-fg"
                }`}
                href={buildGrammarSectionHref(section.key)}
              >
                <span className="w-7 shrink-0 font-display text-xs tabular-nums">{formatGrammarSectionNumber(chapter.number, section.number)}</span>
                <GrammarKindIcon kind={section.kind} />
                <span className="sr-only">{GRAMMAR_SECTION_KIND_LABELS[section.kind].long}</span>
                <span className="min-w-0 flex-1">{section.title}</span>
                <span className="shrink-0 text-xs text-fg-faint">{section.minutes} 分</span>
              </Link>
            </li>
          )
        })}
        <li>
          <Link
            aria-current={currentKey === chapter.test.key ? "page" : undefined}
            className="flex min-h-11 items-center gap-2 rounded-control px-2 py-2 text-sm text-fg-muted hover:bg-raised/60 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            href={buildGrammarTestHref(chapter.key)}
          >
            <span className="min-w-0 flex-1">章末テスト</span>
            <span className="shrink-0 text-xs text-fg-faint">{chapter.test.exercise_count} 問</span>
          </Link>
        </li>
      </ol>
      {otherChapters.length > 0 && (
        <details className="mt-6 px-2">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm text-fg-muted">ほかの章</summary>
          <ol className="mt-1 space-y-1">
            {otherChapters.map((other) => (
              <li key={other.key}>
                <Link className="flex min-h-11 items-center gap-2 text-sm text-fg-muted hover:text-fg" href={buildGrammarChapterHref(other.key)}>
                  <span className="w-6 font-display text-xs tabular-nums">{other.number}</span>
                  {other.title}
                </Link>
              </li>
            ))}
          </ol>
        </details>
      )}
    </nav>
  )
}
```

- 種類のアイコンの横に `GRAMMAR_SECTION_KIND_LABELS[...].short`（「読む」「解く」）を見える文字で出すかは、240px に収まるかで決める。収まらなければ上のように `sr-only` で読み上げにだけ残し、頁の見出しに見える文字（「読む節」）を出す（C6：アイコンだけで種類を伝えない箇所が見える文字でも分かるように）
- 長いクラスの文字列は実装で `defineClassNames` の定数に出す（D26）
- step5 がこの部品に `progress`（完了の ✓・途中）を受ける引数を足す

### `apps/web/src/components/features/grammar/GrammarTocDrawer.tsx`（新規）

```tsx
"use client"

import { useRef } from "react"

export function GrammarTocDrawer({ children, label }: { children: React.ReactNode; label: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeOnLink = (event: React.MouseEvent<HTMLDialogElement>) => {
    if ((event.target as Element).closest("a")) dialogRef.current?.close()
  }
  return (
    <>
      <button
        aria-haspopup="dialog"
        className="flex h-11 w-full items-center gap-2 border-b border-line bg-canvas/90 px-4 text-sm text-fg backdrop-blur-md focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
        type="button"
        onClick={() => dialogRef.current?.showModal()}
      >
        <span className="font-bold">目次</span>
        <span className="truncate text-fg-muted">{label}</span>
      </button>
      <dialog
        ref={dialogRef}
        aria-label="目次"
        className="m-0 mt-auto max-h-[80dvh] w-full max-w-none overflow-y-auto rounded-t-card border border-line bg-surface p-0 text-fg backdrop:bg-black/60 sm:mt-0 sm:h-dvh sm:max-h-none sm:w-80 sm:rounded-none sm:rounded-r-card"
        onClick={closeOnLink}
      >
        {children}
      </dialog>
    </>
  )
}
```

- ページでは `<div className="sticky top-(--nav-bar-h) z-20 sm:top-0 lg:hidden">` の中に置く（上のバーは 640px 未満だけ）
- 閉じるボタン（`IconButton`「目次を閉じる」）を引き出しの右上に置く（`Esc` を知らない人とスマホのため）。押すと `close()`
- `<dialog>` の `backdrop` の地を押したら閉じる（`event.target === dialogRef.current` のとき）

### `apps/web/src/components/features/navigation/nav-items.ts`・`AppShellFrame.tsx`（新規）・`AppShell.tsx` ほか

```ts
export const isCompactNavPath = (pathname: string): boolean => /^\/grammar\/[^/]+\/[^/]+$/.test(pathname)
```

```tsx
"use client"

import { usePathname } from "next/navigation"

import { isCompactNavPath } from "./nav-items"

export function AppShellFrame({ children, className }: { children: React.ReactNode; className: string }) {
  const pathname = usePathname()
  return (
    <div className={`group/shell ${className}`} data-nav-compact={isCompactNavPath(pathname)}>
      {children}
    </div>
  )
}
```

`AppShell` の外枠の `<div>` を `AppShellFrame` にし（`className` に今のクラスを渡す）、1024px 以上で切り替わるクラスに、畳むときの variant を足す。

| ファイル | 今のクラス | 足すクラス |
| --- | --- | --- |
| `AppShell.tsx` の外枠 | `lg:pl-60` | `lg:data-[nav-compact=true]:pl-[72px]` |
| `AppShell.tsx` の `aside` | `lg:w-60` | `lg:group-data-[nav-compact=true]/shell:w-[72px]` |
| `AppShell.tsx` のロゴの枠 | `lg:justify-start lg:px-3` | `lg:group-data-[nav-compact=true]/shell:justify-center lg:group-data-[nav-compact=true]/shell:px-0` |
| `NavLinks.tsx` の `LINK_CLASS.side` | `lg:justify-start` | `lg:group-data-[nav-compact=true]/shell:justify-center` |
| `NavLinks.tsx` の `LABEL_CLASS.side` | `sr-only lg:not-sr-only` | `lg:group-data-[nav-compact=true]/shell:sr-only` |
| `NavStatus.tsx` の side の並び | `lg:flex-row lg:justify-between lg:px-2` | `lg:group-data-[nav-compact=true]/shell:flex-col lg:group-data-[nav-compact=true]/shell:px-0` |
| `Wordmark.tsx`（`isTextHiddenBelowLg`） | `sr-only lg:not-sr-only` と `lg:before:*` | `lg:group-data-[nav-compact=true]/shell:sr-only` と押せる範囲の広がりを 640〜1023px と同じに |

- `isCompactNavPath` の上の `/** */` に「文法の節のページは目次と頁を横に並べるので、1024px 以上でもナビをアイコンだけにする」を書く
- `AppShellFrame` の上の `/** */` に「`AppShell` は Server Component で今のパスを知らないので、パスを見る部分だけを Client にする。中身（children）は Server のまま」を書く
- Tailwind v4 の `group-data-[…]/shell` と `data-[…]` を lg の後ろに重ねる順で効くかを、実装で 1280px のスクリーンショットで確かめる（効かなければ `[&[data-nav-compact=true]]:` の任意の variant にする）
- M1-5 の PR（#171）がマージされた形に合わせる。クラスの文字列が変わっていたら、「1024px 以上で切り替わるクラスに、畳むときは 640〜1023px と同じに戻す variant を足す」の方針で直す

### `apps/web/src/app/(with-nav)/grammar/[chapterKey]/[sectionName]/page.tsx`（新規）

```tsx
import type { Metadata } from "next"
import { cookies } from "next/headers"
import { notFound } from "next/navigation"
import { cache } from "react"

import { getGrammarSectionPathParamSchema } from "@repo/api-schema"

import { GrammarBlocks } from "@/components/features/grammar/GrammarBlocks"
import { GrammarExerciseSlot } from "@/components/features/grammar/GrammarExerciseSlot"
import { GrammarSectionHeader } from "@/components/features/grammar/GrammarSectionHeader"
import { GrammarSectionNav } from "@/components/features/grammar/GrammarSectionNav"
import { GrammarToc } from "@/components/features/grammar/GrammarToc"
import { GrammarTocDrawer } from "@/components/features/grammar/GrammarTocDrawer"
import { GrammarTranslationScope } from "@/components/features/grammar/GrammarTranslationScope"
import { grammarContentApi } from "@/features/grammar/grammar-content.api"
import {
  buildGrammarSectionKey,
  findGrammarSectionPosition,
  formatGrammarSectionNumber,
  resolveAdjacentGrammarPages,
} from "@/features/grammar/grammar-toc"
import { GRAMMAR_TRANSLATION_COOKIE, isTranslationHiddenCookie } from "@/features/grammar/grammar-translation"
import { ApiClientError } from "@/libs/api-client"

type Props = {
  params: Promise<{ chapterKey: string; sectionName: string }>
}

const loadSectionPage = cache(async (chapterKey: string, sectionName: string) => {
  const sectionKey = buildGrammarSectionKey(chapterKey, sectionName)
  if (!getGrammarSectionPathParamSchema.safeParse({ section_key: sectionKey }).success) return null
  const catalog = await grammarContentApi.getCatalog()
  const position = findGrammarSectionPosition(catalog, sectionKey)
  if (!position || position.chapter.key !== chapterKey) return null
  try {
    const section = await grammarContentApi.getSection(sectionKey)
    return { catalog, position, section }
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) return null
    throw error
  }
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { chapterKey, sectionName } = await params
  const page = await loadSectionPage(chapterKey, sectionName).catch(() => null)
  return { title: page ? `${page.section.title} | 文法` : "節が見つかりません" }
}

export default async function GrammarSectionPage({ params }: Props) {
  const { chapterKey, sectionName } = await params
  const [page, cookieStore] = await Promise.all([loadSectionPage(chapterKey, sectionName), cookies()])
  if (page === null) notFound()

  const { catalog, position, section } = page
  const sectionNumber = formatGrammarSectionNumber(position.chapter.number, section.number)
  const adjacent = resolveAdjacentGrammarPages(position)
  const toc = <GrammarToc catalog={catalog} chapter={position.chapter} currentKey={section.key} />

  return (
    <div className="lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="hidden border-r border-line bg-surface lg:sticky lg:top-0 lg:block lg:h-dvh lg:overflow-y-auto">{toc}</aside>
      <div className="min-w-0">
        <div className="sticky top-(--nav-bar-h) z-20 sm:top-0 lg:hidden">
          <GrammarTocDrawer label={`${sectionNumber} / ${position.chapter.sections.length} ${position.chapter.title}`}>{toc}</GrammarTocDrawer>
        </div>
        <GrammarTranslationScope isInitiallyHidden={isTranslationHiddenCookie(cookieStore.get(GRAMMAR_TRANSLATION_COOKIE)?.value)}>
          <main className="mx-auto max-w-[720px] px-2 py-4 sm:px-6 sm:py-8">
            <article className="rounded-card bg-linear-to-b from-paper to-paper-deep px-5 py-6 text-ink shadow-[0_2px_0_var(--color-paper-edge)] sm:px-14 sm:py-12">
              <GrammarSectionHeader chapter={position.chapter} section={section} sectionNumber={sectionNumber} />
              <GrammarBlocks blocks={section.blocks} />
            </article>
            <GrammarExerciseSlot exerciseCount={section.exercises.length} />
            <GrammarSectionNav next={adjacent.next} previous={adjacent.previous} />
          </main>
        </GrammarTranslationScope>
      </div>
    </div>
  )
}
```

- パスの検証のスキーマ（`getGrammarSectionPathParamSchema`）の名前と形は step9 に合わせる（web で正規表現を書かない。F6）
- `loadSectionPage` の上の `/** */` に「目次に無い節は api を呼ばずに null（存在しない URL の連打で api の IP の枠を使わない）。cache で包み、generateMetadata とページで 1 回の取得にする」を書く
- Next の route group で `(with-nav)/grammar/[chapterKey]/[sectionName]` と step6 の `grammar/[chapterKey]/test`（ナビなし）が共存できるか（静的な `test` が動的な `[sectionName]` より先に選ばれるか）を、この step の PR で空の `grammar/[chapterKey]/test/page.tsx` を置かずに `next build` の route の一覧で確かめ、結果を step6 に申し送る

### `GrammarSectionHeader.tsx`・`GrammarSectionNav.tsx`・`GrammarExerciseSlot.tsx`・`GrammarKindIcon.tsx`（新規）

```tsx
import type { GetGrammarSectionResponse } from "@repo/api-schema"

import { GRAMMAR_SECTION_KIND_LABELS } from "@/features/grammar/grammar-labels"
import { formatGrammarMinutes, type GrammarChapter } from "@/features/grammar/grammar-toc"

import { GrammarKindIcon } from "./GrammarKindIcon"
import { GrammarTranslationToggle } from "./GrammarTranslationToggle"

export function GrammarSectionHeader({
  chapter,
  section,
  sectionNumber,
}: {
  chapter: GrammarChapter
  section: Pick<GetGrammarSectionResponse, "kind" | "minutes" | "summary" | "title">
  sectionNumber: string
}) {
  return (
    <header>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs text-ink-muted">文法 › 第 {chapter.number} 章 {chapter.title}</p>
        <GrammarTranslationToggle />
      </div>
      <p className="mt-4 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
        <span className="rounded-md bg-ink px-2 py-0.5 font-display text-xs font-bold text-paper">{sectionNumber}</span>
        <span className="inline-flex items-center gap-1 font-bold text-ink"><GrammarKindIcon kind={section.kind} />{GRAMMAR_SECTION_KIND_LABELS[section.kind].long}</span>
        <span>{formatGrammarMinutes(section.minutes)}</span>
      </p>
      <h1 className="mt-3 text-[26px] leading-[1.45] font-bold text-ink sm:text-[28px]">{section.title}</h1>
      <p className="mt-3 text-[15px] leading-[1.85] text-ink-muted">{section.summary}</p>
    </header>
  )
}
```

```tsx
import Link from "next/link"

import type { GrammarPageLink } from "@/features/grammar/grammar-toc"
import { defineClassNames } from "@/libs/class-names"

const PAGE_LINK_CLASS = defineClassNames(
  "flex min-h-11 items-center rounded-control border border-line bg-surface px-4 py-3 text-sm text-fg transition-[background-color] duration-[160ms] hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
)

export function GrammarSectionNav({ next, previous }: { next: GrammarPageLink | null; previous: GrammarPageLink | null }) {
  return (
    <nav aria-label="前後の節" className="mt-8 grid grid-cols-2 gap-3">
      {previous ? <Link className={PAGE_LINK_CLASS} href={previous.href} rel="prev">← {previous.label}</Link> : <span />}
      {next && <Link className={`${PAGE_LINK_CLASS} justify-end text-right`} href={next.href} rel="next">{next.label} →</Link>}
    </nav>
  )
}
```

```tsx
export function GrammarExerciseSlot({ exerciseCount }: { exerciseCount: number }) {
  return (
    <section aria-labelledby="exercises-heading" className="mt-8 scroll-mt-24 rounded-card border border-line bg-surface p-5 shadow-card" id="exercises">
      <h2 className="text-lg font-bold text-fg" id="exercises-heading">確認問題</h2>
      <p className="mt-1 text-sm text-fg-muted">{exerciseCount} 問</p>
    </section>
  )
}
```

- 前後の節のリンクは、M1-3 の部品（`ButtonLink` の `secondary`）で同じ見た目を書けるならそちらを使う（C4）。2 行に折り返す長い節の名前が入らなければ上の定数にする
- `GrammarExerciseSlot` は `Panel` で書く（`as="section"`、`id`・`aria-labelledby` を渡す。M1-3 の `Panel` は section の属性を受ける）
- パンくずはこの step では文字だけ。step3 が `/grammar`・`/grammar/{章}` へのリンクにする
- `GrammarKindIcon` は `kind` を受けて本（`read`）と鉛筆（`practice`）の線画の SVG（`aria-hidden`、16px、`currentColor`）。線画は仮で、デザイナの絵に差し替えられるよう `NavIcon` と同じ作り（`Record<…, string>` のパス）にする

### 実装で設計から変えたこと（M3-4 の PR）

上のコード例と食い違うところは、ここに書いたものを正とする。

- **`loading.tsx` は置かない**（冒頭の「決めたこと」）。`page.tsx` の `loadSectionPage` は目次だけを取り、節が無ければ `null`。本文は `GrammarSectionBody`（async の Server Component）が `Suspense` の中で取り、api の 404 は `notFound()`
- **見出し（`GrammarSectionHeader`）は目次の節の項目（`GrammarSectionSummary`）を受ける**。確認問題の数も `exercise_count` から出す
- **和訳の切り替えは紙の上の小さなボタン**（`text-ink-muted`・`border-paper-edge`・フォーカスの輪は `outline-ink`）。`Button` の `ghost` は暗い地の色で、紙の上では文字が読めない（`fg-muted` が紙の上で約 1.7:1）。文字が「和訳を隠す」「和訳を出す」と押した後の動きに変わるので、`aria-pressed` は付けない（文字と押した状態の 2 つで伝えると読み上げが食い違う）
- **例文の英文と和訳の、バッククォートで囲んだ部分はインラインコードにする**（`GrammarInlineText`。`passage-text.ts` の `splitInlineCode` を使う）。見本の章の例文（1-1 の `legacy-deprecated`）と和訳にある。コードの箱の中は書かれたとおりに出す
- **コードの箱の中の印は `bg-primary` に `text-on-primary`**（11.5:1）。紙の蛍光ペンだと `fg` の文字が読めない
- **目次の行は、番号の右に名前、その下に種類のアイコンと文字（「読む」「解く」）と分を並べる**。240px で名前の幅を取りつつ、種類を見える文字でも出せる（C6）
- **前後の節はカードの形のリンク**（「← 前へ」「次へ →」の小さな文字と節の番号・名前）。名前が 2 行に折り返すので `ButtonLink` を使わない。640px 未満は縦に並べる
- **目次の引き出しの上に「目次」の見出しと閉じるボタン**。中身で dialog の高さを埋め、幕を押したとき（target が dialog 自身）だけ閉じる
- **1024px 未満は「目次」ボタンの区画（44px）が上に張り付くので、`--top-sticky-bar-h` を 44px にし、Tab で移った要素がその裏に隠れないようにする**（640px 未満は `AppShell` の `scroll-margin` の計算に足し、640〜1023px はページの中で `scroll-mt-12`）
- **見出し・節の名前は `word-break: auto-phrase`**（日本語を文節の切れ目で折り返す）
- **構文図と挿絵の説明（`figcaption`）は `text-ink`**。`ink-muted` は頁の下の方（`paper-deep`）で 4.48:1 と 4.5:1 を切る
- **挿絵は `next/image` の `unoptimized`**（ルミと同じ。SVG を最適化しない設定のため）
- `GRAMMAR_CONTENT_REVALIDATE_SECONDS` は export しない（使うのは `grammar-content.api.ts` の中だけ）
- **`publicApiClient` も `apiClient` と同じ 15 秒の上限・開発用の遅延・`ApiClientError` を使う**（`api-client.ts` の `fetchApiJsonWithTimeout` に token を付けない部分を分けて共有する。D80 (3)）。上限が無いと、キャッシュに無いときに api が応答しなければ、目次の取得は `Suspense` の外なので画面が変わらない。`signal` を渡しても Next のデータキャッシュは効く（dev で確かめた）
- **和訳の状態は、ブラウザでは `document.cookie` から読み直す**（`useState` の初期値。`findTranslationCookieValue`）。ブラウザの戻る・進むでは Next が節を取り直さず、前に描いた結果（そのときの cookie の値）で部品を作り直すため
- フォーカスの輪は `FOCUS_RING_CLASS`（#205）。1024px 以上の目次の外側は `div`（中の `nav` がランドマーク）、囲みは `div role="note"`（名前の無い `aside` を並べない）

## 動作確認

### テスト

#### `apps/web/test/features/grammar/catalog-fixture.ts`（新規）

`buildGrammarCatalog()`：第 1 部に 2 章（`sentence-core`〈番号 1〉・`passive-voice`〈番号 6〉）、各 4 節（読む 3・解く 1）と章末テスト。`buildGrammarSection(overrides)`：見本の節の形。`GetGrammarCatalogResponse` の型を満たすことを `satisfies` で確かめる。

#### `apps/web/test/features/grammar/grammar-toc.test.ts`（新規）

```ts
import { describe, expect, it } from "vitest"

import {
  buildGrammarSectionHref,
  buildGrammarTestHref,
  findGrammarSectionPosition,
  formatGrammarSectionNumber,
  resolveAdjacentGrammarPages,
} from "../../../src/features/grammar/grammar-toc"
import { buildGrammarCatalog } from "./catalog-fixture"

describe("grammar-toc", () => {
  const catalog = buildGrammarCatalog()

  describe("正常系", () => {
    it("節のキーの最初の . を / にした URL", () => {
      expect(buildGrammarSectionHref("passive-voice.basics")).toBe("/grammar/passive-voice/basics")
      expect(buildGrammarTestHref("passive-voice")).toBe("/grammar/passive-voice/test")
    })

    it("番号は章の番号と節の番号", () => {
      expect(formatGrammarSectionNumber(6, 1)).toBe("6-1")
    })

    it("章の途中の節は前後とも節", () => {
      const position = findGrammarSectionPosition(catalog, "passive-voice.tenses-and-modals")
      expect(position && resolveAdjacentGrammarPages(position)).toEqual({
        next: { href: "/grammar/passive-voice/by-and-phrases", label: "6-3 by と決まった言い回し" },
        previous: { href: "/grammar/passive-voice/basics", label: "6-1 受動態の基本" },
      })
    })

    it("章の最後の節の次は章末テスト", () => {
      const position = findGrammarSectionPosition(catalog, "passive-voice.practice")
      expect(position && resolveAdjacentGrammarPages(position).next).toEqual({ href: "/grammar/passive-voice/test", label: "章末テスト" })
    })
  })

  describe("異常系", () => {
    it("章の最初の節に前は無い", () => {
      const position = findGrammarSectionPosition(catalog, "passive-voice.basics")
      expect(position && resolveAdjacentGrammarPages(position).previous).toBeNull()
    })

    it("目次に無い節は null", () => {
      expect(findGrammarSectionPosition(catalog, "passive-voice.unknown")).toBeNull()
    })
  })
})
```

#### そのほかのテスト

| テスト | 確かめること |
| --- | --- |
| `grammar-labels.test.ts` | 全部の出どころ・役割に名前がある（`GRAMMAR_FIGURE_ROLES` と同じ数。`@repo/api-schema` が export する値の一覧と比べる）、S / V / O / C / M だけに札の文字がある、`isMonospaceSource` は `cli`・`error_message`・`log` だけ真 |
| `grammar-example.test.ts` | `code` が無ければ空、英文の入った行だけに区切りが付く（前後の文字が残る）、英文が入っていない `code` は全部の行が印なし、複数行の `code` |
| `grammar-translation.test.ts` | cookie の値 `hidden` だけ真、空・ほかの値は偽 |
| `nav-items.test.ts` | `/grammar/passive-voice/basics` は真、`/grammar`・`/grammar/passive-voice`・`/grammar/passive-voice/basics/x`・`/passages/1` は偽 |
| `SentenceDiagram.test.tsx` | 区切りの数だけ `listitem`、主語の箱の読み上げの名前に「主語」、`label_ja` と図の説明が見える |

### コマンド

```bash
pnpm --filter "web^..." build
pnpm --filter web test test/features/grammar test/components/features/grammar test/components/features/navigation
pnpm --filter web typecheck
pnpm --filter web lint:fix
pnpm --filter web build
```

- `pnpm --filter web build` の route の一覧に `/grammar/[chapterKey]/[sectionName]` が `ƒ`（動的）で出ることを PR に載せる
- step6 への申し送り（M3-4 の PR で確かめた）：一時的に `app/grammar/[chapterKey]/test/page.tsx`（ナビなし）を置いて `next build` すると、route の一覧に `/grammar/[chapterKey]/[sectionName]` と `/grammar/[chapterKey]/test` の両方が `ƒ` で出て build が通り、本番のサーバーで `/grammar/passive-voice/test` は静的な `test` のページになった（動的な `[sectionName]` より先に選ばれる）
- 正解がページに無いことの確認：api と web を起動し、ログインした cookie で `curl -s http://localhost:3000/grammar/passive-voice/basics` を保存し、見本の節の解説（`explanation_ja`）の一文・穴埋めの正解の候補（`gets called`）・`mistake_ja` の一文・`"answer"` が HTML（RSC のペイロードを含む）に 0 件であることを `grep -c` で確かめて PR に載せる
- キャッシュの確認：`pnpm build && pnpm start` の本番のサーバーで同じ節を 5 回開き、api の request-logger に `GET /api/grammar/sections/passive-voice.basics` が 1 回だけ出ることを確かめる（開発のサーバーはキャッシュの挙動が違うので本番のビルドで見る）

### D3 のシナリオ

`pnpm dev`、`/api/dev/login?as=alice`。見本の章（受動態）は下書きなので、api の `GRAMMAR_SHOW_DRAFTS` が無い（ローカルの既定で真）状態で見る。

| シナリオ | ユーザーとデータ | 手順 | 期待 |
| --- | --- | --- | --- |
| 正常（読む節） | alice、seed のまま | `/grammar/passive-voice/basics` | 目次で 6-1 がいまの節、紙の頁に見出し・例文 5 枚（出どころの札・蛍光ペン・和訳）・構文図（S の札・ラベル）・気をつけることの囲み、確認問題の枠「3 問」、「6-2 …」への次のリンク。コンソールの error 0 件 |
| 正常（解く節） | 同上 | `/grammar/passive-voice/practice` | 頁の見出しに「解く節」と鉛筆のアイコン、次は「章末テスト」 |
| 和訳を隠す | 同上 | 「和訳を隠す」を押し、再読み込み | 押すと全部の例文の和訳が消え、再読み込みの後も最初から隠れている（ずれない）。もう一度押すと戻る |
| 目次の引き出し | 同上、375px と 768px | 「目次」を押す → `Tab` → `Esc` | 375px は下から、768px は左から引き出しが開き、フォーカスが外に出ない。`Esc` で閉じて「目次」ボタンに戻る。節を押すと閉じて移る |
| ナビを畳む | 同上、1280px | 節を開く → `/passages` を開く | 節ではサイドバーがアイコンだけ、読解では文字つきに戻る |
| 空（存在しない節） | 同上 | `/grammar/passive-voice/unknown`・`/grammar/unknown/basics`・`/grammar/passive-voice/Basics` | 404 の画面。api の request-logger に節の取得が出ない |
| 下書きを隠す（境界） | api を `GRAMMAR_SHOW_DRAFTS=false` で起動 | `/grammar/passive-voice/basics` | 404（目次にも出ない）。戻すと出る（データキャッシュが残るときは web を再起動） |
| エラー | api を止める | 節を開く | `error.tsx` の画面（次の行動がある）。キャッシュが残っていれば本文が出る |
| 読み込み中 | web を `DEV_API_DELAY_MS=2000` で起動 | 節を開く・前後の節で移る | 目次と見出しが出て、本文の場所に骨組み（`role="status"`）。開発用の遅延は目次の取得にも掛かるので、画面が変わるまで約 2 秒、本文が出るまで約 4 秒（本番は目次がデータキャッシュから出る） |

### スクリーンショットと比較表

- `docs/screenshots/web-grammar-section/` に after（1280px・768px・375px、目次の引き出しを開いた 375px、和訳を隠した 1280px）。新規の画面のため before なし
- C-2「解説（文法の節）」の比較表を作る（参考：HTB Academy のモジュールの公開の紹介ページと、分析チームの `analysis/hack-the-box.md` の本文の作り）。この step で埋める行：

| 観点 | 参考 | tech-english | 判定の見込み |
| --- | --- | --- | --- |
| ★ 目次で現在地と完了が分かる | HTB Academy の右のパネル（完了は緑の ✓） | 左に常に出す。いまの節は地・藤色の線・太字・`aria-current`。**完了の印は step5**（README の未決 2） | 現在地は上回る。完了は step5 で埋め直す |
| ★ 前後の節へ 1 回の操作で移れる | 「次へ」のボタン | 頁の下の前後のリンクと目次 | 同等 |
| ★ 本文が読みやすい | 暗い地に白い文字 | 紙の頁・行間 1.9・日本語 38 字前後 / 英文 68ch・例文の下に和訳 | 上回る |
| イラストが説明を助けている | 話題の 3D の絵 | 構文図（役割の札とラベル） | 上回る |
| 節の完了が分かる | ✓ | step5 | ― |

- HTB との距離（design-system の「HTB との距離の取り方」）：HTB Academy の公開ページと同じ大きさで並べたスクリーンショットを PR に載せ、ディレクタに「同じサービスに見えないか」を判断してもらう
- C11：新しい画面なので main との比較はできない。本番のビルドの Lighthouse（モバイル）の Performance・Accessibility を 3 回測った中央値を載せ、80 / 95 に届かなければ理由を書く（D21）。比べる相手として、同じ作りの `/passages/[id]` の値も並べる
- C10：Lighthouse の CLS が 0.1 以下（和訳を隠した cookie がある状態でも測る）

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 見本の節が 375px・1280px で読みやすく組まれる（1 行 68 文字まで・例文と和訳の対応が分かる）（ロードマップ） | スクリーンショット、DevTools で段落と例文の幅を測る |
| 目次で現在地が分かる（ロードマップ。完了は step5） | スクリーンショット、`aria-current` |
| HTB Academy のセクションの画面との比較表（ロードマップ） | PR の比較表 |
| ★ 正解・解説・よくある間違いがページの HTML と RSC のペイロードに無い | `curl` と `grep -c` の結果 |
| ★ 中身の取得が token を付けず、本番のビルドで 1 時間キャッシュされる | api の request-logger |
| ★ 存在しない節・下書きで隠れた節は 404 で、存在しない URL では api を呼ばない | D3 |
| ★ 目次の引き出しをキーボードだけで開閉でき、開いている間はフォーカスが外に出ない（C7） | D3 |
| ★ 1024px 以上の節のページでサイドバーがアイコンだけになり、ほかのページは今のまま | D3 とスクリーンショット |
| ★ 構文図の札が色と文字の両方で役割を示し、紙の上のコントラストが 4.5:1 以上（C6） | コントラストの表 |
| ★ CLS 0.1 以下（和訳を隠した状態を含む）、Lighthouse の値を本文に（C10・C11） | Lighthouse |

## 次の step での利用

- **step3（M3-3）**：`grammar-toc.ts` に章の状態・「続きから」・絞り込みを足し、パンくずを `/grammar`・`/grammar/{章}` へのリンクにする。`GrammarKindIcon`・`GRAMMAR_SECTION_KIND_LABELS`・`GRAMMAR_SOURCE_LABELS`（よく出る場面の札）を章の一覧と章のトップで使う
- **step5（M3-5）**：`GrammarExerciseSlot` を `GrammarExerciseArea` に差し替え、`GrammarToc` に完了の ✓・途中・進み具合のバーを足す。ページに自分の進み（`grammarProgressApi.getSection`）の取得を足す
- **step6（M3-6）**：`grammarContentApi.getTest` を足し、`grammar/[chapterKey]/test`（ナビなし）を作る。この step の `next build` で確かめた route の共存の結果を使う
- **step8（M3-8）**：`/grammar` を公開のパスにし、`generateMetadata` に説明と canonical を足す。`GrammarExerciseSlot`（step5 の後は `GrammarExerciseArea`）の場所に、ログインしていないときの `GrammarLoginPrompt` を置く。`publicApiClient` の取得はそのまま使う
- **M7-0**：Lighthouse が 80 に届かなければ、ページを静的な殻と後から流す進みに分ける（Cache Components）かを考える
