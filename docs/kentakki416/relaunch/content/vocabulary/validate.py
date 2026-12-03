"""単語の最初の束の下書きの形を検査する（README の「ファイルの形」と「下書きの決まり」）。

使い方: python3 validate.py <このディレクトリのパス> [分野のキー ...]（PyYAML が要る）
"""
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

import yaml

ENTRY_KEYS = {
    "lemma", "part_of_speech", "meaning_ja", "note_ja", "difficulty",
    "surface", "sentence", "sentence_ja", "source",
}
FILE_KEYS = {"category", "title_ja", "description_ja", "status", "entries"}
# 問題の生成の用語集（cron の GENERATE_QUESTIONS_SYSTEM_PROMPT）と同じ値
PARTS_OF_SPEECH = {"名詞", "動詞", "形容詞", "副詞", "前置詞", "接続詞", "句動詞", "熟語"}
# 文法の下書き（content/grammar/validate.py）と同じ値
SOURCES = {
    "docs", "api_reference", "code_comment", "commit_message", "pull_request",
    "code_review", "issue", "error_message", "log", "cli", "changelog", "chat",
}
STATUSES = {"draft", "published"}
DIFFICULTIES = {1, 2, 3}
NOTE_REQUIRED_CATEGORIES = {"shifted-meanings"}

FILE_NAME_RE = re.compile(r"^\d{2}-([a-z0-9-]+)\.yaml$")
LEMMA_RE = re.compile(r"^[a-z0-9][a-z0-9 .'-]*[a-z0-9.]$")
JAPANESE_RE = re.compile(r"[぀-ヿ㐀-鿿]")
ALNUM_RE = re.compile(r"[A-Za-z0-9]")
SENTENCE_END_RE = re.compile(r"[.?!][)\"'`]?$")

# surface と lemma の最初の語の形が違っても警告しない不規則な活用（過去形・過去分詞 → 原形）
IRREGULAR_FORMS = {
    "ran": "run", "went": "go", "gone": "go", "spun": "spin", "tore": "tear", "torn": "tear",
    "fell": "fall", "fallen": "fall", "broke": "break", "broken": "break", "held": "hold",
    "left": "leave", "took": "take", "taken": "take", "kept": "keep", "got": "get",
    "came": "come", "began": "begin", "begun": "begin", "built": "build", "made": "make",
}

MEANING_WARN_LENGTH = 30
SENTENCE_WARN_LENGTH = 150

errors: list[str] = []
warnings: list[str] = []


def err(where: str, msg: str) -> None:
    errors.append(f"[ERROR] {where}: {msg}")


def warn(where: str, msg: str) -> None:
    warnings.append(f"[WARN]  {where}: {msg}")


def is_alnum_at(text: str, index: int) -> bool:
    return 0 <= index < len(text) and ALNUM_RE.match(text[index]) is not None


def find_surface(text: str, surface: str) -> int:
    """@repo/domain の findSurfaceRange と同じ規則（大文字小文字を区別し、前後が英数字の出現は飛ばす）で最初の位置を返す。無ければ -1"""
    start = text.find(surface)
    while start != -1:
        end = start + len(surface)
        if not is_alnum_at(text, start - 1) and not is_alnum_at(text, end):
            return start
        start = text.find(surface, start + 1)
    return -1


def check_text(where: str, entry: dict, field: str) -> str | None:
    value = entry.get(field)
    if not isinstance(value, str) or not value.strip():
        err(where, f"`{field}` が空、または文字列でない")
        return None
    if value != value.strip():
        err(where, f"`{field}` の前後に空白がある")
    return value


def check_entry(where: str, entry: dict, category: str) -> None:
    keys = set(entry)
    for missing in sorted(ENTRY_KEYS - keys):
        err(where, f"`{missing}` が無い")
    for extra in sorted(keys - ENTRY_KEYS):
        err(where, f"知らない項目 `{extra}`")

    lemma = check_text(where, entry, "lemma")
    if lemma is not None:
        if lemma != lemma.lower():
            err(where, "lemma が小文字でない（vocabulary_cards テーブルの lemma カラムの CHECK 制約に合わない）")
        if "  " in lemma or not LEMMA_RE.match(lemma):
            err(where, f"lemma に使えない文字か連続した空白がある: {lemma!r}")

    pos = entry.get("part_of_speech")
    if pos not in PARTS_OF_SPEECH:
        err(where, f"part_of_speech が一覧に無い: {pos!r}")

    meaning = check_text(where, entry, "meaning_ja")
    if meaning is not None:
        if not JAPANESE_RE.search(meaning):
            err(where, "meaning_ja に日本語が無い")
        if len(meaning) > MEANING_WARN_LENGTH:
            warn(where, f"meaning_ja が長い（{len(meaning)} 文字。カードの裏で大きく出すので {MEANING_WARN_LENGTH} 文字以内が目安）")

    if "note_ja" in entry:
        note = entry["note_ja"]
        if note is None:
            if category in NOTE_REQUIRED_CATEGORIES:
                err(where, f"{category} の語は note_ja（一般の意味とのずれ）が要る")
        elif not isinstance(note, str) or not note.strip():
            err(where, "note_ja は null か、空でない文字列にする")
        elif not JAPANESE_RE.search(note):
            err(where, "note_ja に日本語が無い")

    difficulty = entry.get("difficulty")
    if isinstance(difficulty, bool) or difficulty not in DIFFICULTIES:
        err(where, f"difficulty は 1 / 2 / 3: {difficulty!r}")

    source = entry.get("source")
    if source not in SOURCES:
        err(where, f"source が一覧に無い: {source!r}")

    sentence = check_text(where, entry, "sentence")
    if sentence is not None:
        if JAPANESE_RE.search(sentence):
            err(where, "sentence に日本語が入っている")
        if sentence.count("`") % 2:
            err(where, "sentence のバッククォートが閉じていない")
        if not SENTENCE_END_RE.search(sentence):
            err(where, "sentence が文の終わり（. ? !）で終わっていない")
        if len(sentence) > SENTENCE_WARN_LENGTH:
            warn(where, f"sentence が長い（{len(sentence)} 文字。カードの裏では 2 行までを目安にする）")

    sentence_ja = check_text(where, entry, "sentence_ja")
    if sentence_ja is not None:
        if not JAPANESE_RE.search(sentence_ja):
            err(where, "sentence_ja に日本語が無い")
        if sentence_ja.count("`") % 2:
            err(where, "sentence_ja のバッククォートが閉じていない")

    surface = check_text(where, entry, "surface")
    if surface is not None and sentence is not None:
        start = find_surface(sentence, surface)
        if start == -1:
            err(where, f"surface {surface!r} が sentence に語として見つからない（大文字小文字も区別する）")
        elif sentence[:start].count("`") % 2:
            err(where, f"surface {surface!r} の最初の出現がインラインコードの中にある")
    if surface is not None and lemma is not None:
        surface_words = surface.lower().split()
        lemma_words = lemma.split()
        if len(surface_words) != len(lemma_words):
            warn(where, f"surface {surface!r} と lemma {lemma!r} の語の数が違う（不規則な形なら問題ない）")
        elif (
            not surface_words[0].startswith(lemma_words[0][:3])
            and IRREGULAR_FORMS.get(surface_words[0]) != lemma_words[0]
        ):
            warn(where, f"surface {surface!r} の最初の語が lemma {lemma!r} と違う形（不規則な活用なら問題ない）")


def check_file(path: Path, seen_lemmas: dict, seen_sentences: dict, folded_lemmas: dict, stats: dict) -> None:
    where = path.name
    match = FILE_NAME_RE.match(path.name)
    if not match:
        err(where, "ファイル名は `{2 桁の番号}-{分野のキー}.yaml`")
        return
    try:
        data = yaml.safe_load(path.read_text(encoding="utf-8"))
    except yaml.YAMLError as e:
        err(where, f"YAML として読み込めない: {e}")
        return
    if not isinstance(data, dict):
        err(where, "最上位がマップでない")
        return
    for missing in sorted(FILE_KEYS - set(data)):
        err(where, f"`{missing}` が無い")
    for extra in sorted(set(data) - FILE_KEYS):
        err(where, f"知らない項目 `{extra}`")
    category = data.get("category")
    if category != match.group(1):
        err(where, f"category {category!r} がファイル名の分野のキー {match.group(1)!r} と違う")
    for field in ("title_ja", "description_ja"):
        if not isinstance(data.get(field), str) or not data[field].strip():
            err(where, f"`{field}` が空、または文字列でない")
    if data.get("status") not in STATUSES:
        err(where, f"status は draft / published: {data.get('status')!r}")
    entries = data.get("entries")
    if not isinstance(entries, list) or not entries:
        err(where, "entries が空、またはリストでない")
        return

    for index, entry in enumerate(entries):
        lemma = entry.get("lemma") if isinstance(entry, dict) else None
        entry_where = f"{where}#{index}({lemma})"
        if not isinstance(entry, dict):
            err(entry_where, "項目がマップでない")
            continue
        check_entry(entry_where, entry, category)
        if isinstance(lemma, str):
            if lemma in seen_lemmas:
                err(entry_where, f"lemma が {seen_lemmas[lemma]} と重複している")
            else:
                seen_lemmas[lemma] = entry_where
            folded = re.sub(r"[^a-z0-9]", "", lemma)
            folded_lemmas[folded].append(entry_where)
        sentence = entry.get("sentence")
        if isinstance(sentence, str):
            key = re.sub(r"\s+", " ", sentence.strip().lower())
            if key in seen_sentences:
                err(entry_where, f"sentence が {seen_sentences[key]} と同じ")
            else:
                seen_sentences[key] = entry_where
        stats["category"][category] += 1
        stats["part_of_speech"][entry.get("part_of_speech")] += 1
        stats["difficulty"][entry.get("difficulty")] += 1
        stats["source"][entry.get("source")] += 1
        if entry.get("note_ja") is not None:
            stats["note"]["note_ja あり"] += 1


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    root = Path(sys.argv[1])
    only = set(sys.argv[2:])
    files = sorted(root.glob("*.yaml"))
    if not files:
        print(f"{root} に YAML が無い")
        return 2

    seen_lemmas: dict = {}
    seen_sentences: dict = {}
    folded_lemmas: dict = defaultdict(list)
    stats: dict = defaultdict(Counter)
    # 重複は分野をまたいで見るので、分野を絞っても全ファイルを読む。表示だけ絞る
    for path in files:
        check_file(path, seen_lemmas, seen_sentences, folded_lemmas, stats)
    for folded, wheres in folded_lemmas.items():
        if len(wheres) > 1:
            warn(", ".join(wheres), "空白・ハイフン・記号を除くと同じ見出し語（setup と set up のように別の語なら問題ない）")

    def is_shown(message: str) -> bool:
        return not only or any(f"-{key}.yaml" in message for key in only)

    shown_errors = [m for m in errors if is_shown(m)]
    shown_warnings = [m for m in warnings if is_shown(m)]
    for message in shown_errors + shown_warnings:
        print(message)

    print()
    print(f"files: {len(files)}  entries: {sum(stats['category'].values())}")
    for name in ("category", "part_of_speech", "difficulty", "source", "note"):
        counts = ", ".join(f"{key}={value}" for key, value in sorted(stats[name].items(), key=lambda kv: str(kv[0])))
        print(f"  {name}: {counts}")
    print(f"errors: {len(shown_errors)}  warnings: {len(shown_warnings)}")
    return 1 if shown_errors else 0


if __name__ == "__main__":
    sys.exit(main())
