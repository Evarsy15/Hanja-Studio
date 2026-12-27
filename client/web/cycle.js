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
function packKey(p, pack) {
  return pack === "한자" ? rangeKey(p) : "묶음:" + pack;
}
function packMethod(p, pack) {
  if (!categories.includes(pack)) return "spaced";
  return p.methods[packKey(p, pack)] ?? p.method;
}
function methodEditor(root, initial = "한자", locked = false) {
  root.innerHTML = `<legend>암기 방식과 범위</legend>
  <label>카드 묶음<select name="pack" ${locked ? "disabled" : ""}>${categories.map((c) => `<option ${c === initial ? "selected" : ""}>${c}</option>`).join("")}</select></label>
  <div class="targets">${radio("studyMode", "inherit", "기본값", "")}${radio("studyMode", "spaced", "간격 반복", "")}${radio("studyMode", "cycle", "범위 순회", "")}</div>
  <small></small>
  <div class="range-panel">
    <div class="limits">${[
      ["from", "시작 번호"],
      ["to", "끝 번호"],
    ]
      .map(
        ([k, label]) =>
          `<label>${label}<input type="number" name="${k}" min="1" required></label>`,
      )
      .join("")}</div>
    <output aria-live="polite"></output>
  </div>`;
  const { pack, studyMode, from, to } = root.form.elements;
  const drafts = new Map();
  const isCycle = () =>
    (studyMode.value === "inherit" ? db.method : studyMode.value) === "cycle";
  let key, rows;
  function preview() {
    const cycle = isCycle();
    root.querySelector(".range-panel").hidden = !cycle;
    from.disabled = to.disabled = !cycle;
    const a = from.valueAsNumber,
      b = to.valueAsNumber;
    const ok =
      Number.isInteger(a) &&
      Number.isInteger(b) &&
      a >= 1 &&
      a <= b &&
      b <= rows.length;
    const error = `1~${rows.length} 사이에서 순서대로 지정하세요.`;
    to.setCustomValidity(cycle && !ok ? error : "");
    root.querySelector("output").textContent = ok
      ? `${rows[a - 1].term} – ${rows[b - 1].term} · ${b - a + 1}장`
      : error;
    return !cycle || ok;
  }
  function update(p) {
    const id = packKey(p, pack.value);
    if (id !== key) {
      key = id;
      rows =
        pack.value === "한자"
          ? coursePool(all(), p)
          : all().filter((c) => c.category === pack.value);
      const saved = cycleRange(rows.length, db.ranges[key]);
      const draft = drafts.get(key) ?? {
        method: db.methods[key] ?? "inherit",
        ...saved,
      };
      studyMode.value = draft.method;
      from.max = to.max = rows.length;
      from.value = draft.from;
      to.value = draft.to;
      root.querySelector("small").textContent =
        (pack.value === "한자" ? courseTitle(p) + " · " : "") +
        rows.length.toLocaleString("ko-KR") +
        "장 · 기본값 " +
        (db.method === "cycle" ? "범위 순회" : "간격 반복");
    }
    if (preview()) {
      const saved = cycleRange(rows.length, db.ranges[key]);
      const a = from.valueAsNumber,
        b = to.valueAsNumber;
      const range =
        !isCycle() || (a === saved.from && b === saved.to)
          ? saved
          : { from: a, to: b, current: a };
      drafts.set(key, { method: studyMode.value, ...range });
    } else drafts.delete(key);
  }
  return {
    update,
    commit() {
      for (const [id, { method, ...range }] of drafts) {
        if (method === "inherit") delete db.methods[id];
        else db.methods[id] = method;
        if (
          (db.methods[id] ?? db.method) === "cycle" &&
          (db.ranges[id]?.from !== range.from || db.ranges[id]?.to !== range.to)
        )
          db.ranges[id] = range;
      }
    },
  };
}
function editMethod() {
  const active = page !== "packs";
  const dialog = document.createElement("dialog");
  dialog.className = "method-dialog";
  dialog.innerHTML = `<form><fieldset class="rotation"></fieldset><div class="actions"><button type="button" class="outline">취소</button><button class="primary" type="submit">적용</button></div></form>`;
  document.body.append(dialog);
  const form = dialog.querySelector("form");
  const editor = methodEditor(
    form.querySelector("fieldset"),
    active ? activePack : "한자",
    active,
  );
  form.oninput = () => editor.update(db);
  editor.update(db);
  form.querySelector('[type="button"]').onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  form.onsubmit = (e) => {
    e.preventDefault();
    const before = active && db.ranges[packKey(db, activePack)];
    editor.commit();
    save();
    dialog.close();
    if (!active) return render();
    const cycling = packMethod(db, activePack) === "cycle";
    if (cycling !== (page === "cycle")) return beginPack(activePack);
    if (cycling) {
      const key = packKey(db, activePack);
      const after = db.ranges[key];
      if (before.from !== after.from || before.to !== after.to)
        beginPack(activePack);
    }
  };
  dialog.showModal();
  drawIcons();
}
let cycleTimer;
function stopCycle() {
  clearInterval(cycleTimer);
  cycleTimer = null;
}
function beginCycle(rows) {
  page = "cycle";
  deck = rows;
  const k = packKey(db, activePack);
  db.ranges[k] = cycleRange(rows.length, db.ranges[k]);
  run++;
  render();
  window.scrollTo(0, 0);
}
function cycleView(body) {
  const range = db.ranges[packKey(db, activePack)];
  body.innerHTML = `<div class="bar"><small>${esc(activePack === "한자" ? courseTitle(db) : activePack)} · ${range.from}–${range.to}</small>${button("editMethod", "방식·범위 변경", "link")}</div>
  <article class="cycle-view"><div class="cycle-card" aria-live="polite"></div>
  <div class="actions"><button class="outline" id="prevCard">${icon("arrow-left")}이전</button><button class="primary" id="autoCard"></button><button class="outline" id="nextCard">다음${icon("arrow-right")}</button></div></article>`;
  const auto = $("#autoCard");
  function display() {
    pos = range.current - 1;
    const c = deck[pos];
    $(".cycle-card").innerHTML =
      `<small>${range.current} / ${deck.length}</small><div class="han ${c.category === "한자" ? "" : "compound"}">${esc(c.term)}</div><h2>${esc(gloss(c))}</h2><div class="actions">${mark(c)}${button("cycleNote", icon("notebook-pen") + "한자 노트", "link")}</div>`;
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
