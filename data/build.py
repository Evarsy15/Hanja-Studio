"""Build the private study database and a static web projection."""
import ast
import csv
import hashlib
import json
import sqlite3
import unicodedata
import urllib.request
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "generated"
EXAM = "rycont/hanja-grade-dataset/91a1f49c7f05492f76ce817096b3fb500830f7b9/hanja.csv"
SCHOOL = "hanja1800/hanja1800.github.io/0a6e5134da1079a9679777d56947a266877f9a3b/public/data.json"


def source(path, checksum):
    file = OUT / path.split("/")[-1]
    local = ROOT / "hanja_dataset" / "hanja.csv"
    if path == EXAM and local.exists():
        file = local
    if file.exists():
        content = file.read_bytes()
    else:
        with urllib.request.urlopen("https://raw.githubusercontent.com/" + path, timeout=45) as r:
            content = r.read()
    if hashlib.sha256(content).hexdigest() != checksum:
        raise ValueError(f"Source checksum mismatch: {file}")
    if not file.exists():
        file.write_bytes(content)
    return content.decode("utf-8-sig")


def key(term):
    return unicodedata.normalize("NFC", term)


def build():
    OUT.mkdir(exist_ok=True)
    exam = source(EXAM, "8a54b274540a46332fedb5f947ca9f437a6e4ac83197580b1c844f88f0251715")
    school = source(SCHOOL, "15b0cc773652a3e7abe1a3bd8c19d4f0319e9e41ce20491a8a3e75b032164891")
    levels = {}
    for item in json.loads(school):
        term = key(item["hanja"]).translate(str.maketrans("奬姊絕", "獎姉絶"))
        if levels.setdefault(term, item["edu_level"]) != item["edu_level"]:
            raise ValueError(f"Conflicting school levels for {term}")
    if Counter(levels.values()) != {"중학교": 900, "고등학교": 900}:
        raise ValueError("Incomplete school data")

    samples = json.loads((ROOT / "samples.json").read_text(encoding="utf-8"))
    legacy = {key(c["term"]): c for c in samples if c["category"] == "한자"}
    records = {}
    rows = []
    for item in csv.DictReader(exam.splitlines()):
        term = key(item["hanja"])
        reading = item["main_sound"]
        senses = ast.literal_eval(item["meaning"])
        meanings = next(m for m, sounds in senses if reading in sounds[0])
        old = legacy.get(term, {})
        card = dict(id=old.get("id", f"hanja-{ord(term):x}"), category="한자",
                    term=old.get("term", term), grade=item["level"],
                    reading=reading, meaning=", ".join(meanings))
        if term in levels:
            card["school"] = levels.pop(term)
        records[term] = card
        rows.append((card["id"], term, item["hanja"], reading, card["meaning"],
                     item["level"], card.get("school"), item["radical"],
                     int(item["strokes"]), int(item["total_strokes"]),
                     json.dumps(senses, ensure_ascii=False)))
    if levels or len(records) != 5978 or len(rows) != 5978 or legacy.keys() - records.keys():
        raise ValueError("Incomplete or duplicate character data")

    db = sqlite3.connect(OUT / "hanja.sqlite3")
    try:
        db.executescript("""
            BEGIN;
            DROP TABLE IF EXISTS hanja;
            CREATE TABLE hanja (
                id TEXT PRIMARY KEY, term TEXT UNIQUE NOT NULL, source_term TEXT NOT NULL,
                reading TEXT NOT NULL, meaning TEXT NOT NULL, grade TEXT NOT NULL,
                school TEXT, radical TEXT, strokes INTEGER, total_strokes INTEGER,
                senses TEXT NOT NULL
            );
            CREATE INDEX by_grade ON hanja(grade);
            CREATE INDEX by_school ON hanja(school);
            CREATE INDEX by_reading ON hanja(reading);
        """)
        db.executemany("INSERT INTO hanja VALUES (?,?,?,?,?,?,?,?,?,?,?)", rows)
        db.commit()
    finally:
        db.close()
    cards = [records.pop(key(c["term"])) if c["category"] == "한자" else c for c in samples]
    cards.extend(records.values())
    (OUT / "cards.json").write_text(json.dumps(cards, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    build()
