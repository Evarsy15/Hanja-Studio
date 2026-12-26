"""Optional FastAPI adapter for the same service used by the desktop."""

import json
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool
from core.diagnosis.service import DiagnosisError, diagnose

app = FastAPI(title="Hanja Studio Core", version="1.0")


@app.get("/")
def read_root():
    return {"status": "running", "framework": "Hanja-Studio", "mode": "self-check"}


@app.post("/predict", deprecated=True)
@app.post("/v1/diagnose")
async def predict(request: Request):
    data = None
    try:
        data = await request.json()
        return await run_in_threadpool(diagnose, data)
    except (json.JSONDecodeError, UnicodeDecodeError):
        code = "INVALID_INPUT"
    except DiagnosisError as error:
        code = error.code
    request_id = data.get("requestId") if isinstance(data, dict) else None
    if not isinstance(request_id, str) or not request_id:
        request_id = str(uuid4())
    return JSONResponse(
        {"version": "1.0", "requestId": request_id, "code": code}, status_code=422
    )
