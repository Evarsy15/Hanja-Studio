// The board always spans 500 logical units, including after a resize.
function bindBoard(el, target, changed) {
  const ctx = el.getContext("2d");
  let strokes = [],
    current = null,
    start = 0,
    seq = 0,
    highlight = [],
    regions = [];
  function draw(notify = true) {
    ctx.clearRect(0, 0, 500, 500);
    ctx.lineWidth = 7;
    ctx.lineJoin = ctx.lineCap = "round";
    for (const { id, points } of [...strokes, ...(current ? [current] : [])]) {
      ctx.strokeStyle = highlight.includes(id) ? "#bd4831" : "#193a33";
      ctx.beginPath();
      ctx.moveTo(points[0].x - 0.01, points[0].y);
      points.forEach(({ x, y }) => ctx.lineTo(x, y));
      ctx.stroke();
    }
    ctx.save();
    ctx.strokeStyle = "#c65a38";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    for (const r of regions) ctx.strokeRect(r.x, r.y, r.width, r.height);
    ctx.restore();
    if (notify) changed(strokes.length, !!current);
  }
  ctx.scale(el.width / 500, el.height / 500);
  function sample(e) {
    const rect = el.getBoundingClientRect();
    const clamp = (v) => Math.max(0, Math.min(500, v));
    current.points.push({
      x: clamp(((e.clientX - rect.left) * 500) / rect.width),
      y: clamp(((e.clientY - rect.top) * 500) / rect.height),
      tMs: Math.round(e.timeStamp - start),
    });
  }
  let pointer;
  el.onpointerdown = (e) => {
    if (current || e.button !== 0 || !e.isPrimary) return;
    regions = [];
    highlight = [];
    pointer = e.pointerId;
    el.setPointerCapture(pointer);
    if (!strokes.length) start = e.timeStamp;
    current = { id: "s" + ++seq, points: [] };
    sample(e);
    draw();
  };
  el.onpointermove = (e) => {
    if (current && pointer === e.pointerId) {
      sample(e);
      draw();
    }
  };
  el.onpointerup = (e) => {
    if (!current || pointer !== e.pointerId) return;
    sample(e);
    strokes.push(current);
    current = null;
    draw();
  };
  el.onlostpointercapture = el.onpointercancel = (e) => {
    if (current && pointer === e.pointerId) {
      current = null;
      draw();
    }
  };
  draw();
  return {
    undo() {
      regions = [];
      highlight = [];
      strokes.pop();
      draw();
    },
    clear() {
      regions = [];
      highlight = [];
      strokes = [];
      draw();
    },
    request() {
      return {
        version: "1.0",
        requestId: crypto.randomUUID(),
        target,
        canvas: { width: 500, height: 500 },
        strokes: structuredClone(strokes),
      };
    },
    highlight(findings) {
      highlight = findings.flatMap((f) => f.strokeIds);
      regions = findings
        .filter((f) => !f.strokeIds.length && f.region)
        .map((f) => f.region);
      draw(false);
    },
  };
}
