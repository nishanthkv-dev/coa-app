"""Reusable validator for COA New Pattern (June 2025) JSON question banks.

Usage:
    python validate_bank.py <bank.json> [--against <other1.json> <other2.json> ...]
"""
import argparse
import json
import os
import re
import sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.abspath(__file__))
SCHEMA_PATH = os.path.join(ROOT, "02_question_schema.json")
BLUEPRINT_PATH = os.path.join(ROOT, "01_syllabus_blueprint.json")

REQUIRED_BASE = {
    "id", "unit", "subtopic", "quiz_type", "question_type", "marks",
    "platform_tag", "difficulty", "source_tag", "question_text",
    "correct_answer", "explanation",
}
ALLOWED_OPTIONAL = {
    "quiz_id", "question_number", "statements", "options",
    "match_block_id", "match_pair", "key_status", "source_pdf_answer",
}
ID_RE = re.compile(
    r"^(U[1-7]-(ST[1-5]|EXAM-[12])-[0-9]{3}|PYQ-FEB26-B[1-5]-(MCQ|2S|M|TF)-[0-9]{2}|GOVT-U[1-7]-(MCQ|2S|M|TF)-[0-9]{2}|MOCK-[0-9]{2}-(MCQ|2S|M|TF)-[0-9]{2})$"
)


def norm_text(s: str) -> str:
    s = s.lower().strip()
    s = re.sub(r"[^a-z0-9\s]", "", s)
    s = re.sub(r"\s+", " ", s)
    return s


def stem_signature(q: dict) -> str:
    if q.get("question_type") == "two_statement" and q.get("statements"):
        return norm_text(q["statements"]["I"]) + " || " + norm_text(q["statements"]["II"])
    if q.get("question_type") == "match" and q.get("match_pair"):
        return "match::" + norm_text(q["match_pair"]["left"])
    return norm_text(q.get("question_text", ""))


def load_questions(path: str) -> list:
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    return data["questions"] if isinstance(data, dict) else data


def validate(bank_path: str, against_paths: list) -> int:
    with open(BLUEPRINT_PATH, encoding="utf-8") as f:
        bp = json.load(f)

    valid_subtopics = {st["id"] for u in bp["units"] for st in u["subtopics"]}
    excluded_patterns = [re.compile(p, re.IGNORECASE) for p in bp["excluded_regex_audit_terms"]]

    questions = load_questions(bank_path)
    external_stems = {}
    for ap in against_paths:
        for eq in load_questions(ap):
            external_stems[stem_signature(eq)] = eq.get("id", os.path.basename(ap))

    errors = []
    warnings = []
    seen_ids = set()
    seen_prompts = {}
    quizzes = defaultdict(list)
    subtopic_match_blocks = defaultdict(list)

    try:
        import jsonschema
        with open(SCHEMA_PATH, encoding="utf-8") as sf:
            schema = json.load(sf)
        validator = jsonschema.Draft202012Validator(schema)
        for idx, q in enumerate(questions):
            for err in validator.iter_errors(q):
                errors.append(f"Schema error [{q.get('id', idx)}]: {err.message}")
        used_jsonschema = True
    except ImportError:
        used_jsonschema = False

    for idx, q in enumerate(questions):
        qid = q.get("id", f"<idx:{idx}>")
        missing = REQUIRED_BASE - set(q.keys())
        if missing:
            errors.append(f"{qid}: missing required keys {sorted(missing)}")
        extra = set(q.keys()) - REQUIRED_BASE - ALLOWED_OPTIONAL
        if extra:
            errors.append(f"{qid}: unexpected keys {sorted(extra)}")
        if not ID_RE.match(str(qid)):
            errors.append(f"{qid}: ID does not match schema pattern")
        if qid in seen_ids:
            errors.append(f"{qid}: duplicate ID")
        seen_ids.add(qid)

        if q.get("subtopic") not in valid_subtopics:
            errors.append(f"{qid}: unknown subtopic '{q.get('subtopic')}'")

        qt = q.get("question_type")
        quiz_type = q.get("quiz_type")
        marks = q.get("marks")
        ans = q.get("correct_answer")

        if qt == "two_statement":
            if marks != 2:
                errors.append(f"{qid}: two_statement must have marks=2")
            if quiz_type == "subtopic":
                errors.append(f"{qid}: two_statement forbidden in subtopic quiz!")
            if not q.get("statements") or set(q["statements"].keys()) != {"I", "II"}:
                errors.append(f"{qid}: two_statement must have statements.I and statements.II")
            if ans not in {"a", "b", "c", "d"}:
                errors.append(f"{qid}: invalid two_statement answer '{ans}'")
        elif qt == "mcq":
            if marks != 1:
                errors.append(f"{qid}: mcq must have marks=1")
            if not q.get("options") or set(q["options"].keys()) != {"a", "b", "c", "d"}:
                errors.append(f"{qid}: mcq must have options a,b,c,d")
            if ans not in {"a", "b", "c", "d"}:
                errors.append(f"{qid}: invalid mcq answer '{ans}'")
        elif qt == "true_false":
            if marks != 1:
                errors.append(f"{qid}: true_false must have marks=1")
            if ans not in {"true", "false"}:
                errors.append(f"{qid}: invalid true_false answer '{ans}'")
        elif qt == "match":
            if marks != 1:
                errors.append(f"{qid}: match must have marks=1")
            mp = q.get("match_pair", {})
            if not all(k in mp for k in ("left", "right_key", "right_text")):
                errors.append(f"{qid}: match_pair missing fields")
            if ans != mp.get("right_key"):
                errors.append(f"{qid}: correct_answer '{ans}' != match_pair.right_key '{mp.get('right_key')}'")
            if quiz_type == "subtopic":
                subtopic_match_blocks[q.get("match_block_id", q.get("quiz_id", "?"))].append(q)

        # Excluded legacy terms
        blob = json.dumps(q, ensure_ascii=False)
        for pat in excluded_patterns:
            if pat.search(blob):
                msg = f"{qid}: matched excluded term /{pat.pattern}/"
                if quiz_type == "pyq":
                    warnings.append(msg + " (allowed only if historic PYQ distractor)")
                else:
                    errors.append(msg)

        # Intra-bank duplicate check
        sig = stem_signature(q)
        if sig in seen_prompts:
            if quiz_type == "pyq":
                warnings.append(f"{qid}: duplicate question stem with {seen_prompts[sig]}")
            else:
                errors.append(f"{qid}: duplicate question stem with {seen_prompts[sig]}")
        seen_prompts[sig] = qid

        # Cross-bank duplicate check (e.g. vs Feb 2026 PYQs or govt_model reuse in model_test)
        if sig in external_stems:
            src_id = external_stems[sig]
            if quiz_type == "model_test" and str(q.get("source_tag", "")).startswith("govt_model"):
                warnings.append(f"{qid}: intentional govt_model reuse from {src_id}")
            else:
                warnings.append(f"{qid}: exact normalized stem overlap with external item {src_id}")

        if q.get("quiz_id"):
            quizzes[q["quiz_id"]].append(q)

    # Check subtopic match block rules (must be 5 pairs with unique keys a..e)
    for mbid, mlist in sorted(subtopic_match_blocks.items()):
        mkeys = sorted(x["match_pair"]["right_key"] for x in mlist)
        if len(mlist) != 5 or mkeys != list("abcde"):
            errors.append(f"Subtopic match block {mbid}: expected 5 pairs with keys a..e, got {len(mlist)} {mkeys}")

    # Quiz-level structural checks
    for qid_grp, qlist in sorted(quizzes.items()):
        qtypes = Counter(x["question_type"] for x in qlist)
        total_marks = sum(x["marks"] for x in qlist)
        qtype_set = {x["quiz_type"] for x in qlist}
        if qtype_set & {"unit_exam", "pyq", "model_test"}:
            if (len(qlist) != 40 or total_marks != 50 or
                qtypes["mcq"] != 10 or qtypes["two_statement"] != 10 or
                qtypes["match"] != 10 or qtypes["true_false"] != 10):
                errors.append(f"Quiz {qid_grp}: expected 40 Qs / 50M (10/10/10/10), got {len(qlist)} Qs / {total_marks}M {dict(qtypes)}")
            m_keys = [x["match_pair"]["right_key"] for x in qlist if x["question_type"] == "match"]
            if sorted(m_keys) != list("abcdefghij"):
                errors.append(f"Quiz {qid_grp}: match right_keys must be unique a..j, got {sorted(m_keys)}")
        elif qtype_set == {"govt_model"}:
            if (len(qlist) != 20 or total_marks != 25 or
                qtypes["mcq"] != 5 or qtypes["two_statement"] != 5 or
                qtypes["match"] != 5 or qtypes["true_false"] != 5):
                errors.append(f"Quiz {qid_grp}: expected 20 Qs / 25M (5/5/5/5), got {len(qlist)} Qs / {total_marks}M {dict(qtypes)}")
            m_keys = [x["match_pair"]["right_key"] for x in qlist if x["question_type"] == "match"]
            if sorted(m_keys) != list("abcde"):
                errors.append(f"Quiz {qid_grp}: match right_keys must be unique a..e, got {sorted(m_keys)}")
        elif qtype_set == {"subtopic"}:
            if qtypes["two_statement"] > 0:
                errors.append(f"Quiz {qid_grp}: subtopic quiz contains two_statement!")

    diff_c = Counter(x["difficulty"] for x in questions)
    unit_c = Counter(x["unit"] for x in questions)
    plat_c = Counter(x["platform_tag"] for x in questions)

    print(f"Validated: {bank_path}")
    print(f"  Cross-checked vs    : {len(against_paths)} file(s), {len(external_stems)} stems")
    print(f"  jsonschema lib used : {used_jsonschema}")
    print(f"  Questions / Quizzes : {len(questions)} / {len(quizzes)}")
    print(f"  Total marks         : {sum(x['marks'] for x in questions)}")
    print(f"  Units               : {dict(sorted(unit_c.items()))}")
    print(f"  Difficulty          : {dict(diff_c)} "
          f"({', '.join(f'{k}={v*100/len(questions):.1f}%' for k,v in sorted(diff_c.items()))})")
    print(f"  Platforms           : {dict(plat_c)}")
    print("  Quiz breakdown:")
    for qid_grp, qlist in sorted(quizzes.items()):
        qt_c = Counter(x["question_type"] for x in qlist)
        df_c = Counter(x["difficulty"] for x in qlist)
        print(f"    {qid_grp:12s} | {len(qlist):2d} Qs | {sum(x['marks'] for x in qlist):2d}M | "
              f"types={dict(qt_c)} | diff={dict(df_c)}")
    print(f"  Warnings ({len(warnings)}):")
    for w in warnings:
        print(f"    [WARN] {w}")
    print(f"  Errors ({len(errors)}):")
    for e in errors:
        print(f"    [FAIL] {e}")

    return 1 if errors else 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("bank", help="Path to JSON bank to validate")
    parser.add_argument("--against", nargs="*", default=[], help="Additional JSON banks for duplicate-stem check")
    args = parser.parse_args()
    sys.exit(validate(args.bank, args.against))
