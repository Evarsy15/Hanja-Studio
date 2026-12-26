"""Desktop handwriting pad. The backing strokes always use 500 × 500 logical units."""

from time import monotonic_ns

from PyQt6.QtCore import QEvent, QPointF, QRectF, QSize, Qt, pyqtSignal
from PyQt6.QtGui import QColor, QPainter, QPainterPath, QPen
from PyQt6.QtWidgets import QWidget


class HanjaCanvas(QWidget):
    changed = pyqtSignal()
    SIDE = 500

    def __init__(self, parent=None):
        super().__init__(parent)
        self.strokes = []
        self._active = []
        self._device = None
        self._next_id = 1
        self._start_ns = 0
        self._findings = []
        self.setCursor(Qt.CursorShape.CrossCursor)
        self.setFocusPolicy(Qt.FocusPolicy.ClickFocus)
        self.setAccessibleName("한자 필기판")

    def sizeHint(self):
        return QSize(self.SIDE, self.SIDE)

    @property
    def busy(self):
        return self._device is not None

    def set_feedback(self, findings):
        self._findings = findings or []
        self.update()

    def _edited(self):
        self.set_feedback([])
        self.changed.emit()

    def clear(self):
        self._device = None
        self._active = []
        self.strokes = []
        self._edited()

    def undo(self):
        if self.busy:
            self._cancel()
        elif self.strokes:
            self.strokes = self.strokes[:-1]
            self._edited()

    def _cancel(self):
        if self.busy:
            self._device = None
            self._active = []
            self._edited()

    def _transform(self):
        side = max(1, min(self.width(), self.height()))
        return (self.width() - side) / 2, (self.height() - side) / 2, side / self.SIDE

    def _begin(self, device, pos):
        if self.busy:
            return
        left, top, scale = self._transform()
        if not QRectF(left, top, scale * self.SIDE, scale * self.SIDE).contains(pos):
            return
        self.setFocus()
        self._device = device
        self._append(pos)
        self._edited()

    def _append(self, pos):
        left, top, scale = self._transform()
        x = min(self.SIDE, max(0, (pos.x() - left) / scale))
        y = min(self.SIDE, max(0, (pos.y() - top) / scale))
        if self._active and (x, y) == (self._active[-1]["x"], self._active[-1]["y"]):
            return
        now = monotonic_ns()
        if not self.strokes and not self._active:
            self._start_ns = now
        self._active.append(
            {"x": x, "y": y, "tMs": (now - self._start_ns) // 1_000_000}
        )
        self.update()

    def _finish(self, pos):
        self._append(pos)
        self.strokes = [
            *self.strokes,
            {"id": f"s{self._next_id}", "points": self._active},
        ]
        self._next_id += 1
        self._active = []
        self._device = None
        self._edited()

    def mousePressEvent(self, event):
        if event.button() == Qt.MouseButton.LeftButton:
            self._begin("mouse", event.position())

    def mouseMoveEvent(self, event):
        if self._device == "mouse":
            if event.buttons() & Qt.MouseButton.LeftButton:
                self._append(event.position())
            else:
                self._cancel()

    def mouseReleaseEvent(self, event):
        if self._device == "mouse" and event.button() == Qt.MouseButton.LeftButton:
            self._finish(event.position())

    def tabletEvent(self, event):
        # Accept tablet events so Qt does not also synthesize mouse strokes.
        event.accept()
        if event.type() == QEvent.Type.TabletPress:
            self._begin("pen", event.position())
        elif self._device == "pen":
            if event.type() == QEvent.Type.TabletMove:
                self._append(event.position())
            elif event.type() == QEvent.Type.TabletRelease:
                self._finish(event.position())

    def event(self, event):
        if event.type() in (
            QEvent.Type.UngrabMouse,
            QEvent.Type.FocusOut,
            QEvent.Type.WindowDeactivate,
            QEvent.Type.Hide,
            QEvent.Type.TouchCancel,
            QEvent.Type.TabletLeaveProximity,
            QEvent.Type.Resize,
        ):
            # Discard only the unfinished stroke if its input frame is lost.
            self._cancel()
        return super().event(event)

    def paintEvent(self, event):
        painter = QPainter(self)
        painter.setRenderHint(QPainter.RenderHint.Antialiasing)
        left, top, scale = self._transform()
        painter.translate(left, top)
        painter.scale(scale, scale)
        paper = QRectF(0, 0, self.SIDE, self.SIDE)
        painter.setClipRect(paper)
        painter.fillRect(paper, QColor("#fffcf2"))
        painter.setPen(QPen(QColor("#d5d7c3"), 1.5, Qt.PenStyle.DashLine))
        painter.drawLine(0, 250, 500, 250)
        painter.drawLine(250, 0, 250, 500)
        painter.setPen(QPen(QColor("#c7c9b4"), 2))
        painter.drawRect(paper.adjusted(1, 1, -1, -1))

        highlight = QColor("#bf4435")
        marked = set()
        for finding in self._findings:
            marked.update(finding.get("strokeIds", []))
            region = finding.get("region")
            if region:
                rect = QRectF(
                    region["x"], region["y"], region["width"], region["height"]
                )
                painter.fillRect(rect, QColor(191, 68, 53, 24))
                painter.setPen(QPen(highlight, 2.5, Qt.PenStyle.DashLine))
                painter.drawRect(rect)

        for stroke in self.strokes:
            error = stroke["id"] in marked
            self._draw(
                painter, stroke["points"], highlight if error else QColor("#193e33")
            )
        if self._active:
            self._draw(painter, self._active, QColor("#193e33"))

    @staticmethod
    def _draw(painter, points, color):
        pen = QPen(
            color,
            7.5,
            Qt.PenStyle.SolidLine,
            Qt.PenCapStyle.RoundCap,
            Qt.PenJoinStyle.RoundJoin,
        )
        painter.setPen(pen)
        start = QPointF(points[0]["x"], points[0]["y"])
        if len(points) == 1:
            painter.drawPoint(start)
            return
        path = QPainterPath(start)
        for point in points[1:]:
            path.lineTo(point["x"], point["y"])
        painter.drawPath(path)
