import os
import unittest

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
from PyQt6.QtCore import QPoint, Qt
from PyQt6.QtTest import QTest

from client.desktop.main import MainWindow, QApplication, configure


class DesktopTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = QApplication.instance() or QApplication([])
        configure(cls.app)

    def setUp(self):
        self.window = MainWindow()
        self.window.show()
        self.app.processEvents()
        self.screen = self.window.write_screen
        self.canvas = self.screen.canvas

    def tearDown(self):
        self.window.close()
        self.window.client.pool.waitForDone()
        self.app.processEvents()

    def dot(self):
        QTest.mouseClick(
            self.canvas, Qt.MouseButton.LeftButton, pos=self.canvas.rect().center()
        )

    def test_write(self):
        self.assertFalse(self.screen.btn_submit.isEnabled())
        self.dot()
        self.assertEqual(self.canvas.strokes[0]["points"][0]["tMs"], 0)
        self.assertEqual(self.screen.lbl_char_hint.text(), "")
        self.screen.btn_submit.click()
        self.assertTrue(self.window.client.pool.waitForDone(3000))
        self.app.processEvents()
        self.assertEqual(self.screen.lbl_char_hint.text(), "山")
        self.assertIn("직접 비교", self.screen.lbl_verdict.text())
        self.screen.undo.click()
        self.assertFalse(self.canvas.strokes)
        self.assertEqual(self.screen.lbl_char_hint.text(), "")

    def test_edit_invalidates_late_replies(self):
        self.dot()
        self.screen.btn_submit.click()
        old = self.screen.pending
        self.screen.btn_next.click()
        self.screen.handle_api_success({"requestId": old})
        self.screen.handle_api_error(old, "TIMEOUT")
        self.assertFalse(self.screen.lbl_char_hint.text())
        self.assertFalse(self.screen.btn_submit.isEnabled())

    def test_cancel_on_resize(self):
        self.dot()
        QTest.mousePress(self.canvas, Qt.MouseButton.LeftButton, pos=QPoint(100, 100))
        self.assertTrue(self.canvas.busy)
        self.window.resize(980, 650)
        self.app.processEvents()
        self.assertFalse(self.canvas.busy)
        self.assertEqual(len(self.canvas.strokes), 1)

    def test_lookup_and_quiz(self):
        self.window.select("학습 자료")
        view = self.window.screens["학습 자료"]
        self.assertEqual(view.results.count(), 114)
        view.search.setText("쉴")
        view.write.click()
        self.assertEqual(self.screen.target_char, "休")
        self.window.select("훈음 퀴즈")
        quiz = self.window.screens["훈음 퀴즈"]
        quiz.options[quiz.choices.index(quiz.answer)].click()
        self.assertEqual(quiz.score, 1)
