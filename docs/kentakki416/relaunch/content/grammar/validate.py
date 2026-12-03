"""文法の教材の下書きの形を検査する（設計書のファイルの形と、README の「下書きの決まり」）。

使い方: python3 validate.py <このディレクトリのパス> [章のキー ...]（PyYAML が要る）
"""
import re
import sys
from collections import Counter
from pathlib import Path

import yaml

SOURCES = {
    "docs", "api_reference", "code_comment", "commit_message", "pull_request",
    "code_review", "issue", "error_message", "log", "cli", "changelog", "chat",
}
EXERCISE_TYPES = {"choice", "reorder", "fill_blank"}
SECTION_KINDS = {"read", "practice"}
STATUSES = {"draft", "published"}
PLANS = {"free", "pro"}
FIGURE_ROLES = {
    "subject", "verb", "object", "complement", "modifier", "be", "past_participle",
    "agent", "modal", "base_verb", "determiner", "head", "particle", "preposition",
    "connector", "there", "auxiliary", "not",
}
KEY_RE = re.compile(r"^[a-z0-9-]+\.[a-z0-9-]+$")
EX_KEY_RE = re.compile(r"^[a-z0-9-]+$")
ALLOWED_DIRECTIVE_RE = re.compile(r'^(::example\{#[a-z0-9-]+\}|::figure\{#[a-z0-9-]+\}|:::note\{tone="(tip|pitfall)"\}|:::)$')

errors: list[str] = []
warnings: list[str] = []
stats = Counter()


def err(where: str, msg: str) -> None:
    errors.append(f"[ERROR] {where}: {msg}")


def warn(where: str, msg: str) -> None:
    warnings.append(f"[WARN]  {where}: {msg}")


def normalize(s: str) -> str:
    s = s.replace("’", "'").replace("　", " ").strip().lower()
    return re.sub(r"\s+", " ", s)


def check_str(where: str, obj: dict, field: str, required: bool = True) -> str | None:
    v = obj.get(field)
    if v is None:
        if required:
            err(where, f"`{field}` が無い")
        return None
    if not isinstance(v, str) or not v.strip():
        err(where, f"`{field}` が空、または文字列でない")
        return None
    return v


def check_exercise(where: str, ex: dict, seen_keys: set) -> str | None:
    if not isinstance(ex, dict):
        err(where, "設問が mapping でない")
        return None
    key = check_str(where, ex, "key")
    w = f"{where}#{key}"
    if key:
        if not EX_KEY_RE.match(key):
            err(w, "設問のキーの形が違う")
        if key in seen_keys:
            err(w, "設問のキーが重複")
        seen_keys.add(key)
    t = ex.get("type")
    if t not in EXERCISE_TYPES:
        err(w, f"type が不正: {t}")
        return None
    if ex.get("source") not in SOURCES:
        err(w, f"source が不正: {ex.get('source')}")
    check_str(w, ex, "context_ja", required=False)
    check_str(w, ex, "prompt_ja")
    check_str(w, ex, "explanation_ja")
    check_str(w, ex, "mistake_ja")
    allowed = {"key", "type", "source", "context_ja", "prompt_ja", "explanation_ja", "mistake_ja"}
    if t == "choice":
        allowed |= {"sentence", "choices", "answer"}
        s = check_str(w, ex, "sentence")
        ch = ex.get("choices")
        if not isinstance(ch, list) or len(ch) != 4 or not all(isinstance(c, str) and c.strip() for c in ch):
            err(w, "choices は空でない文字列 4 つ")
        elif len({normalize(c) for c in ch}) != 4:
            err(w, "choices に重複がある")
        a = ex.get("answer")
        if not isinstance(a, int) or isinstance(a, bool) or not 0 <= a <= 3:
            err(w, f"answer は 0〜3 の整数: {a}")
        if s and "____" not in s:
            stats["choice_without_blank"] += 1
    elif t == "reorder":
        allowed |= {"tokens", "answers"}
        tokens = ex.get("tokens")
        answers = ex.get("answers")
        if not isinstance(tokens, list) or len(tokens) < 3 or not all(isinstance(x, str) for x in tokens):
            err(w, "tokens は 3 つ以上の文字列")
        elif not isinstance(answers, list) or not answers:
            err(w, "answers が無い")
        else:
            for i, ans in enumerate(answers):
                if Counter(ans) != Counter(tokens):
                    err(w, f"answers[{i}] が tokens の並べ替えになっていない")
            if len({" ".join(a) for a in answers}) != len(answers):
                err(w, "answers に重複")
            if any(tokens == a for a in answers):
                err(w, "tokens の並びが最初から正解になっている")
    elif t == "fill_blank":
        allowed |= {"sentence", "accepted"}
        s = check_str(w, ex, "sentence")
        if s and s.count("____") != 1:
            err(w, "sentence の空所 ____ は 1 つ")
        acc = ex.get("accepted")
        if not isinstance(acc, list) or not acc or not all(isinstance(x, str) and x.strip() for x in acc):
            err(w, "accepted は空でない文字列のリスト")
        elif len({normalize(x) for x in acc}) != len(acc):
            err(w, "accepted がならすと重複する")
    extra = set(ex) - allowed
    if extra:
        err(w, f"知らない項目: {sorted(extra)}")
    stats[f"type_{t}"] += 1
    return t


def check_highlight(where: str, en: str) -> None:
    opens = en.count("[[")
    closes = en.count("]]")
    if opens == 0:
        err(where, "英文に [[...]] が無い")
    if opens != closes:
        err(where, "[[ と ]] の数が合わない")
    if re.search(r"\[\[[^\]]*\[\[", en):
        err(where, "[[ が入れ子")


def check_body(where: str, body: str, example_ids: set, figure_ids: set) -> None:
    used_ex, used_fig = set(), set()
    in_code = False
    note_depth = 0
    for i, line in enumerate(body.splitlines(), 1):
        lw = f"{where}:本文{i}行"
        if line.startswith("```"):
            in_code = not in_code
            continue
        if in_code:
            continue
        stripped = line.strip()
        if stripped.startswith(":"):
            if not ALLOWED_DIRECTIVE_RE.match(stripped):
                err(lw, f"使えない記法: {stripped}")
            m = re.match(r"::example\{#([a-z0-9-]+)\}", stripped)
            if m:
                used_ex.add(m.group(1))
                if m.group(1) not in example_ids:
                    err(lw, f"例文 {m.group(1)} が frontmatter に無い")
            m = re.match(r"::figure\{#([a-z0-9-]+)\}", stripped)
            if m:
                used_fig.add(m.group(1))
                if m.group(1) not in figure_ids:
                    err(lw, f"図 {m.group(1)} が frontmatter に無い")
            if stripped.startswith(":::note"):
                note_depth += 1
            elif stripped == ":::":
                note_depth -= 1
            continue
        if stripped.startswith("#") and not re.match(r"^#{2,3} \S", stripped):
            err(lw, "見出しは ## と ### だけ")
        if stripped.startswith(">"):
            err(lw, "引用（>）は使えない")
        if re.search(r"\]\(", stripped):
            err(lw, "リンクは使えない")
        if re.search(r"<[a-zA-Z/]", stripped.replace("`", "")) and "`" not in stripped:
            err(lw, "HTML のタグらしきものがある")
        no_code = re.sub(r"`[^`]*`", "", stripped)
        no_bold = no_code.replace("**", "")
        if re.search(r"(?<![\w*])\*[^*\s][^*]*\*(?!\*)", no_bold) and not stripped.startswith("- ") and not stripped.startswith("* "):
            err(lw, "斜体（*...*）は使えない")
        if "[[" in no_code:
            err(lw, "本文に [[ ]] は使えない（例文の en だけ）")
    if note_depth != 0:
        err(where, ":::note と ::: の対応が取れていない")
    for unused in example_ids - used_ex:
        err(where, f"例文 {unused} が本文で使われていない")
    for unused in figure_ids - used_fig:
        err(where, f"図 {unused} が本文で使われていない")


def check_section(chapter: str, path: Path, seen_section_keys: set) -> dict | None:
    where = str(path.relative_to(path.parents[1]))
    text = path.read_text(encoding="utf-8")
    m = re.match(r"^---\n(.*?)\n---\n(.*)$", text, re.S)
    if not m:
        err(where, "frontmatter（--- で囲む）が無い")
        return None
    try:
        fm = yaml.safe_load(m.group(1))
    except yaml.YAMLError as e:
        err(where, f"YAML として読めない: {e}")
        return None
    stats["yaml_loaded"] += 1
    body = m.group(2)
    allowed = {"key", "title", "summary", "kind", "minutes", "status", "examples", "figures", "exercises"}
    extra = set(fm) - allowed
    if extra:
        err(where, f"知らない項目: {sorted(extra)}")
    key = check_str(where, fm, "key")
    name = re.sub(r"^\d+-", "", path.stem)
    if key:
        if not KEY_RE.match(key) or len(key) > 100:
            err(where, f"節のキーの形が違う: {key}")
        if key != f"{chapter}.{name}":
            err(where, f"節のキーがファイル名と合わない: {key} != {chapter}.{name}")
        if key in seen_section_keys:
            err(where, "節のキーが重複")
        seen_section_keys.add(key)
    check_str(where, fm, "title")
    check_str(where, fm, "summary")
    if fm.get("kind") not in SECTION_KINDS:
        err(where, f"kind が不正: {fm.get('kind')}")
    if fm.get("status") not in STATUSES:
        err(where, f"status が不正: {fm.get('status')}")
    mins = fm.get("minutes")
    if not isinstance(mins, int) or not 3 <= mins <= 15:
        err(where, f"minutes は 3〜15 の整数: {mins}")

    examples = fm.get("examples") or []
    if not 4 <= len(examples) <= 6:
        err(where, f"例文は 4〜6 個: {len(examples)}")
    ex_ids = set()
    for ex in examples:
        eid = check_str(where, ex, "id")
        w = f"{where}#{eid}"
        if eid in ex_ids:
            err(w, "例文の id が重複")
        ex_ids.add(eid)
        if ex.get("source") not in SOURCES:
            err(w, f"source が不正: {ex.get('source')}")
        en = check_str(w, ex, "en")
        check_str(w, ex, "ja")
        check_str(w, ex, "context_ja", required=False)
        code = check_str(w, ex, "code", required=False)
        if en:
            check_highlight(w, en)
            plain = en.replace("[[", "").replace("]]", "")
            if code and plain not in code:
                warn(w, "code の中に英文がそのまま入っていない")
        extra = set(ex) - {"id", "source", "context_ja", "code", "en", "ja"}
        if extra:
            err(w, f"知らない項目: {sorted(extra)}")
    stats["examples"] += len(examples)

    fig_ids = set()
    for fig in fm.get("figures") or []:
        fid = check_str(where, fig, "id")
        w = f"{where}#{fid}"
        fig_ids.add(fid)
        if fig.get("kind") != "sentence_diagram":
            err(w, "kind は sentence_diagram")
        sentence = check_str(w, fig, "sentence")
        check_str(w, fig, "caption_ja")
        segs = fig.get("segments") or []
        if len(segs) < 2:
            err(w, "segments は 2 つ以上")
        for s in segs:
            if s.get("role") not in FIGURE_ROLES:
                err(w, f"role が不正: {s.get('role')}")
            check_str(w, s, "text")
            check_str(w, s, "label_ja")
        if sentence and segs:
            joined = " ".join(s.get("text", "") for s in segs)
            if joined.rstrip(".") != sentence.rstrip("."):
                err(w, f"segments をつないだ文が sentence と合わない: '{joined}' / '{sentence}'")
        stats["figures"] += 1

    exercises = fm.get("exercises") or []
    min_ex = 4 if fm.get("kind") == "practice" else 3
    if len(exercises) < min_ex:
        err(where, f"確認問題は {min_ex} 問以上: {len(exercises)}")
    seen = set()
    types = {check_exercise(where, ex, seen) for ex in exercises}
    types.discard(None)
    if len(types) < 2:
        err(where, f"確認問題の形式が 1 種類だけ: {types}")
    stats["section_exercises"] += len(exercises)
    stats["sections"] += 1
    check_body(where, body, ex_ids, fig_ids)
    return {"key": key, "types": types, "minutes": mins, "kind": fm.get("kind"), "exercises": len(exercises)}


def check_chapter(root: Path, chapter: str) -> None:
    d = root / chapter
    where = f"{chapter}/_chapter.yaml"
    if not d.is_dir():
        err(chapter, "章のディレクトリが無い")
        return
    try:
        meta = yaml.safe_load((d / "_chapter.yaml").read_text(encoding="utf-8"))
        stats["yaml_loaded"] += 1
    except (OSError, yaml.YAMLError) as e:
        err(where, f"読めない: {e}")
        return
    extra = set(meta) - {"key", "title", "description", "required_plan", "goals_ja", "sections"}
    if extra:
        err(where, f"知らない項目: {sorted(extra)}")
    if meta.get("key") != chapter:
        err(where, "key がディレクトリ名と合わない")
    check_str(where, meta, "title")
    check_str(where, meta, "description")
    if meta.get("required_plan") not in PLANS:
        err(where, "required_plan が不正")
    goals = meta.get("goals_ja") or []
    if not 3 <= len(goals) <= 6:
        err(where, f"goals_ja は 3〜6 個: {len(goals)}")
    sections = meta.get("sections") or []
    if not 3 <= len(sections) <= 5:
        err(where, f"節は 3〜5: {len(sections)}")
    files = sorted(p for p in d.glob("*.md"))
    file_keys = [f"{chapter}.{re.sub(r'^\d+-', '', p.stem)}" for p in files]
    if file_keys != sections:
        err(where, f"sections の順とファイルの順が合わない: {sections} / {file_keys}")
    seen_keys: set = set()
    chapter_types: set = set()
    minutes = 0
    for p in files:
        info = check_section(chapter, p, seen_keys)
        if info:
            chapter_types |= info["types"]
            minutes += info["minutes"] or 0
            stats[f"kind_{info['kind']}"] += 1
    if chapter_types != EXERCISE_TYPES:
        err(where, f"章の確認問題に 3 形式がそろっていない: {chapter_types}")
    # 章末テスト
    tw = f"{chapter}/test.yaml"
    try:
        test = yaml.safe_load((d / "test.yaml").read_text(encoding="utf-8"))
        stats["yaml_loaded"] += 1
    except (OSError, yaml.YAMLError) as e:
        err(tw, f"読めない: {e}")
        return
    extra = set(test) - {"key", "title", "minutes", "status", "exercises"}
    if extra:
        err(tw, f"知らない項目: {sorted(extra)}")
    if test.get("key") != f"{chapter}.test":
        err(tw, "key は {章}.test")
    check_str(tw, test, "title")
    if test.get("status") not in STATUSES:
        err(tw, "status が不正")
    if not isinstance(test.get("minutes"), int):
        err(tw, "minutes が無い")
    exs = test.get("exercises") or []
    if not 8 <= len(exs) <= 10:
        err(tw, f"章末テストは 8〜10 問: {len(exs)}")
    seen: set = set()
    ttypes = {check_exercise(tw, ex, seen) for ex in exs}
    ttypes.discard(None)
    if ttypes != EXERCISE_TYPES:
        err(tw, f"章末テストに 3 形式がそろっていない: {ttypes}")
    stats["test_exercises"] += len(exs)
    stats["chapters"] += 1
    print(f"  {chapter}: 節 {len(files)}、節の合計 {minutes} 分 + テスト {test.get('minutes')} 分、テスト {len(exs)} 問")


def main() -> None:
    root = Path(sys.argv[1])
    only = sys.argv[2:]
    book = yaml.safe_load((root / "_book.yaml").read_text(encoding="utf-8"))
    stats["yaml_loaded"] += 1
    chapters = [c for part in book["parts"] for c in part["chapters"]]
    if len(set(chapters)) != len(chapters):
        err("_book.yaml", "章の重複")
    for c in chapters:
        if only and c not in only:
            continue
        check_chapter(root, c)
    for w in warnings:
        print(w)
    for e in errors:
        print(e)
    print("---")
    for k in sorted(stats):
        print(f"{k}: {stats[k]}")
    print(f"errors: {len(errors)}, warnings: {len(warnings)}")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
