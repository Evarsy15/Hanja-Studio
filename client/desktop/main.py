"""Hanja Studio desktop, adapted from the supplied PyQt6 prototype."""

import argparse
import json
import random
import sys
from pathlib import Path

from PyQt6.QtCore import Qt
from PyQt6.QtGui import QFont
from PyQt6.QtWidgets import (
    QApplication,
    QComboBox,
    QFrame,
    QHBoxLayout,
    QLabel,
    QLineEdit,
    QListWidget,
    QMainWindow,
    QPushButton,
    QStackedWidget,
    QVBoxLayout,
    QWidget,
)

ROOT = Path(__file__).resolve().parents[2]
if not __package__:
    sys.path.insert(0, str(ROOT))

from client.desktop.src.network.api_client import HanjaApiClient
from client.desktop.src.ui.write_practice import HanjaWriteScreen


def gloss(card):
    if card["category"] == "한자":
        return card["meaning"] + " " + card["reading"]
    return card["reading"] + "   ·   " + card["meaning"]


class LearningSelectionScreen(QFrame):
    """Keep the original learning, quiz and lookup routes visible during practice."""

    def __init__(self, select):
        super().__init__()
        self.setObjectName("rail")
        self.setFixedWidth(222)
        col = QVBoxLayout(self)
        col.setContentsMargins(16, 32, 16, 26)
        col.setSpacing(9)
        identity = QHBoxLayout()
        seal = QLabel("漢", objectName="seal")
        seal.setFixedSize(36, 36)
        seal.setAlignment(Qt.AlignmentFlag.AlignCenter)
        identity.addWidget(seal)
        logo = QLabel("Hanja Studio")
        logo.setFont(QFont("Georgia", 16, QFont.Weight.Bold))
        logo.setObjectName("logo")
        identity.addWidget(logo)
        col.addLayout(identity)
        col.addSpacing(28)
        self.buttons = {}
        for mode in ("한자 쓰기", "훈음 퀴즈", "학습 자료"):
            btn = QPushButton(mode)
            btn.setCheckable(True)
            btn.clicked.connect(lambda _, name=mode: select(name))
            self.buttons[mode] = btn
            col.addWidget(btn)
        col.addStretch()
        col.addWidget(QLabel("직접 비교 모드", objectName="caption"))


class ReadingQuiz(QWidget):
    def __init__(self, cards):
        super().__init__()
        self.cards = cards
        col = QVBoxLayout(self)
        col.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self.question = QLabel(objectName="answer")
        self.question.setAlignment(Qt.AlignmentFlag.AlignCenter)
        col.addWidget(self.question)
        self.options = []
        for i in range(4):
            btn = QPushButton()
            btn.setMinimumWidth(340)
            btn.clicked.connect(lambda _, n=i: self.select(n))
            self.options.append(btn)
            col.addWidget(btn)
        self.feedback = QLabel()
        col.addWidget(self.feedback)
        self.more = QPushButton("다음 문제", objectName="primary")
        self.more.clicked.connect(self.advance)
        col.addWidget(self.more)
        self.total = self.score = 0
        self.advance()

    def advance(self):
        self.choices = random.sample(self.cards, 4)
        self.answer = random.choice(self.choices)
        self.question.setText(self.answer["term"])
        for btn, c in zip(self.options, self.choices):
            btn.setEnabled(True)
            btn.setText(gloss(c))
        self.feedback.setText("알맞은 훈음을 고르세요.")
        self.more.setEnabled(False)

    def select(self, n):
        ok = self.choices[n] == self.answer
        self.total += 1
        self.score += int(ok)
        for btn in self.options:
            btn.setEnabled(False)
        text = "정답입니다" if ok else "정답은 " + gloss(self.answer)
        self.feedback.setText(f"{text}    ·    {self.score} / {self.total}")
        self.more.setEnabled(True)


class Library(QWidget):
    def __init__(self, cards, practice):
        super().__init__()
        self.cards = cards
        col = QVBoxLayout(self)
        row = QHBoxLayout()
        self.category = QComboBox()
        self.category.addItems(["전체", "한자", "사자성어", "반대 한자", "반대어"])
        self.search = QLineEdit()
        self.search.setPlaceholderText("한자, 뜻, 음으로 찾기")
        row.addWidget(self.category)
        row.addWidget(self.search)
        col.addLayout(row)
        self.results = QListWidget()
        self.results.setWordWrap(True)
        col.addWidget(self.results)
        self.write = QPushButton("선택한 한자 쓰기", objectName="primary")
        col.addWidget(self.write)
        self.results.currentRowChanged.connect(
            lambda i: self.write.setEnabled(
                i >= 0 and self.rows[i]["category"] == "한자"
            )
        )
        self.write.clicked.connect(
            lambda: practice(self.rows[self.results.currentRow()])
        )
        self.search.textChanged.connect(self.refresh)
        self.category.currentIndexChanged.connect(self.refresh)
        self.refresh()

    def refresh(self):
        self.results.clear()
        self.write.setEnabled(False)
        cat = self.category.currentText()
        self.rows = [
            c
            for c in self.cards
            if cat in ("전체", c["category"])
            and self.search.text().strip() in c["term"] + gloss(c)
        ]
        self.results.addItems([c["term"] + "     " + gloss(c) for c in self.rows])
        if self.rows:
            self.results.setCurrentRow(0)
            self.write.setText("선택한 한자 쓰기")
        else:
            self.write.setText("검색 결과 없음")


class MainWindow(QMainWindow):
    def __init__(self, use_http=False):
        super().__init__()
        self.setWindowTitle("Hanja Studio")
        self.resize(1100, 710)
        self.setMinimumSize(900, 620)
        self.client = HanjaApiClient(use_http)
        cards = json.loads((ROOT / "data/samples.json").read_text(encoding="utf-8"))
        self.hanja = [c for c in cards if c["category"] == "한자"]
        container = QWidget()
        self.setCentralWidget(container)
        row = QHBoxLayout(container)
        row.setContentsMargins(0, 0, 0, 0)
        self.menu = LearningSelectionScreen(self.select)
        row.addWidget(self.menu)
        content = QVBoxLayout()
        content.setContentsMargins(32, 30, 36, 35)
        content.setSpacing(24)
        row.addLayout(content)
        self.heading = QLabel(objectName="prompt")
        content.addWidget(self.heading)
        self.stacked_widget = QStackedWidget()
        content.addWidget(self.stacked_widget)
        self.write_screen = HanjaWriteScreen(self.client)
        self.screens = {
            "한자 쓰기": self.write_screen,
            "훈음 퀴즈": ReadingQuiz(self.hanja),
            "학습 자료": Library(cards, self.practice),
        }
        for screen in self.screens.values():
            self.stacked_widget.addWidget(screen)
        self.practice(self.hanja[0])

    def practice(self, first):
        others = [c for c in self.hanja if c != first]
        random.shuffle(others)
        self.write_screen.start([first, *others])
        self.select("한자 쓰기")

    def select(self, name):
        if self.write_screen.pending and name != "한자 쓰기":
            self.write_screen.edited()
        self.stacked_widget.setCurrentWidget(self.screens[name])
        self.heading.setText(name)
        for key, btn in self.menu.buttons.items():
            btn.setChecked(key == name)

    def closeEvent(self, event):
        self.client.pool.clear()
        super().closeEvent(event)


def configure(app):
    app.setStyle("Fusion")
    app.setStyleSheet(
        Path(__file__).with_name("studio.qss").read_text(encoding="utf-8")
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--api",
        action="store_true",
        help="Use a separately running FastAPI server on localhost:8765",
    )
    args = parser.parse_args()
    app = QApplication(sys.argv[:1])
    configure(app)
    window = MainWindow(args.api)
    window.show()
    app.exec()
    window.client.pool.waitForDone()
