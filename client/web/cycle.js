function rangeKey(profile) {
  return (
    courseTitle(profile) +
    (courseType(profile) === "exam" && profile.cumulative ? "+" : "")
  );
}
function cycleRange(size, saved = {}) {
  const valid = (n) => Number.isInteger(n) && n >= 1 && n <= size;
  const from = valid(saved.from) ? saved.from : 1;
  const to = valid(saved.to) && saved.to >= from ? saved.to : size;
  const current =
    valid(saved.current) && saved.current >= from && saved.current <= to
      ? saved.current
      : from;
  return { from, to, current };
}
function stepRange({ from, to, current }, delta) {
  const size = to - from + 1;
  return from + ((current - from + delta + size) % size);
}
function cycleSettings(root) {
  const rows = hanja(),
    key = rangeKey(db);
  const saved = cycleRange(rows.length, db.ranges[key]);
  const form = root.querySelector("#rotation");
  form.innerHTML = `<h2>한자 암기 방식</h2>
  <div class="targets">${radio("method", "spaced", "간격 반복", db.method)}${radio("method", "cycle", "범위 순회", db.method)}</div>
  <div class="range-panel">
  <small>${esc(courseTitle(db))} · ${rows.length.toLocaleString("ko-KR")}자</small>
  <div class="limits">${[
    ["from", "시작 번호"],
    ["to", "끝 번호"],
  ]
    .map(
      ([k, label]) =>
        `<label>${label}<input type="number" name="${k}" min="1" max="${rows.length}" required value="${saved[k]}"></label>`,
    )
    .join("")}</div>
  <output aria-live="polite"></output>
  <label>자동 넘김<select name="seconds">${[3, 5, 10, 30, 60].map((n) => `<option value="${n}" ${db.seconds === n ? "selected" : ""}>${n}초</option>`).join("")}</select></label>
  <button type="submit" class="primary">저장하고 순회</button>
  </div>`;
  const { method, from, to, seconds } = form.elements;
  const preview = () => {
    const enabled = method.value === "cycle";
    form.querySelector(".range-panel").hidden = !enabled;
    from.disabled = to.disabled = !enabled;
    const a = from.valueAsNumber,
      b = to.valueAsNumber;
    const ok =
      Number.isInteger(a) &&
      Number.isInteger(b) &&
      a >= 1 &&
      a <= b &&
      b <= rows.length;
    form.querySelector("output").textContent = ok
      ? `${rows[a - 1].term} – ${rows[b - 1].term} · ${b - a + 1}자`
      : `1~${rows.length} 사이에서 순서대로 지정하세요.`;
    form.querySelector("button").disabled = !ok;
    return ok;
  };
  form.oninput = preview;
  form.onchange = (e) => {
    if (e.target.name === "method") {
      db.method = method.value;
      save();
    }
    if (e.target.name === "seconds") {
      db.seconds = Number(seconds.value);
      save();
    }
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    if (method.value !== "cycle" || !preview()) return;
    const a = from.valueAsNumber,
      b = to.valueAsNumber;
    db.ranges[key] =
      a === saved.from && b === saved.to
        ? saved
        : { from: a, to: b, current: a };
    save();
    beginCycle(rows);
  };
  preview();
}
let cycleTimer;
function stopCycle() {
  clearInterval(cycleTimer);
  cycleTimer = null;
}
function beginCycle(rows) {
  page = "cycle";
  deck = rows;
  const k = rangeKey(db);
  db.ranges[k] = cycleRange(rows.length, db.ranges[k]);
  run++;
  render();
  window.scrollTo(0, 0);
}
function cycleView(body) {
  const range = db.ranges[rangeKey(db)];
  body.innerHTML = `<div class="bar"><small>${esc(courseTitle(db))} · ${range.from}–${range.to}</small>${button("settings", "범위 설정", "link")}</div>
  <article class="cycle-view"><div class="cycle-card" aria-live="polite"></div>
  <div class="actions"><button class="outline" id="prevCard">${icon("arrow-left")}이전</button><button class="primary" id="autoCard"></button><button class="outline" id="nextCard">다음${icon("arrow-right")}</button></div></article>`;
  const auto = $("#autoCard");
  function display() {
    pos = range.current - 1;
    const c = deck[pos];
    $(".cycle-card").innerHTML =
      `<small>${range.current} / ${deck.length}</small><div class="han">${esc(c.term)}</div><h2>${esc(gloss(c))}</h2><div class="actions">${mark(c)}${button("cycleNote", icon("notebook-pen") + "한자 노트", "link")}</div>`;
    drawIcons();
  }
  function move(delta) {
    range.current = stepRange(range, delta);
    if (!save()) pause();
    display();
  }
  function pause() {
    stopCycle();
    auto.textContent = "자동 · " + db.seconds + "초";
  }
  $("#prevCard").onclick = () => {
    pause();
    move(-1);
  };
  $("#nextCard").onclick = () => {
    pause();
    move(1);
  };
  auto.onclick = () => {
    if (cycleTimer) return pause();
    auto.textContent = "일시 정지";
    cycleTimer = setInterval(() => {
      if (!document.hidden && !document.querySelector("dialog[open]")) move(1);
    }, db.seconds * 1000);
  };
  pause();
  display();
}
