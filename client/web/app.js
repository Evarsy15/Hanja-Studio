const $ = (s) => document.querySelector(s);
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (name) => `<i data-lucide="${name}"></i>`;
const button = (action, label, cls = "") =>
  `<button class="${cls}" data-act="${action}">${label}</button>`;
const learning = [
  ["packs", "layers", "암기 카드"],
  ["journal", "notebook-pen", "한자 노트"],
];
const quizzes = [
  ["huneum", "book-marked", "훈음 퀴즈"],
  ["write", "brush", "한자 쓰기"],
  ["word", "square-pen", "단어 쓰기"],
  ["quiz", "list-checks", "객관식 퀴즈"],
];
const modes = [["flip", "layers", "암기 카드"], ...quizzes];
function modeLabel(mode) {
  // Preserve historical attempts from the two former quiz types.
  const id = ["reading", "meaning"].includes(mode) ? "huneum" : mode;
  return modes.find((m) => m[0] === id)?.[2] ?? "학습";
}
const shortcuts = (items) =>
  `<div class="modes">${items.map(([id, i, t]) => button(id, `<b>${icon(i)}</b><strong>${t}</strong>`)).join("")}</div>`;
const nav = [
  ["home", "house", "홈"],
  ...learning,
  ["cycle", "rotate-ccw", "범위 순회"],
  ["notes", "pen-line", "필기 연습"],
  ["quizzes", "list-checks", "전체 퀴즈"],
  ["library", "book-open", "한자 사전"],
  ["saved", "bookmark", "북마크"],
  ["review", "history", "복습 노트"],
  ["history", "clock-3", "학습 기록"],
  ["profile", "graduation-cap", "내 프로필"],
  ["settings", "settings", "설정"],
];
const key = "hanja-studio-v1";
let db = {
  extra: [],
  saved: [],
  review: [],
  log: [],
  goal: 10,
  drawn: [],
  method: "spaced",
  methods: {},
  ranges: {},
  seconds: 5,
  plan: {},
  journal: [],
};
try {
  Object.assign(db, JSON.parse(localStorage.getItem(key)));
} catch {}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(db));
    return true;
  } catch {
    alert("저장 공간을 확인하세요. 이번 변경은 앱을 닫으면 사라집니다.");
  }
}
const dateKey = () => new Date().toLocaleDateString("sv-SE");
const all = () => [...cards, ...words, ...db.extra];
const find = (id) => all().find((c) => c.id === id);
const hanja = () => coursePool(all(), db);
const quizHanja = () => quizScope(all(), db).pool;
function firstCard(pool = quizHanja()) {
  return (
    (courseType(db) === "exam" && pool.find((c) => c.grade === db.grade)) ||
    pool[0]
  );
}
const gloss = (c) =>
  c.category === "한자"
    ? c.meaning + " " + c.reading
    : c.reading + " · " + c.meaning;
let page = db.grade ? "home" : "profile",
  featured = firstCard(),
  filter = "전체",
  query = "",
  deck = [],
  pos = 0,
  score = 0,
  board,
  art,
  shown = false,
  selected = "",
  detail = null,
  run = 0;
const main = $("main"),
  modal = $("dialog");
const modeInfo = () => [...nav, ...modes].find((n) => n[0] === page);
function mark(c) {
  return `<button data-act="star:${c.id}" aria-label="북마크" aria-pressed="${db.saved.includes(c.id)}" class="star">${icon("bookmark")}</button>`;
}
const expanded = new Set();
function sideMenu() {
  const item = ([id, i, t]) =>
    button(
      id,
      icon(i) +
        t +
        (id === "review" && db.review.length
          ? `<em>${db.review.length}</em>`
          : ""),
      id === page || (id === "packs" && ["flip", "cycle"].includes(page))
        ? "active"
        : "",
    );
  function group(key, name, primary, extra) {
    const open = expanded.has(key);
    const label = open ? "접기" : "더보기";
    return `<div class="nav-group"><small>${name}</small>${primary.map(item).join("")}<div id="extra-${key}" ${open ? "" : "hidden"}>${extra.map(item).join("")}</div><button class="expand" data-act="expand:${key}" aria-controls="extra-${key}" aria-expanded="${open}" aria-label="${name} ${label}">${icon("chevron-down")}${label}</button></div>`;
  }
  return (
    item(nav[0]) +
    group("learn", "학습", learning, [
      ["pack:복습할 카드", "clock-3", "복습할 카드"],
      ...categories.map((k) => ["pack:" + k, "layers", k]),
    ]) +
    group("test", "퀴즈", quizzes.slice(0, 3), [
      quizzes[3],
      nav.find((n) => n[0] === "quizzes"),
    ]) +
    '<div class="nav-group"><small>내 서재</small>' +
    nav
      .filter(([id]) => ["library", "saved", "review", "history"].includes(id))
      .map(item)
      .join("") +
    "</div>"
  );
}
function side() {
  const count = db.log.filter((x) => x.day === dateKey()).length;
  $("aside").innerHTML =
    `<div class="brand"><b>漢</b> Hanja Studio</div><button class="profile-entry ${page === "profile" ? "active" : ""}" data-act="profile" title="내 프로필 · 과정 변경"><b class="avatar">${esc([...(db.nickname || "학")][0])}</b><span><strong>${esc(db.nickname || "내 프로필")}</strong><small>${esc(db.grade ? courseTitle(db) : "과정 선택")}</small></span>${icon("chevron-right")}</button><nav>` +
    sideMenu() +
    `</nav><footer><div class="goal"><div>오늘의 목표 <strong>${count} / ${db.goal}</strong></div><progress value="${count}" max="${db.goal}"></progress></div>${button("settings", icon("settings") + "설정", page === "settings" ? "active" : "")}${button("notes", icon("pen-line") + "필기 연습", page === "notes" ? "active" : "")}</footer>`;
}
function render() {
  stopCycle();
  side();
  main.innerHTML = `<header><h1>${page === "home" ? "학습 홈" : modeInfo()[2]}</h1><span>${icon("calendar-days")}${new Date().toLocaleDateString("ko-KR", { dateStyle: "full" })}</span></header><section></section>`;
  const body = $("section");
  if (page === "profile") profile(body);
  else if (page === "cycle") cycleView(body);
  else if (page === "packs") studyMenu(body);
  else if (page === "notes") notebook(body);
  else if (page === "quizzes") body.innerHTML = quizMenu();
  else if (page === "home") {
    const candidates = quizHanja();
    if (!candidates.includes(featured)) featured = firstCard(candidates);
    art ??= panorama();
    body.innerHTML = `<div class="hero" style="background-image:url(${art})"><div class="label"><b></b> 오늘의 한자 · ${esc(courseTitle(db))}</div><div class="heroTerm"><span class="han">${featured.term}</span><div><strong>${esc(gloss(featured))}</strong>${mark(featured)}<div>${button("practice:" + featured.id, icon("pen-line") + "한자 쓰기", "primary")}${candidates.length > 1 ? button("shuffle", icon("shuffle") + "다른 한자", "ghost") : ""}</div></div></div></div>
  <h2>바로 학습 ${button("profile", icon("graduation-cap") + esc(courseTitle(db)) + " · 과정 변경", "link")}</h2>${shortcuts(learning)}
  <h2>퀴즈</h2>${quizMenu()}
  <h2>과정 한자 ${button("courseList", "과정 전체 보기 " + icon("chevron-right"), "link")}</h2><div class="shelf">${hanja()
    .slice(0, 6)
    .map((c) =>
      button(
        "detail:" + c.id,
        `<span class="han">${c.term}</span>${esc(gloss(c))}`,
      ),
    )
    .join("")}</div>`;
  } else if (modes.some((x) => x[0] === page)) study(body);
  else if (page === "settings") settings(body);
  else if (page === "history") {
    body.innerHTML = db.log.length
      ? `<div class="bar">최근 학습 ${db.log.length}건 ${button("drawn", "추첨한 한자 보기", "outline")}</div>` +
        db.log
          .map(
            (x) =>
              `<div class="row"><time>${x.day}</time><b class="han">${esc(x.term)}</b><span>${modeLabel(x.mode)}</span><strong>${x.ok ? "완료" : "복습 필요"}</strong></div>`,
          )
          .join("")
      : empty("학습 기록 없음") +
        button("drawn", "추첨한 한자 보기", "outline");
  } else {
    body.innerHTML = `<div class="bar"><label>${icon("search")}<input id="query" value="${esc(query)}" placeholder="한자, 뜻, 음 검색"></label>${button("studyList", "목록 암기 " + icon("arrow-right"), "primary")}</div><div class="tabs">${["전체", "내 과정", "한자", "한자어", "사자성어", "반대 한자", "반대어", "가져온 자료"].map((f, i) => button("filter:" + f, f, filter === f ? "active" : "")).join("")}</div><div id="results"></div>`;
    $("#query").oninput = (e) => {
      query = e.target.value;
      list();
    };
    list();
  }
  drawIcons();
}
function empty(msg) {
  return `<div class="empty">${icon("book-open")}<p>${msg}</p>${button("library", "한자 사전 열기", "outline")}</div>`;
}
function matches() {
  const courseIds = new Set(hanja().map((x) => x.id));
  return all().filter(
    (c) =>
      (page === "library" || db[page].includes(c.id)) &&
      (filter === "전체" ||
        (filter === "내 과정" && courseIds.has(c.id)) ||
        filter === c.category ||
        (filter === "가져온 자료" && c.id.startsWith("custom"))) &&
      (c.term + gloss(c)).includes(query.trim()),
  );
}
function list(limit = 100) {
  const rows = matches();
  $("#results").innerHTML = rows.length
    ? rows
        .slice(0, limit)
        .map(
          (c) =>
            `<div class="row">${button("detail:" + c.id, `<b class="han">${c.term}</b><span>${esc(gloss(c))}</span><small>${esc([c.grade, c.school].filter(Boolean).join(" · ") || c.category)}</small>`)}${mark(c)}</div>`,
        )
        .join("")
    : empty(
        query || filter !== "전체"
          ? "검색 결과 없음"
          : page === "saved"
            ? "북마크 없음"
            : "복습할 카드 없음",
      );
  if (rows.length > limit)
    $("#results").insertAdjacentHTML(
      "beforeend",
      button(
        "more:" + (limit + 100),
        "더 보기 · " + limit + " / " + rows.length,
        "outline more",
      ),
    );
  $('[data-act="studyList"]').disabled = !rows.length;
  drawIcons();
}
function showDetail(c) {
  detail = c;
  modal.innerHTML = `<div class="bar">${mark(c)}${button("close", icon("x") + "닫기", "link")}</div><div class="han big">${c.term}</div><h2>${esc(gloss(c))}</h2><div class="actions">${button("detailNote", "한자 노트", "link")}${button("reviewToggle", db.review.includes(c.id) ? "복습에서 제외" : "복습에 추가", "outline")}${c.category === "한자" && quizHanja().includes(c) ? button("practice:" + c.id, icon("pen-line") + "한자 쓰기", "primary") : ""}</div>`;
  drawIcons();
  if (!modal.open) modal.showModal();
}
function quizMenu() {
  return `<div class="quiz-menu"><div><h3>주관식</h3>${shortcuts(quizzes.slice(0, -1))}</div><div><h3>객관식</h3>${shortcuts(quizzes.slice(-1))}</div></div>`;
}
let quizSession;
let activePack = null;
function start(mode, items, pack = null) {
  activePack = pack;
  page = mode;
  if (mode === "flip") {
    quizSession = null;
    deck = items || mix(hanja()).slice(0, 10);
  } else {
    quizSession = quizScope(all(), db, mode);
    const pool = quizSession.pool;
    if (items) {
      const allowed = new Set(pool.map((c) => c.id));
      deck = items.filter((c) => allowed.has(c.id));
    } else deck = mix(pool).slice(0, 10);
  }
  score = pos = 0;
  next();
}
function next() {
  run++;
  shown = false;
  selected = "";
  render();
  window.scrollTo(0, 0);
}
function study(body) {
  const c = deck[pos];
  if (quizSession && !deck.length) {
    const msg =
      page === "word"
        ? "이 범위에 맞는 단어가 없어요."
        : "이 범위에 맞는 한자가 없어요.";
    body.innerHTML = `<div class="empty"><small>${esc(quizSession.label)}</small><p>${msg}</p>${button("packs", "암기 카드에서 범위 변경", "outline")}</div>`;
    return;
  }
  if (!c) {
    body.innerHTML = `<div class="empty">${icon("circle-check")}<h2>학습 완료</h2><p>${deck.length}개 중 ${score}개 완료 · ${deck.length - score}개 복습 필요</p><div class="actions">${button("repeat", "다시 학습", "outline")}${button("review", "복습 노트", "primary")}</div></div>`;
    return;
  }
  body.innerHTML = `<div class="bar"><span>${c.category}　 ${pos + 1} / ${deck.length}</span><progress max="${deck.length}" value="${pos + 1}"></progress><div class="actions">${button("quickNote", icon("notebook-pen") + "한자 노트", "link")}${mark(c)}</div></div><article></article>`;
  if (quizSession)
    body.insertAdjacentHTML(
      "afterbegin",
      `<small class="quiz-scope">${esc(quizSession.label)}</small>`,
    );
  if (page === "flip" && activePack)
    body
      .querySelector("article")
      .insertAdjacentHTML(
        "beforebegin",
        button("editMethod", "방식·범위 변경", "link pack-change"),
      );
  const area = $("article");
  if (["word", "huneum"].includes(page)) shortAnswer(area, c);
  else if (page === "write") {
    area.innerHTML = `<div class="write"><div><div class="board"><canvas width="1000" height="1000" aria-label="필기판"></canvas></div><div class="actions">${button("undo", icon("undo-2") + "한 획 취소", "link")}${button("clear", icon("trash-2") + "지우기", "link")}</div></div><div class="prompt"><small>다음 훈음에 맞는 한자를 쓰세요</small><h2>${esc(gloss(c))}</h2><div id="answer" aria-live="polite"></div></div></div>`;
    board = bindBoard($("canvas"), c.term, (count, busy) => {
      run++;
      shown = false;
      for (let a of ["undo", "clear"])
        $(`[data-act="${a}"]`).disabled = busy || !count;
      $("#answer").innerHTML =
        `<p>${count}획 · 직접 비교</p>${button("reveal", "정답 확인", "primary")}`;
      $('[data-act="reveal"]').disabled = busy || !count;
    });
  } else if (page === "flip") {
    const front =
      !shown && c.category.startsWith("반대")
        ? c.term.split("↔")[0] + " ↔ ?"
        : c.term;
    area.innerHTML = `<div class="big han">${front}</div>${shown ? `<h2>${esc(gloss(c))}</h2>${ratings()}` : button("reveal", icon("eye") + (c.category === "한자" ? "훈음 확인" : "정답 확인"), "primary")}`;
  } else {
    const { pool, label } = quizSession;
    const options = mix(choiceOptions(c, mix(pool), gloss));
    if (options.length < 2) {
      body.innerHTML = `<div class="empty"><small>${esc(label)}</small><p>객관식에는 서로 다른 훈음이 두 개 이상 필요해요.</p>${button("packs", "암기 카드에서 범위 변경", "outline")}</div>`;
      return;
    }
    area.innerHTML = `<p>다음 한자의 훈음을 고르세요</p><div class="big han">${c.term}</div><div class="options">${options.map((x) => button("pick:" + x.id, esc(gloss(x)), "outline")).join("")}</div><div id="feedback" aria-live="polite"></div>`;
  }
}
function ratings() {
  return `<div class="actions">${button("bad", "다시 보기", "outline")}${button("good", "알아요", "primary")}</div>`;
}
async function reveal() {
  if (page === "flip") {
    shown = true;
    render();
    return;
  }
  const id = ++run,
    req = board.request(),
    answer = $("#answer");
  const service = window.hanjaCore;
  if (!service) {
    answer.innerHTML = `<div class="big han">${req.target}</div><p>직접 비교하고 학습 결과를 골라 주세요.</p>${ratings()}`;
    return;
  }
  answer.textContent = "진단 중…";
  try {
    const res = await service.diagnose(req);
    if (run !== id) return;
    if (
      res.requestId !== req.requestId ||
      res.version !== req.version ||
      !["correct", "accepted_variant", "abstain", "incorrect"].includes(
        res.status,
      )
    )
      throw Error();
    board.highlight(res.findings);
    answer.innerHTML =
      `<p>${esc(res.messageKo)}</p>` +
      res.findings
        .map((f, i) =>
          button(
            "finding:" + i,
            esc(f.observed) + " → " + esc(f.expected),
            "outline",
          ),
        )
        .join("") +
      (res.status === "abstain"
        ? button("clear", "다시 쓰기", "primary")
        : button(
            res.status === "incorrect" ? "bad" : "good",
            "다음",
            "primary",
          ));
    answer
      .querySelectorAll('[data-act^="finding:"]')
      .forEach(
        (b, i) => (b.onclick = () => board.highlight([res.findings[i]])),
      );
  } catch {
    if (id === run)
      answer.innerHTML = button("reveal", "진단 실패 · 다시 시도", "outline");
  }
}
function finish(ok, advance = true) {
  const c = deck[pos];
  if (page === "flip") db.plan[c.id] = schedule(db.plan[c.id], ok);
  if (ok) score++;
  db.review = db.review.filter((x) => x !== c.id);
  if (!ok) db.review.unshift(c.id);
  db.log.unshift({ day: dateKey(), term: c.term, mode: page, ok });
  db.log.length = Math.min(db.log.length, 500);
  save();
  pos++;
  if (advance) next();
  else {
    side();
    drawIcons();
  }
}
function settings(body) {
  body.innerHTML = `<article class="settings"><h2>자동 넘김</h2><label>순회 간격<select name="seconds">${[3, 5, 10, 30, 60].map((n) => `<option value="${n}" ${db.seconds === n ? "selected" : ""}>${n}초</option>`).join("")}</select></label><h2>내 자료 가져오기</h2><p>기본 카드 ${cards.length + words.length}개 · 추가한 카드 ${db.extra.length}개</p><p>한자, 한자어, 사자성어, 반대 한자, 반대어 JSON 파일을 추가하세요. 같은 분류와 표기의 카드는 건너뜁니다.</p><pre>[{"category":"한자","term":"川","reading":"천","meaning":"내"}]</pre><input type="file" id="file" accept="application/json,.json"><p role="status" id="importInfo"></p><h2>학습 자료 출처</h2><p>한국어문회 배정 한자 · rycont/hanja-grade-dataset<br>교육용 한자 학교 구분 · hanja1800/hanja1800.github.io</p><h2>저장 방식</h2><p>자유 필기는 이 탭을 닫거나 새로고침하면 사라집니다. 한자 노트, 암기 일정, 북마크, 복습 목록과 최근 학습 500건은 이 기기에 저장합니다.</p></article>`;
  body.querySelector("[name=seconds]").onchange = (e) => {
    db.seconds = Number(e.target.value);
    save();
  };
  $("#file").onchange = async (e) => {
    const file = e.target.files[0],
      info = $("#importInfo");
    if (!file) return;
    try {
      if (file.size > 4000000) throw Error("4 MB 이하의 파일을 사용하세요.");
      const raw = (await file.text())
        .replace(/^\uFEFF/, "")
        .replace(/"(?:\\.|[^"\\])*"|\/\/[^\r\n]*/g, (v) =>
          v.startsWith("//") ? "" : v,
        );
      const incoming = importCards(JSON.parse(raw));
      const keys = new Set(all().map((c) => c.category + c.term));
      const extra = incoming.filter((c) => {
        const k = c.category + c.term;
        if (keys.has(k)) return false;
        keys.add(k);
        return true;
      });
      db.extra.push(
        ...extra.map((c) => ({ ...c, id: "custom" + crypto.randomUUID() })),
      );
      save();
      if (info.isConnected) {
        settings(body);
        $("#importInfo").textContent = extra.length + "개 추가 완료";
      }
    } catch (err) {
      info.textContent =
        err instanceof SyntaxError ? "JSON 형식을 확인하세요." : err.message;
    }
  };
}
function toggle(arr, id) {
  if (arr.includes(id)) arr.splice(arr.indexOf(id), 1);
  else arr.push(id);
  save();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-act]");
  if (!b || b.disabled) return;
  const [a, id] = b.dataset.act.split(":");
  if (a === "expand") {
    if (expanded.has(id)) expanded.delete(id);
    else expanded.add(id);
    side();
    drawIcons();
    $(`[data-act="expand:${id}"]`).focus({ preventScroll: true });
    return;
  }
  if (a === "editMethod") return editMethod();
  if (a === "cycleNote") return noteDialog(deck[pos].term);
  if (a === "journal") return noteDialog();
  if (a === "detailNote") return noteDialog(detail.term);
  if (a === "quickNote") {
    const c = deck[selected ? pos - 1 : pos];
    return noteDialog(
      c &&
        (selected ||
          (!["word", "write"].includes(page) &&
            !(page === "flip" && !shown && c.category.startsWith("반대"))))
        ? c.term
        : "",
    );
  }
  if (a === "pack") return beginPack(id);
  if (a === "star") {
    toggle(db.saved, id);
    document
      .querySelectorAll(`[data-act="star:${id}"]`)
      .forEach((el) => el.setAttribute("aria-pressed", db.saved.includes(id)));
    if (page === "saved") list();
    return;
  }
  if (a === "detail") return showDetail(find(id));
  if (a === "reviewToggle") {
    toggle(db.review, detail.id);
    side();
    list();
  }
  if (modal.open) modal.close();
  if (modes.some((m) => m[0] === a)) return start(a);
  if (nav.some((n) => n[0] === a)) {
    page = a;
    query = "";
    filter = "전체";
    window.scrollTo(0, 0);
  } else
    switch (a) {
      case "courseList":
        page = "library";
        query = "";
        filter = "내 과정";
        window.scrollTo(0, 0);
        break;
      case "practice": {
        const pool = quizHanja();
        const first = pool.find((c) => c.id === id);
        return start(
          "write",
          first
            ? [first, ...mix(pool.filter((c) => c.id !== id)).slice(0, 9)]
            : [],
        );
      }
      case "shuffle":
        featured =
          mix(quizHanja().filter((c) => c.id !== featured.id))[0] || featured;
        db.drawn = [featured.id, ...db.drawn.filter((x) => x !== featured.id)];
        save();
        break;
      case "drawn":
        if (db.drawn.length) return start("flip", db.drawn.map(find));
        return alert("홈에서 다른 한자를 뽑아 보세요.");
      case "filter":
        filter = id;
        break;
      case "more":
        return list(Number(id));
      case "studyList":
        return start("flip", matches());
      case "repeat":
        return start(page, deck, activePack);
      case "clear":
      case "undo":
        return board[a]();
      case "reveal":
        return reveal();
      case "bad":
      case "good":
        return finish(a === "good");
      case "pick": {
        if (selected) return;
        selected = id;
        const answer = deck[pos];
        document.querySelectorAll(".options button").forEach((el) => {
          el.disabled = true;
          if (el.dataset.act === "pick:" + answer.id) el.classList.add("right");
          else if (el === b) el.classList.add("wrong");
        });
        const ok = id === answer.id;
        finish(ok, false);
        $("#feedback").innerHTML =
          `<p>${ok ? "정답입니다." : "정답은 " + esc(gloss(answer)) + "입니다."}</p>${button("advance", "다음 " + icon("arrow-right"), "primary")}`;
        drawIcons();
        return;
      }
      case "advance":
        return next();
      default:
        return;
    }
  run++;
  render();
});
render();
