const categories = ["한자", "한자어", "사자성어", "반대 한자", "반대어"];
const intervals = [10 / 1440, 1, 3, 7, 14, 30];
function schedule(previous, known, now = Date.now()) {
  const step = known
    ? Math.min((previous?.step || 0) + 1, intervals.length - 1)
    : 0;
  if (known && previous?.step && previous.due > now) return previous;
  return { step, due: now + intervals[step] * 86400000 };
}
function dueCards(rows, plan, now = Date.now()) {
  return rows
    .filter((c) => plan[c.id]?.due <= now)
    .sort((a, b) => plan[a.id].due - plan[b.id].due);
}
function studyGroups(rows, course, plan) {
  return new Map([
    ["복습할 카드", dueCards(rows, plan)],
    ...categories.map((k) => [
      k,
      k === "한자" ? course : rows.filter((c) => c.category === k),
    ]),
    ["가져온 자료", rows.filter((c) => c.id.startsWith("custom"))],
  ]);
}
function groups() {
  return studyGroups(all(), hanja(), db.plan);
}
function studyMenu(body) {
  const sets = groups();
  body.innerHTML = `<h2>카드 묶음 ${button("editMethod", icon("sliders-horizontal") + "방식·범위 변경", "link")}</h2><div class="packs">${[
    ...sets,
  ]
    .map(([k, items]) => {
      if (k === "가져온 자료" && !items.length) return "";
      const cycle = packMethod(db, k) === "cycle";
      const due = cycle ? 0 : dueCards(items, db.plan).length;
      const range = cycle
        ? cycleRange(items.length, db.ranges[packKey(db, k)])
        : null;
      return `<button data-act="pack:${k}" ${items.length ? "" : "disabled"}>
    <strong>${k}</strong><small>${k === "한자" ? esc(courseTitle(db)) + " · " : ""}${cycle ? `범위 순회 · ${range.from}–${range.to}` : (categories.includes(k) ? "간격 반복 · " : "") + items.length.toLocaleString("ko-KR") + "장"}</small>
    ${due && k !== "복습할 카드" ? `<em>복습 ${due}</em>` : ""}${icon("chevron-right")}</button>`;
    })
    .join("")}</div>`;
}
function beginPack(k) {
  const items = groups().get(k);
  if (!items?.length) {
    page = "packs";
    render();
    return;
  }
  if (packMethod(db, k) === "cycle") {
    activePack = k;
    return beginCycle(items);
  }
  if (k === "복습할 카드") return start("flip", items.slice(0, 10));
  const due = dueCards(items, db.plan);
  const fresh = mix(items.filter((c) => !db.plan[c.id]));
  const cards = due.concat(fresh);
  start(
    "flip",
    (cards.length ? cards : mix(items)).slice(0, 10),
    categories.includes(k) ? k : null,
  );
}
function noteDialog(term = "") {
  const box = document.createElement("dialog");
  box.className = "journal";
  box.setAttribute("aria-label", "한자 노트");
  box.innerHTML = `<div class="bar"><strong>한자 노트</strong><button class="link" aria-label="닫기">${icon("x")}</button></div>
    <form><input name="term" placeholder="한자 · 제목" aria-label="한자 또는 제목" maxlength="80">
    <textarea name="memo" rows="4" placeholder="메모" aria-label="메모" maxlength="4000"></textarea>
    <div class="actions"><small role="status">이 브라우저에 저장</small><button type="reset" class="link">새 노트</button><button type="submit" class="primary">저장</button></div></form>
    <input type="search" aria-label="노트 검색" placeholder="노트 검색"><div class="entries"></div>`;
  document.body.append(box);
  const form = box.querySelector("form"),
    { memo, term: title } = form.elements,
    search = box.querySelector("[type=search]"),
    list = box.querySelector(".entries"),
    status = box.querySelector("[role=status]");
  let editing = null;
  title.value = term;
  function refresh() {
    const rows = db.journal.filter((n) =>
      (n.term + " " + n.memo).includes(search.value.trim()),
    );
    list.innerHTML =
      rows
        .map(
          (n) =>
            `<div><button class="entry"><strong>${esc(n.term || "메모")}</strong><span>${esc(n.memo)}</span></button><button aria-label="삭제" class="link">${icon("trash-2")}</button></div>`,
        )
        .join("") || "<p>노트 없음</p>";
    [...list.children].forEach((row, i) => {
      const n = rows[i];
      if (!n) return;
      row.firstElementChild.onclick = () => {
        editing = n;
        title.value = n.term;
        memo.value = n.memo;
        status.textContent = "수정 중";
        memo.focus();
      };
      row.lastElementChild.onclick = () => {
        if (!confirm("노트를 삭제할까요?")) return;
        if (editing === n) form.reset();
        db.journal = db.journal.filter((x) => x !== n);
        save();
        refresh();
      };
    });
    drawIcons();
  }
  form.onreset = () => {
    editing = null;
    status.textContent = "이 브라우저에 저장";
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const note = { term: title.value.trim(), memo: memo.value.trim() };
    if (!note.term && !note.memo) {
      memo.focus();
      return;
    }
    const old = db.journal;
    db.journal = [note, ...old.filter((n) => n !== editing)];
    if (!save()) {
      db.journal = old;
      return;
    }
    form.reset();
    status.textContent = "저장됨";
    search.value = "";
    refresh();
  };
  search.oninput = refresh;
  box.querySelector(".bar button").onclick = () => box.close();
  box.onclose = () => box.remove();
  refresh();
  box.showModal();
  (term ? memo : title).focus();
}
