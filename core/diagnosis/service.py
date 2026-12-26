"""Transport-independent v1 entry point. There is no recognition model yet."""

import json
import math
import unicodedata
from pathlib import Path

from jsonschema import Draft202012Validator

SCHEMA = json.loads(
    (Path(__file__).resolve().parents[2] / "docs/contracts/v1/schema.json").read_text(
        encoding="utf-8"
    )
)
VALIDATORS = {
    name: Draft202012Validator({"$defs": SCHEMA["$defs"], "$ref": f"#/$defs/{name}"})
    for name in ("request", "response", "error")
}


class DiagnosisError(Exception):
    def __init__(self, code):
        self.code = code
        super().__init__(code)


def validate_request(data):
    if isinstance(data, dict) and "version" in data and data["version"] != "1.0":
        raise DiagnosisError("VERSION_MISMATCH")
    if not VALIDATORS["request"].is_valid(data):
        raise DiagnosisError("INVALID_INPUT")
    target = data["target"]
    if len(target) != 1 or not unicodedata.name(target, "").startswith(
        ("CJK UNIFIED IDEOGRAPH", "CJK COMPATIBILITY IDEOGRAPH")
    ):
        raise DiagnosisError("UNSUPPORTED_TARGET")
    width, height = data["canvas"]["width"], data["canvas"]["height"]
    seen = set()
    last = None
    for stroke in data["strokes"]:
        if stroke["id"] in seen:
            raise DiagnosisError("INVALID_INPUT")
        seen.add(stroke["id"])
        for p in stroke["points"]:
            t = p["tMs"]
            if (
                any(
                    isinstance(n, float) and not math.isfinite(n)
                    for n in (width, height, t, p["x"], p["y"])
                )
                or p["x"] > width
                or p["y"] > height
                or (last is None and t != 0)
                or (last is not None and t < last)
            ):
                raise DiagnosisError("INVALID_INPUT")
            last = t


def validate_response(request, result):
    if (
        not VALIDATORS["response"].is_valid(result)
        or request["requestId"] != result["requestId"]
    ):
        raise DiagnosisError("UNAVAILABLE")
    ids = {stroke["id"] for stroke in request["strokes"]}
    for finding in result["findings"]:
        refs = finding["strokeIds"]
        region = finding["region"]
        if not ids.issuperset(refs) or (finding["kind"] == "missing_stroke" and refs):
            raise DiagnosisError("UNAVAILABLE")
        if region and (
            region["x"] + region["width"] > request["canvas"]["width"]
            or region["y"] + region["height"] > request["canvas"]["height"]
        ):
            raise DiagnosisError("UNAVAILABLE")


def diagnose(request):
    validate_request(request)
    return {
        "version": "1.0",
        "requestId": request["requestId"],
        "status": "abstain",
        "findings": [],
        "confidence": None,
        "messageKo": "자동 채점 준비 중입니다. 정답과 직접 비교해 보세요.",
    }
