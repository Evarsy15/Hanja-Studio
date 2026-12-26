"""Async desktop adapter. The default path never starts a web server."""

import httpx
from PyQt6.QtCore import QObject, QRunnable, QThreadPool, pyqtSignal

from core.diagnosis.service import (
    VALIDATORS,
    DiagnosisError,
    diagnose,
    validate_response,
)


class PredictWorker(QRunnable):
    def __init__(self, client, request):
        super().__init__()
        self.client = client
        self.request = request

    def run(self):
        try:
            if self.client.use_http:
                response = httpx.post(
                    "http://127.0.0.1:8765/v1/diagnose",
                    json=self.request,
                    timeout=5,
                    trust_env=False,
                )
                result = response.json()
                if not response.is_success:
                    if (
                        VALIDATORS["error"].is_valid(result)
                        and result["requestId"] == self.request["requestId"]
                    ):
                        raise DiagnosisError(result["code"])
                    raise DiagnosisError("UNAVAILABLE")
            else:
                result = diagnose(self.request)
            validate_response(self.request, result)
        except DiagnosisError as error:
            code = error.code
        except httpx.TimeoutException:
            code = "TIMEOUT"
        except (httpx.HTTPError, ValueError, OSError):
            code = "UNAVAILABLE"
        else:
            self.client.prediction_success.emit(result)
            return
        self.client.prediction_failed.emit(self.request["requestId"], code)


class HanjaApiClient(QObject):
    prediction_success = pyqtSignal(dict)
    prediction_failed = pyqtSignal(str, str)

    def __init__(self, use_http=False):
        super().__init__()
        self.use_http = use_http
        self.pool = QThreadPool(self)
        self.pool.setMaxThreadCount(2)

    def predict(self, request):
        self.pool.clear()
        self.pool.start(PredictWorker(self, request))
