"""Validate editable contrast cases and inspect the two pinned reference datasets."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def load_cases():
    schema = ROOT.parents[1] / "docs/contracts/v1/schema.json"
    kinds = json.loads(schema.read_text(encoding="utf-8"))["$defs"]["finding"]["properties"]["kind"]["enum"]
    cases = json.loads((ROOT / "cases.json").read_text(encoding="utf-8"))
    if not isinstance(cases, list) or not cases:
        raise ValueError("사례 목록이 비어 있습니다.")
    for i, case in enumerate(cases, 1):
        if not isinstance(case, dict) or set(case) != {"target", "contrast", "kinds", "check"}:
            raise ValueError(f"{i}행 필드 오류")
        chars = [case["target"]]
        if case["contrast"] is not None:
            chars.append(case["contrast"])
        if any(not isinstance(c, str) or len(c) != 1 for c in chars) or len(set(chars)) != len(chars):
            raise ValueError(f"{i}행 비교 문자 오류")
        labels = case["kinds"]
        if not isinstance(labels, list) or not labels or any(k not in kinds for k in labels):
            raise ValueError(f"{i}행 진단 유형 오류")
        if not isinstance(case["check"], str) or not case["check"].strip():
            raise ValueError(f"{i}행 검토 기준 누락")
    return cases


def inspect(chars):
    ids = {}
    with (ROOT / "cjkvi-ids/ids.txt").open(encoding="utf-8") as source:
        for line in source:
            fields = line.rstrip().split("\t")
            if len(fields) >= 3 and fields[1] in chars:
                ids[fields[1]] = fields[2:]

    def records(name):
        with (ROOT / "makemeahanzi" / name).open(encoding="utf-8") as source:
            for line in source:
                row = json.loads(line)
                if row["character"] in chars:
                    yield row["character"], row

    dictionary = dict(records("dictionary.txt"))
    graphics = dict(records("graphics.txt"))
    print("한자\tCJKVI\tMake Me a Hanzi\t획수")
    for c in sorted(chars):
        if c not in ids or c not in dictionary or c not in graphics:
            raise ValueError(f"{c} 기준 자료 누락")
        d, g = dictionary[c], graphics[c]
        n = len(g["medians"])
        if not n or n != len(g["strokes"]) or n != len(d["matches"]):
            raise ValueError(f"{c} 획 자료 개수 불일치")
        print(c, " | ".join(ids[c]), d["decomposition"], n, sep="\t")


if __name__ == "__main__":
    cases = load_cases()
    inspect({c for row in cases for c in (row["target"], row["contrast"]) if c})
    print(f"{len(cases)}건 기준 자료 확인 완료")
