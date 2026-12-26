from copy import deepcopy
from uuid import uuid4

from PyQt6.QtCore import Qt
from PyQt6.QtWidgets import (
    QFrame,
    QHBoxLayout,
    QLabel,
    QListWidget,
    QPushButton,
    QVBoxLayout,
    QWidget,
)

from .canvas import HanjaCanvas


class HanjaWriteScreen(QWidget):
    """Pen input and a separate answer panel, linked by request ID."""

    def __init__(self, client):
        super().__init__()
        self.client = client
        self.pending = None
        self.findings = []
        layout = QHBoxLayout(self)
        layout.setContentsMargins(0, 0, 0, 0)
        layout.setSpacing(24)
        left = QVBoxLayout()
        self.canvas = HanjaCanvas()
        self.canvas.setMinimumSize(310, 310)
        left.addWidget(self.canvas, 1)
        actions = QHBoxLayout()
        self.counter = QLabel()
        self.undo = QPushButton("한 획 취소")
        self.undo.setShortcut("Ctrl+Z")
        self.undo.clicked.connect(self.canvas.undo)
        self.btn_clear = QPushButton("지우기")
        self.btn_clear.clicked.connect(self.canvas.clear)
        for widget in (self.counter, self.undo, self.btn_clear):
            actions.addWidget(widget)
        left.addLayout(actions)
        layout.addLayout(left, 3)

        card = QFrame()
        card.setObjectName("paper")
        panel = QVBoxLayout(card)
        panel.setContentsMargins(24, 28, 24, 24)
        panel.setSpacing(12)
        self.progress = QLabel()
        self.progress.setObjectName("caption")
        self.lbl_meaning = QLabel()
        self.lbl_meaning.setObjectName("prompt")
        self.lbl_char_hint = QLabel()
        self.lbl_char_hint.setObjectName("answer")
        self.lbl_char_hint.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self.lbl_verdict = QLabel()
        self.lbl_verdict.setWordWrap(True)
        self.lbl_verdict.setMinimumHeight(78)
        self.lbl_verdict.setTextFormat(Qt.TextFormat.PlainText)
        self.details = QListWidget()
        self.details.currentRowChanged.connect(self.highlight)
        self.details.setMaximumHeight(92)
        self.btn_submit = QPushButton("정답 확인")
        self.btn_submit.setShortcut("Return")
        self.btn_submit.setObjectName("primary")
        self.btn_submit.clicked.connect(self.submit_drawing)
        self.btn_next = QPushButton("다음 한자  →")
        self.btn_next.clicked.connect(self.advance)
        for widget in (
            self.progress,
            self.lbl_meaning,
            self.lbl_char_hint,
            self.lbl_verdict,
            self.details,
        ):
            panel.addWidget(widget)
        panel.addStretch()
        panel.addWidget(self.btn_submit)
        panel.addWidget(self.btn_next)
        layout.addWidget(card, 2)
        self.canvas.changed.connect(self.edited)
        client.prediction_success.connect(self.handle_api_success)
        client.prediction_failed.connect(self.handle_api_error)

    def start(self, deck):
        self.deck = deck
        self.index = -1
        self.advance()

    def advance(self):
        self.index = (self.index + 1) % len(self.deck)
        c = self.deck[self.index]
        self.target_char = c["term"]
        self.progress.setText(
            f"한자 쓰기     {self.index + 1:02} / {len(self.deck):02}"
        )
        self.lbl_meaning.setText(c["meaning"] + " " + c["reading"])
        self.canvas.clear()

    def edited(self):
        self.pending = None
        self.findings = []
        self.details.clear()
        self.details.hide()
        self.lbl_char_hint.clear()
        self.lbl_verdict.setText("훈음에 맞는 한자를 쓰고 정답을 확인하세요.")
        self.counter.setText(f"{len(self.canvas.strokes)}획")
        ready = bool(self.canvas.strokes) and not self.canvas.busy
        self.btn_submit.setText("정답 확인")
        self.btn_submit.setEnabled(ready)
        self.undo.setEnabled(ready)
        self.btn_clear.setEnabled(ready)
        self.btn_next.setEnabled(not self.canvas.busy)

    def submit_drawing(self):
        if self.pending or self.canvas.busy or not self.canvas.strokes:
            return
        self.pending = str(uuid4())
        self.btn_submit.setEnabled(False)
        self.lbl_verdict.setText("확인 중…")
        self.client.predict(
            {
                "version": "1.0",
                "requestId": self.pending,
                "target": self.target_char,
                "canvas": {"width": self.canvas.SIDE, "height": self.canvas.SIDE},
                "strokes": deepcopy(self.canvas.strokes),
            }
        )

    def handle_api_success(self, result):
        if self.pending != result["requestId"]:
            return
        self.pending = None
        self.lbl_char_hint.setText(self.target_char)
        self.lbl_verdict.setText(result["messageKo"])
        self.findings = result["findings"]
        self.canvas.set_feedback(self.findings)
        for f in self.findings:
            self.details.addItem(f["observed"] + " → " + f["expected"])
        self.details.setVisible(bool(self.findings))

    def highlight(self, index):
        if 0 <= index < len(self.findings):
            self.canvas.set_feedback([self.findings[index]])

    def handle_api_error(self, request_id, code):
        if request_id != self.pending:
            return
        self.pending = None
        self.lbl_verdict.setText(f"확인하지 못했습니다 ({code}). 입력을 유지했습니다.")
        self.btn_submit.setEnabled(True)
        self.btn_submit.setText("다시 시도")
