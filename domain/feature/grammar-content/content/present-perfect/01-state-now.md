---
key: present-perfect.state-now
title: have / has + 過去分詞 ── 今そうなっている
summary: have / has + 過去分詞（現在完了）は、前に起きたことを、今につながるものとして言う。moved・expired のように変化を言う文は、その結果として今そうなっている、と読む。has been + 過去分詞 は受け身の現在完了。already（もう）・just（たった今）・not ... yet（まだ〜ない）が付くと、今の時点で済んだか・まだかがはっきりする。短い形の 's been は has been。
kind: read
minutes: 10
status: draft
examples:
  - id: settings-moved
    source: changelog
    context_ja: リリースノートの「変更」の項目
    en: "The notification settings [[have moved]] to the Account page."
    ja: "通知の設定は、アカウントのページに移った。"
  - id: api-key-revoked
    source: error_message
    en: "Error: This API key [[has been revoked]]. Create a new key in the dashboard."
    ja: "エラー：この API キーは無効にされている。ダッシュボードで新しいキーを作ってください。"
  - id: migration-already-applied
    source: cli
    context_ja: マイグレーションのコマンドの出力
    en: "Migration 0042 [[has already been applied]]. Skipping."
    ja: "マイグレーション 0042 はもう適用されている。飛ばす。"
  - id: just-pushed-fix
    source: chat
    en: "[[I've just pushed]] the fix. Could you pull and try again?"
    ja: "たった今、修正をプッシュしました。pull して、もう一度試してもらえますか。"
  - id: fix-merged-not-released
    source: issue
    context_ja: 不具合の報告への返事
    en: "The fix [[has been merged]] but [[has not yet been released]]."
    ja: "修正はマージされたが、まだリリースされていない。"
figures:
  - id: moved-structure
    kind: sentence_diagram
    sentence: "The notification settings have moved to the Account page."
    segments:
      - { text: "The notification settings", role: subject, label_ja: "主語" }
      - { text: "have", role: auxiliary, label_ja: "今のこと（現在形の have / has）" }
      - { text: "moved", role: past_participle, label_ja: "過去分詞（前に起きたこと）" }
      - { text: "to the Account page", role: modifier, label_ja: "どこへ（今ある所）" }
    caption_ja: "have は現在形で、文が今のことを言っているしるし。過去分詞の moved が、前に起きたこと。合わせて「移った（その結果、今はアカウントのページにある）」。"
exercises:
  - key: sign-in-disabled
    type: choice
    source: error_message
    context_ja: サインインの画面の案内
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Password sign-in has been disabled for this workspace."
    choices:
      - "このワークスペースでは、パスワードでのサインインがこれから無効にされる"
      - "このワークスペースでは、パスワードでのサインインを無効にしている途中だ"
      - "このワークスペースでは、パスワードでのサインインが無効にされていて、今は使えない"
      - "このワークスペースでは、パスワードでのサインインが前に一度無効にされ、今はまた使える"
    answer: 2
    hint_ja: "「have / has + 過去分詞 は『今そうなっている』」の表で、has been + 過去分詞 が今のどんな状態を言うかを確かめる。"
    explanation_ja: "has been disabled は has been + 過去分詞 の受け身の現在完了で、「無効にされた（その結果、今も無効）」。文は今の状態を言っていて、今このワークスペースでは、パスワードでサインインできない。「これから無効にされる」は、has been disabled を will be disabled（6-2）と読んだもの。「無効にしている途中」は、is being disabled（6-2）と読んだもの。「前に一度無効にされ、今はまた使える」は、has been disabled を、済んで終わった過去の出来事とだけ読んだもの。has は現在形で、今もその状態だと言っている。"
    mistake_ja: "「無効にされた」と訳すと、過去に一度あったことで、今は元に戻っていると考えやすい。have / has + 過去分詞 の have / has は現在形で、今その状態にあることを言う。"
  - key: release-notes-not-written
    type: fill_blank
    source: pull_request
    context_ja: リリースの準備の PR の説明
    prompt_ja: "「新しい版にはタグが付いたが、リリースノートはまだ書かれていない。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "The new version has been tagged, but the release notes have not been written ____."
    accepted: ["yet"]
    hint_ja: "「済んだか、まだか」の表で、have not been + 過去分詞 の文に「まだ」を足す形を確かめる。"
    explanation_ja: "have not been written は「書かれていない」。否定の現在完了の文の終わりに yet を置くと「まだ〜ない」で、今の時点でまだ済んでいないことを言う（have not yet been written と、not のすぐ後ろに置いてもよい）。タグは付いた（has been tagged）が、リリースノートはまだなので、リリースはまだできない。already（もう）は済んだことを言う語で、否定の文の「まだ」には使わない。still も「まだ」と訳すが、否定の文ではふつう not の前に置く（still have not been written）ので、文の終わりの空所には入らない。"
    mistake_ja: "「まだ」から still を入れやすい。否定の現在完了の文の終わりで「まだ〜ない」と言うのは yet。still を使うなら not の前に置く。"
  - key: repository-moved
    type: reorder
    source: docs
    context_ja: 古いリポジトリの README の冒頭
    prompt_ja: "「このリポジトリは、別の組織に移されています。」という意味になるように並べ替えてください。"
    tokens: ["moved", "This", "organization.", "has", "another", "repository", "been", "to"]
    answers:
      - ["This", "repository", "has", "been", "moved", "to", "another", "organization."]
    hint_ja: "この節の最初の図の並び（主語 → has / have → 過去分詞 → どこへ）を手がかりにする。移されたのはリポジトリなので、受け身の現在完了（6-2）の形にする。"
    explanation_ja: "移された側の This repository を主語にし、受け身の現在完了 has been moved（移された。今は別の組織にある）を続け、移った先を to another organization で後ろに付ける。現在完了なので、今このリポジトリは別の組織にあり、ここは古い場所。has と been の順は崩せず、been has や moved has been の並びは文にならない。"
    mistake_ja: "和文の「移されています」の「ています」から、is を探したくなる。語に is は無く、has been + 過去分詞 で「移された（今もそうなっている）」を表す。"
  - key: certificate-renewed
    type: choice
    source: chat
    context_ja: 証明書の警告への返事
    prompt_ja: "「証明書は更新されたので、1 時間以内に警告は消えるはずです。」という意味になるように、空所に入るものを選んでください。"
    sentence: "The certificate ____ renewed, so the warning should disappear within an hour."
    choices: ["has been", "has to be", "will be", "was being"]
    answer: 0
    hint_ja: "この節の「気をつけること」で、has been と has to be の違いを確かめる。so の後ろの「警告は消えるはず」も手がかり。"
    explanation_ja: "「更新された（今はもう新しい証明書になっている）」は、受け身の現在完了の has been renewed。今はもう更新が済んでいるので、so の後ろの「警告は消えるはず」につながる。「has to be」は、has to（しなければならない。5 章）+ be + 過去分詞 で「更新されなければならない」になり、まだ更新していない。「will be」は「これから更新される」（6-2）で、和文の「更新された」と合わない。「was being」は「（その時）更新されている途中だった」（6-2 の is being の過去）で、今済んでいるかを言わない。"
    mistake_ja: "has to be と has been は、どちらも has の後ろに be の形が続き、見た目が似ている。has to be は「〜されなければならない」でまだ済んでおらず、has been は「〜された」で今はもう済んでいる。"
---

## have / has + 過去分詞 は「今そうなっている」

6-2 で、`has been deprecated` を「非推奨になった（今もその状態）」と読んだ。has been + 過去分詞 に限らず、**have / has + 過去分詞**（現在完了）は、前に起きたことを、今につながるものとして言う。この節で読むのは、moved・expired・has been revoked のように変化を言う文で、変化の結果として **今そうなっている**、と読む。今までの回数や経験を言う文は 20-2 で読む。

::figure{#moved-structure}

::example{#settings-moved}

設定は前に移り、今はアカウントのページにある。読む人が知りたいのは「今どこにあるか」で、それがこの文の答え。いつ移ったかは書いていない。

| 書かれている形 | 読み方（今の状態） |
| --- | --- |
| `have moved to ...` | 移った（今はそこにある） |
| `has expired` | 期限が切れた（今は使えない） |
| `has changed` | 変わった（今は前と違う） |
| `has been revoked` | 無効にされた（今も無効） |
| `has been removed` | 消された（今は無い） |

::example{#api-key-revoked}

has been + 過去分詞 は、受け身の現在完了（6-2）。キーは無効にされ、今も無効なので、このキーで何度やり直しても通らない。次の文が、今すること（新しいキーを作る）を言っている。

## 済んだか、まだか

現在完了には、already（もう）・just（たった今）・yet（まだ・もう）がよく付く。どれも、今の時点で済んでいるかどうかを言う。

::example{#migration-already-applied}

already は「もう済んでいる」。今の DB にはこのマイグレーションが入っているので、コマンドは 2 回目を流さずに飛ばす。

::example{#just-pushed-fix}

just は「たった今」。プッシュしたばかりなので、相手の手元にはまだ無い。だから pull してと頼んでいる。`I've` は `I have` の短い形。

::example{#fix-merged-not-released}

1 つの文に、2 つの今の状態が書いてある。マージは済んだ（has been merged）が、リリースはまだ（has not yet been released）。今リリースされている版を使う人には、まだ直っていない。

| 書かれている形 | 読み方 |
| --- | --- |
| `has already been applied` | もう適用されている（済んだ） |
| `have just pushed` | たった今プッシュした |
| `has not yet been released` / `has not been released yet` | まだリリースされていない（今もまだ） |
| `Has the fix been deployed yet?` | 修正はもうデプロイされたか |

yet は、否定の文では「まだ」、疑問の文では「もう」。not のすぐ後ろにも、文の終わりにも置く。

:::note{tone="pitfall"}
主語の後ろの短い形の `'s` は、is か has（2-1 の it's）。後ろが been なら has で、`It's been revoked.` は `It has been revoked.`（無効にされた）。また、`has to be` + 過去分詞 は 5 章の have to（しなければならない）の形で、現在完了ではない。`The key has to be rotated.` は「キーを替えなければならない」で、まだ替えていない。
:::
