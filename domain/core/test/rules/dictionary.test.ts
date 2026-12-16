import { SHORT_MEANING_MAX_GLOSSES, SHORT_MEANING_MAX_LENGTH, TECH_SHORT_MEANINGS } from "../../src/const/dictionary"
import { generateLookupCandidates, pickFirstEntry, shortenDictionaryMeaning, shortenWordLookupMeaning } from "../../src/rules/dictionary"
import type { DictionaryEntry } from "../../src/types/dictionary"

const FIXED_DATE = new Date("2026-10-12T00:00:00.000Z")

/**
 * 技術の文脈の短い意味の表（TECH_SHORT_MEANINGS）に無い見出し語として、英和辞書の意味 meaningJa の短い意味を返す
 */
const shortenUnlistedMeaning = (meaningJa: string): string => shortenDictionaryMeaning({ headword: "gallery", meaningJa })

/**
 * 見出し語 headword の辞書の項目を作る。意味は「{headword} の意味」
 */
const buildEntry = (id: number, headword: string): DictionaryEntry => ({
  id,
  headword,
  meaningJa: `${headword} の意味`,
  createdAt: FIXED_DATE,
  updatedAt: FIXED_DATE,
})

describe("generateLookupCandidates", () => {
  describe("正常系", () => {
    it.each([
      ["-ies → y（小文字にする。母音で終わる語幹 librari は e を補ったものを先に）", "Libraries", ["libraries", "library", "librarie", "librari"]],
      ["-ed → なし（render は子音 + 母音 + 子音で終わるので e を補ったものを先に）", "rendered", ["rendered", "rendere", "render"]],
      ["-ed → e（語頭の母音 + 子音で終わる us より use を先に）", "used", ["used", "use", "us"]],
      ["-ing → 子音の重なりを 1 つに", "running", ["running", "runn", "runne", "run"]],
      ["-ing → e（cod より code を先に）", "coding", ["coding", "code", "cod"]],
      ["-ing → なし（母音で終わる語幹は補わないものを先に: doe より do）", "doing", ["doing", "do", "doe"]],
      ["-ing → なし（子音が 2 つで終わる語幹は補わないものを先に: singe より sing）", "singing", ["singing", "sing", "singe"]],
      ["-ed → 子音の重なりを 1 つに", "stopped", ["stopped", "stopp", "stoppe", "stop"]],
      ["-ed → e（母音で終わる語幹は e を補ったものを先に: ti より tie）", "tied", ["tied", "tie", "ti"]],
      ["-ied → y", "applied", ["applied", "apply", "applie", "appli"]],
      ["-es → なし・e（-s を外したもの）", "codes", ["codes", "code", "cod"]],
      ["-es → なし（-ss の語は -es を外したものを先に）", "passes", ["passes", "pass", "passe"]],
      ["-es → なし（x で終わる語幹は -es を外したものを先に）", "boxes", ["boxes", "box", "boxe"]],
      ["-es → なし（ch で終わる語幹）", "watches", ["watches", "watch", "watche"]],
      ["-es → なし（o で終わる語幹）", "goes", ["goes", "go", "goe"]],
      ["-es → e（s・x・z・ch・sh・o 以外で終わる語幹は e を補ったものを先に: rout より route）", "routes", ["routes", "route", "rout"]],
      ["-es → e（母音で終わる語幹: se より see）", "sees", ["sees", "see", "se"]],
      ["-s → なし", "effects", ["effects", "effect"]],
      ["-ss は -s を外さない", "class", ["class"]],
      ["-er → 子音の重なりを 1 つに", "bigger", ["bigger", "bigg", "bigge", "big"]],
      ["-er → e（母音で終わる語幹は e を補ったものを先に）", "freer", ["freer", "free", "fre"]],
      ["-ers → -s を外した形に語尾の規則を当てた候補を最後に", "browsers", ["browsers", "browser", "brows", "browse"]],
      ["-ers → -s を外した形の -ier → y", "identifiers", ["identifiers", "identifier", "identify", "identifie", "identifi"]],
      ["-ier → y", "happier", ["happier", "happy", "happie", "happi"]],
      ["-iest → y", "easiest", ["easiest", "easy", "easie", "easi"]],
      ["-est → e", "latest", ["latest", "late", "lat"]],
      ["不規則変化（過去形）", "went", ["went", "go"]],
      ["不規則変化（複数形）", "children", ["children", "child"]],
      ["不規則変化（比較級）の後に語尾の規則", "better", ["better", "good", "bett", "bette", "bet"]],
      ["不規則変化 → 語尾の規則の順（is は -s を外すと 1 文字なので作らない）", "is", ["is", "be"]],
      ["PREFERRED_WORD_FORM_BASES の原形を見出し語そのままより先に（語尾の規則では rout と route を決められない）", "routing", ["route", "routing", "rout"]],
      ["PREFERRED_WORD_FORM_BASES の原形を見出し語そのままより先に（変化形が略語の見出し語）", "uses", ["use", "uses", "us"]],
      ["末尾の 's を除く", "React's", ["react"]],
      ["’ は ' として扱う", "React’s", ["react"]],
      ["末尾の ' を除く（-ers なので -s を外した形の候補も最後に付く）", "users'", ["users", "user", "use", "us"]],
      ["語の途中の ' は残す", "don't", ["don't"]],
      ["Object.prototype のキーは不規則変化として拾わない", "constructor", ["constructor"]],
      ["語尾の規則に当てはまらなければ見出し語だけ", "xyzzy", ["xyzzy"]],
    ])("%s: %s", (_label, word, expected) => {
      expect(generateLookupCandidates(word)).toEqual(expected)
    })

    it("ハイフンつきの語は、全体の候補の後に各部分の候補を前から並べる（接頭辞の部分は除く）", () => {
      expect(generateLookupCandidates("re-render")).toEqual(["re-render", "re-rend", "re-rende", "render", "rend", "rende"])
      expect(generateLookupCandidates("third-party")).toEqual(expect.arrayContaining(["third-party", "third", "party"]))
    })

    it("ハイフンつきの語の部分にも語尾の規則を使う", () => {
      expect(generateLookupCandidates("re-running")).toEqual([
        "re-running",
        "re-runn",
        "re-runne",
        "re-run",
        "running",
        "runn",
        "runne",
        "run",
      ])
    })

    it("候補に重複が無い（同じ部分が 2 回出ても 1 つ）", () => {
      const candidates = generateLookupCandidates("run-run")

      expect(candidates).toEqual(["run-run", "run"])
      expect(new Set(candidates).size).toBe(candidates.length)
    })

    it("空の部分（末尾のハイフン）と接頭辞だけの部分は捨てる", () => {
      expect(generateLookupCandidates("re-")).toEqual(["re-"])
      expect(generateLookupCandidates("api-")).toEqual(["api-", "api"])
    })
  })
})

describe("pickFirstEntry", () => {
  describe("正常系", () => {
    it("候補の順で最初に見つかった項目を返す（項目の並びには依らない）", () => {
      const entries = [buildEntry(1, "run"), buildEntry(2, "runne"), buildEntry(3, "rune")]

      expect(pickFirstEntry(["running", "runn", "runne", "run"], entries)).toEqual(buildEntry(2, "runne"))
    })

    it.each([
      ["Libraries", "library"],
      ["rendered", "render"],
      ["used", "use"],
      ["running", "run"],
      ["went", "go"],
      ["React's", "react"],
      ["coding", "code"],
      ["doing", "do"],
      ["singing", "sing"],
      ["notes", "note"],
      ["re-render", "render"],
    ])("紛らわしい語（us・cod・doe・singe・not・re 以外）を含む辞書でも %s は %s を引く", (word, expected) => {
      const headwords = ["library", "render", "us", "use", "run", "go", "react", "cod", "code", "do", "doe", "sing", "singe", "not", "note"]
      const entries = headwords.map((headword, index) => buildEntry(index + 1, headword))

      expect(pickFirstEntry(generateLookupCandidates(word), entries)?.headword).toBe(expected)
    })

    it.each([
      ["routes", "route"],
      ["routing", "route"],
      ["router", "route"],
      ["routed", "route"],
      ["Routing", "route"],
      ["uses", "use"],
      ["sees", "see"],
      ["tied", "tie"],
      ["ranges", "range"],
      ["links", "link"],
      ["seconds", "second"],
      ["routers", "route"],
      ["browsers", "browse"],
    ])("別の語の見出し語（rout・略語の uses・se・ti・rang・links・seconds）を含む辞書でも %s は %s を引く", (word, expected) => {
      const headwords = ["rout", "route", "uses", "us", "use", "se", "see", "ti", "tie", "rang", "range", "links", "link", "seconds", "second", "browse"]
      const entries = headwords.map((headword, index) => buildEntry(index + 1, headword))

      expect(pickFirstEntry(generateLookupCandidates(word), entries)?.headword).toBe(expected)
    })

    it("PREFERRED_WORD_FORM_BASES の語でも、原形が辞書に無ければ見出し語そのままを引く", () => {
      expect(pickFirstEntry(generateLookupCandidates("uses"), [buildEntry(1, "uses")])?.headword).toBe("uses")
    })
  })

  describe("異常系", () => {
    it("どの候補も無ければ null を返す", () => {
      expect(pickFirstEntry(["xyzzy"], [buildEntry(1, "run")])).toBeNull()
      expect(pickFirstEntry(["run"], [])).toBeNull()
    })
  })
})

describe("shortenDictionaryMeaning", () => {
  describe("正常系", () => {
    it("記号を外し、最初の 3 つの語義から最初の訳語を 1 つずつ「、」でつなげる（EJDict-hand の gallery）", () => {
      const gallery = [
        "『回廊』,歩廊",
        "(広間などの上部に突き出た)『さじき』,(特に)(劇場の)天井さじき;(議場などの)傍聴席",
        "《the ~》《集合的に》天井さじきの見物人,大向こう",
        "画廊,美術品陳列場(室)",
        "《集合的に》(ゴルフ試合などの)見物人;(国会などの)傍聴人",
        "(鉱山の)坑道",
      ].join(" / ")

      expect(shortenUnlistedMeaning(gallery)).toBe("回廊、さじき、天井さじきの見物人")
    })

    it.each([
      ["『』は記号だけを外す", "『環境』", "環境"],
      ["《》は中身ごと外す", "《米》《話》『休暇』", "休暇"],
      ["() は中身ごと外す（入れ子も）", "(…の(すぐれた))成果(業績)", "成果"],
      ["[] は中身ごと外す", "産出[高]", "産出"],
      ["{} は中身ごと外す", "{名}感情", "感情"],
      ["【】は中身ごと外す", "【コンピュータ】競合", "競合"],
      ["〈U〉〈C〉 のような英字だけの〈〉は中身ごと外す", "〈U〉〈C〉『価値』", "価値"],
      ["主語の〈〉（が で終わる）は中身ごと外す", "〈機械などが〉『機能を果たす』", "機能を果たす"],
      ["後ろに助詞が続く〈〉は目的語として「…」にする", "〈部隊など〉を配置する", "…を配置する"],
      ["中身が を・に で終わる〈〉は「…を」「…に」にする", "〈計画などを〉中止する / 〈人〉に頼む", "…を中止する、…に頼む"],
      ["後ろに助詞が続かない〈〉は記号として外す", "〈略〉ヘルツ", "ヘルツ"],
      ["語義の中の訳語は , ; 、 で区切り、最初の 1 つを取る", "近づく,接近する / 例;実例 / 場合、事情", "近づく、例、場合"],
      ["訳語の前後の空白を除き、中の空白は 1 つにする", "  存在  する (existence); もの", "存在 する"],
      ["続く「…」は 1 つにまとめる", "…〈人〉を説得する", "…を説得する"],
      ["「…」だけの訳語は飛ばし、同じ語義の次の訳語を取る", "…,やつ", "やつ"],
    ])("%s", (_label, meaningJa, expected) => {
      expect(shortenUnlistedMeaning(meaningJa)).toBe(expected)
    })

    it("語義が 3 つ以下なら全部の語義の訳語を並べる", () => {
      expect(shortenUnlistedMeaning("『例』,実例 / 場合")).toBe("例、場合")
    })

    it("4 つ目からの訳語は入れない（境界値）", () => {
      expect(shortenUnlistedMeaning("枝 / 支流 / 支店 / 部門")).toBe("枝、支流、支店")
    })

    it("同じ訳語は 1 つにし、数えずに次の語義の訳語を入れる", () => {
      expect(shortenUnlistedMeaning("『近づく』 / 〈時が〉『近づく』 / 接近 / 入り口")).toBe("近づく、接近、入り口")
    })

    it("記号と注記を外すと訳語が残らない語義は飛ばす", () => {
      expect(shortenUnlistedMeaning("《the ~》 / 〈C〉(鉱山の)坑道 / 画廊")).toBe("坑道、画廊")
    })

    it("記号しか無い語義（〈他〉だけ）は飛ばす（EJDict-hand の decay）", () => {
      expect(shortenUnlistedMeaning("『腐る』,朽ちる / 〈他〉 / …を『腐らせる』")).toBe("腐る、…を腐らせる")
    })

    it.each([
      ["cat", "clear air turbulence晴天乱流 / 『猫』;(ライオン,トラ,ヒョウなどの)ネコ科の動物", "猫"],
      ["scientist", "Christian Science Churchの正式名 / 『科学者』,自然科学者", "科学者"],
      ["in", "Indiana / indiumの化学記号 / 《位置》『…の中に』 / 《時間》…において", "…の中に、…において"],
    ])("英語で始まる略語・記号の訳語は、ほかに訳語があれば使わない（EJDict-hand の %s）", (headword, meaningJa, expected) => {
      expect(shortenDictionaryMeaning({ headword, meaningJa })).toBe(expected)
    })

    it("変化形の案内（speakの過去）は英語で始まっても使う（EJDict-hand の spoke）", () => {
      expect(shortenUnlistedMeaning("speakの過去 / (車輪の)輻(や),スポーク / 輪止め / (はしごの)段")).toBe("speakの過去、輻、輪止め")
    })

    it("英字 1 文字で始まる訳語（A型フレーム）は略語とみなさない", () => {
      expect(shortenUnlistedMeaning("A型フレーム / 枠組み")).toBe("A型フレーム、枠組み")
    })

    it("英語で始まる訳語しか無ければ、それを使う", () => {
      expect(shortenUnlistedMeaning("Canada; Canadian / Mississippi")).toBe("Canada、Mississippi")
    })

    it("つなげると 20 文字を超える訳語からは入れない（ちょうど 20 文字まで入れる。境界値）", () => {
      expect(shortenUnlistedMeaning("あいうえおかきくけこ / さしすせそたちつて / な")).toBe("あいうえおかきくけこ、さしすせそたちつて")
      expect(shortenUnlistedMeaning("あいうえおかきくけこ / さしすせそたちつてと / な")).toBe("あいうえおかきくけこ")
    })

    it("入らない訳語の後に短い訳語があっても、語義の順を飛ばして入れない", () => {
      expect(shortenUnlistedMeaning("走る / 急いで出かけて用事を尋ねて回る必要がある / 逃げる")).toBe("走る")
    })

    it.each([
      ["switch", "(特にむち打ち用の)『しなやかな小枝』(棒) / (しなやかな小枝・棒などで)むち打つこと / (…における)『変更』《+in+名》", "切り替える、スイッチ"],
      ["hatch", "〈ひな・卵〉を『かえす』,ふ化する / 〈陰謀・計画など〉を企てる,たくらむ / 〈ひな・卵が〉『かえる』《+『out』》", "抜け道、ハッチ"],
      ["commit", "〈罪・過失など〉を『犯す』,〈よくない事〉を行う / (…に)…を『委託する』,ゆだねる《+『名』+『to』+『名』》", "コミットする、確定する、約束する"],
      ["queue", "(昔男性が後頭部から編んで下げた)弁髪 / 《おもに英》(順番を待っている人・乗り物の)列", "キュー、待ち行列、列に並べる"],
      ["hash", "〈U〉〈C〉刻み肉料理,ハヤシ料理 / 《a~》寄せ集め,ごた混ぜ / 〈C〉(古い作品などの)焼き直し", "ハッシュ値、ハッシュ化する、#記号"],
      ["file", "やすり / …にやすりをかける;…をやすりで切る(削り取る) / 『ファイル』(書類・手紙などを整理保存する紙ばさみ・書類とじ・整理用引き出しなど)", "ファイル、起票する、提出する"],
      ["code", "『法典』 / (社会・階級・団体などを支配する)『規約』,おきて,慣例 / 『信号法』;暗号", "コード、プログラム、符号"],
      ["doc", "=doctor", "ドキュメント、文書"],
    ])("見出し語が技術の文脈の短い意味の表にあれば、辞書の意味によらず表の訳を返す（EJDict-hand の %s）", (headword, meaningJa, expected) => {
      expect(shortenDictionaryMeaning({ headword, meaningJa })).toBe(expected)
    })
  })

  describe("異常系", () => {
    it("最初の訳語だけで 20 文字を超えるなら、末尾を「…」にして 20 文字に切る（境界値）", () => {
      expect(shortenUnlistedMeaning("あいうえおかきくけこさしすせそたちつてと / 枝")).toBe("あいうえおかきくけこさしすせそたちつてと")
      expect(shortenUnlistedMeaning("あいうえおかきくけこさしすせそたちつてとな / 枝")).toBe("あいうえおかきくけこさしすせそたちつて…")
    })

    it("どの語義にも訳語が残らなければ、元の全文を前後の空白を除いて返す（20 文字を超えれば切る）", () => {
      expect(shortenUnlistedMeaning(" 《俗》 ")).toBe("《俗》")
      expect(shortenUnlistedMeaning("《まれ》《古》《話》《俗》《詩》《米》《英》《略》 / 《集合的に》")).toBe("《まれ》《古》《話》《俗》《詩》《米》…")
    })

    it("空の文字列は空の文字列を返す", () => {
      expect(shortenUnlistedMeaning("")).toBe("")
    })

    it("Object.prototype のキー（constructor）の見出し語は表に無い語として辞書の意味を短くする", () => {
      expect(shortenDictionaryMeaning({ headword: "constructor", meaningJa: "建設者,建設者" })).toBe("建設者")
    })
  })
})

describe("TECH_SHORT_MEANINGS", () => {
  describe("正常系", () => {
    it.each(Object.entries(TECH_SHORT_MEANINGS))("%s の見出し語は小文字で前後に空白が無い", (headword) => {
      expect(headword).toBe(headword.trim().toLowerCase())
      expect(headword).not.toBe("")
    })

    it.each(Object.entries(TECH_SHORT_MEANINGS))("%s の訳は SHORT_MEANING_MAX_LENGTH 文字以内で、空でない訳語が SHORT_MEANING_MAX_GLOSSES 個まで、辞書の記号が無い", (_headword, meaningJa) => {
      expect(meaningJa.length).toBeLessThanOrEqual(SHORT_MEANING_MAX_LENGTH)
      const glosses = meaningJa.split("、")
      expect(glosses.length).toBeLessThanOrEqual(SHORT_MEANING_MAX_GLOSSES)
      expect(glosses.every((gloss) => gloss.trim() === gloss && gloss.length > 0)).toBe(true)
      expect(meaningJa).not.toMatch(/[『』《》〈〉]/)
    })
  })
})

describe("shortenWordLookupMeaning", () => {
  describe("正常系", () => {
    it("英和辞書の意味は短い意味にする", () => {
      expect(shortenWordLookupMeaning({ lemma: "effect", meaningJa: "『結果』,結末 / 効果", source: "dictionary" })).toBe("結果、効果")
    })

    it("英和辞書の見出し語が技術の文脈の短い意味の表にあれば、表の訳を返す", () => {
      expect(shortenWordLookupMeaning({ lemma: "switch", meaningJa: "『しなやかな小枝』 / むち打つこと", source: "dictionary" })).toBe("切り替える、スイッチ")
    })

    it("用語集の意味は記号や「、」があってもそのまま返す（見出し語が表にあっても使わない）", () => {
      expect(shortenWordLookupMeaning({ lemma: "switch", meaningJa: "（解決策として）〜を使おうとする、手を伸ばす", source: "glossary" })).toBe(
        "（解決策として）〜を使おうとする、手を伸ばす",
      )
    })
  })

  describe("異常系", () => {
    it.each([["dictionary"], ["glossary"]] as const)("%s の意味が無ければ null を返す", (source) => {
      expect(shortenWordLookupMeaning({ lemma: "switch", meaningJa: null, source })).toBeNull()
    })
  })
})
