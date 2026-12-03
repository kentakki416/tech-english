# 単語の最初の束の下書き

このディレクトリは、単語帳の **最初の束**（問題を解く前の新しいユーザーにも出す単語）の **下書き** です。Claude が書き、オーナーが確かめてから入れます（[decisions.md](../../decisions.md) の O4。既存の単語帳の設計書の「新しく LLM で単語を集めない」はこれで覆した）。すべてのファイルは `status: draft` で、まだ DB にもアプリにも入っていません。DB に入れるのはロードマップの M4-3 の step です。

- 例文・和訳・意味・補足はすべて自作です。実在のドキュメント・エラーメッセージ・ライセンスの文は写していません
- 語の数は **317 語**（7 分野）。完成の目安の「単語 300 語以上」（[product-requirements.md](../../director/product-requirements.md) の完成の目安 3）を満たします
- オーナーに特に見てほしい語は [review-notes.md](./review-notes.md) にまとめました

## 目次

- [分野の内訳](#分野の内訳)
- [選び方の基準](#選び方の基準)
- [難しさの付け方](#難しさの付け方)
- [オーナーの確認の進め方](#オーナーの確認の進め方)
- [ファイルの形](#ファイルの形)
- [下書きの決まり](#下書きの決まり)
- [M4-3 で DB に入れるときのカラムとの対応](#m4-3-で-db-に入れるときのカラムとの対応)
- [後でやること](#後でやること)

## 分野の内訳

状態は「下書き（Claude の見直し済み）」→「オーナー確認中」→「確認済み」と進めます。確認済みにしたファイルは `status` を `published` にします。

| # | ファイル | 分野 | 語数 | 品詞 | 難しさ 1 / 2 / 3 | 状態 |
| ---: | --- | --- | ---: | --- | --- | --- |
| 1 | `01-reading-basics.yaml` | 読み方の基礎語（説明・注意書きに出る名詞） | 42 | 名詞 42 | 9 / 23 / 10 | 下書き（Claude の見直し済み） |
| 2 | `02-action-verbs.yaml` | 動作の動詞 | 52 | 動詞 52 | 15 / 34 / 3 | 下書き（Claude の見直し済み） |
| 3 | `03-state-adjectives.yaml` | 状態の形容詞と副詞 | 45 | 形容詞 41・副詞 3・熟語 1 | 4 / 22 / 19 | 下書き（Claude の見直し済み） |
| 4 | `04-logic-connectors.yaml` | 接続と論理の語（条件・対比・理由・範囲・時点） | 37 | 接続詞 12・前置詞 12・副詞 6・熟語 7 | 14 / 18 / 5 | 下書き（Claude の見直し済み） |
| 5 | `05-phrasal-verbs.yaml` | 句動詞 | 43 | 句動詞 43 | 7 / 24 / 12 | 下書き（Claude の見直し済み） |
| 6 | `06-shifted-meanings.yaml` | 技術の文脈で意味がずれる語 | 68 | 動詞 40・形容詞 15・名詞 10・副詞 2・前置詞 1 | 7 / 49 / 12 | 下書き（Claude の見直し済み） |
| 7 | `07-idioms.yaml` | 決まった言い回し | 30 | 熟語 26・名詞 3・形容詞 1 | 5 / 19 / 6 | 下書き（Claude の見直し済み） |
| | | **合計** | **317** | | **61 / 189 / 67** | |

ほかの数：補足（`note_ja`）のある語 250、例文の出どころの種類は `docs` 175・`code_review` 38・`api_reference` 30・`issue` 24・`chat` 11・`code_comment` 11・`changelog` 7・`cli` 6・`error_message` 6・`pull_request` 6・`log` 2・`commit_message` 1。

## 選び方の基準

**技術用語そのものより、技術文書を読むのに要る一般の語と、技術の文脈で意味がずれる語を優先しました。**

| 基準 | 内容 | 例 |
| --- | --- | --- |
| 入れる | 公式ドキュメント・API リファレンス・エラーメッセージ・コードのコメント・PR のレビュー・Issue・README でくり返し出会う | `ensure`・`specify`・`caveat`・`respectively` |
| 入れる | 日本のエンジニア（TOEIC 300〜600 点）が、訳語を知らないか、学校で習った意味で読んで取り違える | `deprecate`（反対する→非推奨にする）・`arbitrary`（気まぐれな→任意の）・`yield`・`trailing` |
| 入れる | 1 語ずつ訳しても意味が取れない句動詞・決まった言い回し | `fall back`・`boil down to`・`under the hood`・`by design` |
| 外す | カタカナでそのまま通じる技術用語 | `function`・`server`・`cache`・`deploy`・`parameter`・`timeout`（名詞） |
| 外す | 中学で習い、技術の文脈でも意味がずれない語 | `use`・`file`・`change`・`however` |
| 外す | 文法の解説書の第 8 章（句動詞）で中心に扱うごく基本の句動詞 | `set up`・`look into`・`shut down`・`log in` |
| 外す | 略語（`LGTM`・`TBD` など）。`e.g.` と `i.e.` だけは取り違えが多いので入れた | ― |

分野は、文を読むときにその語が担う役割で分けました。1 つの語は 1 つの分野にだけ置き、意味がずれる語は品詞に関係なく「技術の文脈で意味がずれる語」に入れています（`resolve` は動作の動詞ではなく、こちら）。

| 分野 | 何のための語か |
| --- | --- |
| 読み方の基礎語 | 説明文の名詞を取れれば、文の大筋が分かる（`requirement`・`precedence`・`workaround`） |
| 動作の動詞 | 手順と API の説明で「何をするか」を読む（`omit`・`invalidate`・`revert`） |
| 状態の形容詞と副詞 | 必須か省略できるか、一時的か壊れているかを読む（`optional`・`transient`・`malformed`） |
| 接続と論理の語 | 条件・例外・範囲・時点を読み違えない（`unless`・`as of`・`whichever comes first`） |
| 句動詞 | 手順・障害対応・レビューの会話（`roll out`・`rule out`・`push back`） |
| 技術の文脈で意味がずれる語 | 学校の意味のまま読むと誤解する。この束の中心（`assume`・`expensive`・`flaky`・`against`） |
| 決まった言い回し | まとまりで覚える（`out of the box`・`on the fly`・`in place`） |

句動詞のうち `fall back`・`roll back`・`roll out`・`phase out`・`opt out`・`figure out`・`time out` の 7 語は、文法の解説書の第 8 章の例文にも出てきます。単語帳でも覚え直せるように残しました（例文は別のものにした）。

## 難しさの付け方

問題の難易度（`PASSAGE_DIFFICULTIES` の 1〜3）と同じ 3 段階です。新しい単語を出す順番の目安にする想定です。

| 値 | 目安 | 例 |
| --- | --- | --- |
| 1 | 中学〜高校の基本語か、技術文書で毎日のように見る語。TOEIC 300〜450 点の人に最初に覚えてほしい | `ensure`・`unless`・`by default`・`argument` |
| 2 | 高校〜大学で習う語か、技術の文脈で意味がずれる標準的な語。TOEIC 450〜600 点 | `deprecate`・`whereas`・`stale`・`roll out` |
| 3 | TOEIC 600 点を超える語、またはエンジニアの口語（PR・チャット） | `caveat`・`idempotent`・`hence`・`iron out` |

## オーナーの確認の進め方

```mermaid
flowchart LR
    notes["review-notes.md の<br/>「特に見てほしい語」を読む"] --> file["分野ごとに読む<br/>01 → 07 の YAML"]
    file --> fix["気になった語を直接直す<br/>消す・差し替える"]
    fix --> check["validate.py で<br/>形と重複を検査"]
    check --> done["status を published にし<br/>上の表を「確認済み」に"]
```

1. **`review-notes.md` の「特に見てほしい語」から読む。** 意味の取り方が分かれる語と、自信の無い例文を先にまとめています
2. **分野のファイルを上から読む。** 1 語は `lemma`（見出し語）から `source`（出どころの種類）までの 9 行です。カードの表には `surface` を強調した `sentence`、裏には `meaning_ja` と `note_ja` が出る想定です
3. **見る観点**
   - `meaning_ja` が、その例文での意味として正しいか。短く、カードの裏で一目で読めるか
   - 一般の意味とずれる語で、`note_ja` が「学校で習う意味」と「技術の文脈の意味」の違いを正しく書いているか
   - `sentence` が自然な英語で、技術の内容として正しいか。見出し語をその意味で使っているか
   - `sentence_ja` が英文と食い違っていないか
   - 実在の文書・エラーメッセージを写したように見えないか（品質ゲートの G4）
   - `difficulty` の段がおかしくないか。外したい語・足したい語が無いか
4. **直すときは、ファイルを直接直す。** 語を消すときは項目ごと消し、足すときは同じ 9 つの項目をそろえます。直したら、次のコマンドで形を検査します（PyYAML が要ります。`pip install pyyaml`、環境によっては venv を作ってから）

   ```bash
   python3 docs/kentakki416/relaunch/content/vocabulary/validate.py docs/kentakki416/relaunch/content/vocabulary
   # 1 分野だけの結果を見るなら、最後に分野のキーを足す（重複は全ファイルで見る）
   python3 docs/kentakki416/relaunch/content/vocabulary/validate.py docs/kentakki416/relaunch/content/vocabulary shifted-meanings
   ```

5. **確かめ終えたら**、そのファイルの `status` を `published` にし、上の表の状態を「確認済み」に書き換えます

## ファイルの形

1 ファイルが 1 分野です。ファイル名は `{2 桁の番号}-{分野のキー}.yaml`。

```yaml
category: shifted-meanings   # 分野のキー（ファイル名と同じ）
title_ja: 技術の文脈で意味がずれる語
description_ja: この分野に何を集めたか
status: draft                # draft / published
entries:
  - lemma: deprecate          # 見出し語。小文字・原形
    part_of_speech: 動詞
    meaning_ja: "非推奨にする（いずれ消すので使わないでほしい）"
    note_ja: "一般の英語では「強く反対する・非難する」。…"   # 無ければ null
    difficulty: 2             # 1 / 2 / 3
    surface: deprecated       # 例文の中の表記（活用したまま）
    sentence: "The `createClient()` function is deprecated; use `Client.connect()` instead."
    sentence_ja: "`createClient()` 関数は非推奨です。代わりに `Client.connect()` を使ってください。"
    source: changelog         # 例文の出どころの種類
```

| 項目 | 中身 |
| --- | --- |
| `lemma` | 見出し語。**小文字・前後の空白なし**（`normalizeVocabularyLemma` を通した形と同じ）。動詞は原形、名詞は単数形。句動詞は後ろの前置詞が意味に欠かせないものだけ含める（`rely on`・`boil down to` は含め、`opt out`・`fall back` は含めない） |
| `part_of_speech` | 問題の生成の用語集と同じ 8 つ：名詞・動詞・形容詞・副詞・前置詞・接続詞・句動詞・熟語 |
| `meaning_ja` | 技術の文脈での意味を 1 つだけ。30 文字以内が目安 |
| `note_ja` | 一般の意味とのずれ、よく組む形（`refer to 〜`）、取り違えやすい語。無ければ `null`。「技術の文脈で意味がずれる語」では必須 |
| `difficulty` | [難しさの付け方](#難しさの付け方) |
| `surface` | `sentence` の中の見出し語の表記（`deprecated`・`falls back`）。カードで強調する範囲になる |
| `sentence` | 例文 1 つ。エンジニアが読む文の形で自作。識別子はインラインコード（バッククォート）で書く |
| `sentence_ja` | 例文の和訳 |
| `source` | 例文の出どころの種類。文法の解説書の下書きと同じ 12 個：`docs`・`api_reference`・`code_comment`・`commit_message`・`pull_request`・`code_review`・`issue`・`error_message`・`log`・`cli`・`changelog`・`chat`。README の文は `docs` に含めた |

`source` は「どんな文書に出てくる文か」の種類で、実在の出典ではありません（例文はすべて自作のため）。

## 下書きの決まり

`validate.py` が検査している決まりです。最後の結果は 7 ファイル・317 語で errors 0 / warnings 0 です。

| 対象 | 決まり |
| --- | --- |
| ファイル | PyYAML で読み込める。`category`・`title_ja`・`description_ja`・`status`・`entries` がそろう。`category` がファイル名と同じ |
| 項目 | 9 つの項目がそろい、知らない項目が無い。`note_ja` 以外は空でない |
| 見出し語 | 小文字で前後の空白が無い（`vocabulary_cards` テーブルの `lemma` カラムの CHECK 制約と同じ）。全ファイルで重複しない。空白・ハイフンを除いて同じになる語（`setup` と `set up`）は警告 |
| 品詞・出どころ・難しさ | 決まった一覧の値 |
| 例文 | 日本語を含まない。文の終わり（`.` `?` `!`）で終わる。バッククォートが閉じている。全ファイルで同じ文が無い。150 文字を超えたら警告 |
| 表記 | `surface` が `sentence` に語として見つかる（`@repo/domain` の `findSurfaceRange` と同じ規則：大文字小文字を区別し、前後が英数字の出現は飛ばす）。最初の出現がインラインコードの中でない。`surface` と `lemma` の語の数・最初の語の形が違えば警告（`ran out of` のような不規則な活用は除く） |
| 和訳・意味・補足 | 日本語を含む |

## M4-3 で DB に入れるときのカラムとの対応

今の単語帳は、カードの中身（語句・1 文・意味）を `attempt_word_lookups` テーブルと `passage_glossary_entries` テーブルから毎回組み立て、`vocabulary_cards` テーブルには復習の状態だけを持ちます。束は本文（`passages` テーブル）に属さないので、束を入れるテーブルを M4-3 で新しく作る想定です（名前と細部は M4-3 の設計で決める）。キーは、そのテーブルと既存のカラムに合わせました。

| YAML | 束のテーブル（案） | 既存のテーブル・カラムとの関係 |
| --- | --- | --- |
| `lemma` | `lemma` カラム（一意） | `vocabulary_cards` テーブルの `lemma` カラムにそのまま入る形（小文字）。`word_audios` テーブルの `lemma` カラム（発音の mp3）も同じ形なので、束の語の発音も今の仕組みで作れる |
| `surface` | `surface` カラム | `passage_glossary_entries` テーブルの `surface` カラムと同じ意味（本文中の表記） |
| `part_of_speech` | `part_of_speech` カラム | `passage_glossary_entries` テーブルの `part_of_speech` カラムと同じ値の集合 |
| `meaning_ja` | `meaning_ja` カラム | `passage_glossary_entries` テーブルの `meaning_ja` カラム（文脈での意味）と同じ扱い |
| `note_ja` | `note_ja` カラム（NULL 可） | `passage_glossary_entries` テーブルの `note_ja` カラムと同じ扱い |
| `sentence` | `sentence` カラム | 新しい。カードの 1 文（API の `sentence.text`）。強調の位置（`highlight_start` / `highlight_end`）は `findSurfaceRange(sentence, surface)` で求まる（validate.py で、必ず見つかることを確かめている） |
| `sentence_ja` | `sentence_ja` カラム | 新しい。今のカードには和訳の欄が無い |
| `source` | `source` カラム | 新しい。カードの「出典」（今は問題のタイトル）の代わりに出す |
| `difficulty` | `difficulty` カラム | 新しい。`PASSAGE_DIFFICULTIES` と同じ 1〜3 |
| ファイルの `category` | `category` カラム | 新しい。一覧の絞り込みや出す順に使うなら持つ |

M4-3 の設計で決めることになる点（下書きの側からは決めない）：

- **API のカードの形**：`GET /api/vocabulary/session` のカードは `passage`（問題の `id` と `title`）が必須で、`meaning_source` は `glossary` / `dictionary` の 2 つ（`WORD_LOOKUP_SOURCES`）。束の語を出すには、`passage` を NULL にできるようにし、`meaning_source` に束を表す値を足す必要がある
- **同じ見出し語の重なり**：`vocabulary_cards` テーブルは `user_id` と `lemma` で一意なので、束の語を問題の本文でも調べると 1 枚のカードになる。そのときどちらの中身を出すか（設計書では「調べた単語・用語集を優先」）
- **`dictionary_entries` テーブルには入れない**：英和辞書（EJDict）の取り込み先で、意味は一般の意味の並び。束の意味は技術の文脈の 1 つだけなので、混ぜると辞書の意味の出どころ（「英和辞書（一般的な意味）」）が崩れる
- **新しい単語を出す順番**：案は「難しさ 1 → 2 → 3、同じ難しさの中は分野を混ぜる」。分野ごとに続けて出すと、同じ種類の語が 10 枚並ぶ

## 後でやること

- オーナーの確認（[review-notes.md](./review-notes.md)）。英語を母語とする人や別のモデルでの見直しをするなら、その後に分野ごとに行う
- M4-3 で束のテーブル・取り込み・API の形を設計し、この YAML を取り込む。`validate.py` の検査は、取り込みのスクリプトのテストに置き換える
- 2 つ目の束を作るなら、今回外した語（略語・カタカナで通じる技術用語の中で意味がずれるもの：`render`・`literal`・`hook` など）から選ぶ
