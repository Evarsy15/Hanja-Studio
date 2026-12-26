import json
import unittest
from pathlib import Path
from fastapi.testclient import TestClient
from core.server.app import app
from core.diagnosis.service import VALIDATORS, diagnose, validate_response

examples = json.loads(
    (Path(__file__).resolve().parents[1] / "docs/contracts/v1/examples.json").read_text(
        encoding="utf-8"
    )
)


class ServiceTests(unittest.TestCase):
    def test_parity(self):
        with TestClient(app) as client:
            for pair in examples:
                req = pair["request"]
                validate_response(req, pair["response"])
                result = diagnose(req)
                self.assertEqual(result["status"], "abstain")
                validate_response(req, result)
                for path in ("/predict", "/v1/diagnose"):
                    self.assertEqual(client.post(path, json=req).json(), result)

    def test_invalid(self):
        q = examples[0]["request"]
        with TestClient(app) as client:
            for patch, code in [
                ({"strokes": []}, "INVALID_INPUT"),
                ({"strokes": q["strokes"] * 2}, "INVALID_INPUT"),
                ({"target": "abc"}, "UNSUPPORTED_TARGET"),
                ({"version": "2"}, "VERSION_MISMATCH"),
                ({"canvas": dict(width=1, height=1)}, "INVALID_INPUT"),
                ({"strokes": q["strokes"][1:]}, "INVALID_INPUT"),
            ]:
                res = client.post("/v1/diagnose", json=q | patch)
                self.assertEqual(res.status_code, 422)
                VALIDATORS["error"].validate(res.json())
                self.assertEqual(res.json()["code"], code)
