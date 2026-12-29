const mix = (arr) => {
  let a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
// Common vocabulary until the dictionary provides course-specific entries.
const words = [
  ["學校", "학교", "학생이 모여 배우는 곳"],
  ["學生", "학생", "학교에서 배우는 사람"],
  ["先生", "선생", "학생을 가르치는 사람"],
  ["敎室", "교실", "수업을 하는 방"],
  ["大學", "대학", "고등 교육 기관"],
  ["父母", "부모", "아버지와 어머니"],
  ["兄弟", "형제", "형과 아우"],
  ["國民", "국민", "한 나라를 구성하는 사람들"],
  ["韓國", "한국", "대한민국의 줄임말"],
  ["軍人", "군인", "군대에서 복무하는 사람"],
  ["東西", "동서", "동쪽과 서쪽"],
  ["南北", "남북", "남쪽과 북쪽"],
  ["山水", "산수", "산과 물이 어우러진 경치"],
  ["年月", "연월", "해와 달"],
  ["白日", "백일", "밝게 빛나는 해"],
  ["中年", "중년", "청년과 노년 사이의 나이"],
  ["長女", "장녀", "첫째 딸"],
  ["外國", "외국", "자기 나라 밖의 다른 나라"],
  ["大門", "대문", "집으로 드나드는 큰 문"],
  ["國王", "국왕", "나라를 다스리는 임금"],
  ["時間", "시간", "어떤 때부터 다른 때까지의 길이"],
  ["空間", "공간", "어떤 물체가 차지할 수 있는 자리"],
  ["讀書", "독서", "책을 읽는 일"],
  ["圖書", "도서", "그림과 책을 통틀어 이르는 말"],
  ["漢字", "한자", "중국에서 만들어진 표의 문자"],
  ["文字", "문자", "말을 적는 기호"],
  ["言語", "언어", "생각이나 느낌을 나타내는 말과 글"],
  ["文章", "문장", "완결된 내용을 나타내는 글의 단위"],
  ["文化", "문화", "사회의 생활양식과 그 산물"],
  ["歷史", "역사", "인류 사회가 변해 온 과정"],
  ["自然", "자연", "사람의 힘을 더하지 않은 본래의 상태"],
  ["地球", "지구", "우리가 살고 있는 행성"],
  ["太陽", "태양", "지구가 도는 중심별"],
  ["海水", "해수", "바닷물"],
  ["空氣", "공기", "지구를 둘러싼 기체"],
  ["森林", "삼림", "나무가 빽빽한 숲"],
  ["天氣", "천기", "하늘의 기운이나 날씨"],
  ["火山", "화산", "마그마가 분출하는 산"],
  ["地下", "지하", "땅 아래"],
  ["道路", "도로", "사람과 차가 다니는 길"],
  ["交通", "교통", "사람이나 물건이 오가는 일"],
  ["自轉車", "자전거", "페달을 밟아 달리는 두 바퀴 탈것"],
  ["自動車", "자동차", "원동기의 힘으로 도로를 달리는 차"],
  ["圖書館", "도서관", "책을 모아 열람하고 빌릴 수 있는 곳"],
  ["運動場", "운동장", "운동이나 경기를 하는 넓은 마당"],
  ["地下鐵", "지하철", "주로 땅 아래로 다니는 철도"],
  ["博物館", "박물관", "유물과 자료를 수집하고 전시하는 곳"],
  ["美術館", "미술관", "미술 작품을 전시하는 곳"],
  ["病院", "병원", "환자를 진료하고 치료하는 곳"],
  ["藥局", "약국", "약을 조제하고 판매하는 곳"],
].map(([term, reading, meaning]) => ({
  id: "word-" + term,
  category: "한자어",
  term,
  reading,
  meaning,
}));

function wordPool(pool, candidates = words) {
  const terms = new Set(pool.map((c) => c.term.normalize()));
  return candidates.filter((w) =>
    [...w.term].every((ch) => terms.has(ch.normalize())),
  );
}
function accepts(mode, c, input) {
  const clean = (s) => s.normalize().replace(/\s+/g, "");
  const answer = clean(input);
  if (!answer) return false;
  if (mode === "word") return answer === clean(c.term);
  if (mode !== "huneum") return false;
  return c.meaning
    .split(/[,/]/)
    .some((m) =>
      [m, m.replace(/\[[^\]]*\]|\([^)]*\)/g, "")].some(
        (v) => clean(v) && clean(v + c.reading) === answer,
      ),
    );
}
function shortAnswer(area, c) {
  const word = page === "word";
  const label = word ? "한자 입력" : "훈음 입력";
  area.innerHTML =
    (word
      ? `<h2>${c.reading}</h2><p>${c.meaning}</p>
  <div class="word-boards">${[...c.term].map((_, i) => `<div class="board"><canvas width="800" height="800" aria-label="${i + 1}번째 글자"></canvas></div>`).join("")}</div>
  <div class="actions ink-tools">${button("undo", "한 획 취소", "link")}${button("clear", "지우기", "link")}${button("compare", "직접 비교", "outline")}</div>`
      : `<div class="big han">${esc(c.term)}</div>`) +
    `<form class="short"><input aria-label="${label}" placeholder="${label}" autocomplete="off" maxlength="100" required><button class="primary" type="submit">채점</button></form>
  <div id="feedback" aria-live="polite"><button type="button" class="link">모르겠어요</button></div>`;
  const form = area.querySelector("form"),
    input = form.querySelector("input"),
    feedback = $("#feedback");
  if (word) {
    const history = [];
    const canvases = [...area.querySelectorAll("canvas")];
    const tools = area.querySelectorAll(".ink-tools button");
    let busy = false;
    const update = () =>
      tools.forEach((b) => (b.disabled = busy || !history.length));
    const pads = canvases.map((canvas, index) => {
      let previous = 0;
      return bindBoard(canvas, "", (count, drawing) => {
        if (count > previous) history.push(index);
        previous = count;
        busy = drawing;
        update();
      });
    });
    board = {
      undo() {
        if (history.length) pads[history.pop()].undo();
      },
      clear() {
        history.length = 0;
        pads.forEach((p) => p.clear());
      },
    };
    area.querySelector('[data-act="compare"]').onclick = () => {
      form.hidden = true;
      area.querySelector(".ink-tools").hidden = true;
      canvases.forEach((el) => (el.style.pointerEvents = "none"));
      feedback.innerHTML = `<h2 class="han">${c.term}</h2>${ratings()}`;
    };
  } else input.focus({ preventScroll: true });
  feedback.querySelector("button").onclick = () => submit(true);
  form.onsubmit = (e) => {
    e.preventDefault();
    if (input.value.trim()) submit(false);
  };
  function submit(skip) {
    if (form.hidden || selected) return;
    selected = "submitted";
    const ok = !skip && accepts(page, c, input.value);
    const answer = word ? c.term : gloss(c);
    form.querySelectorAll("input,button").forEach((el) => (el.disabled = true));
    if (word) {
      area.querySelector(".ink-tools").hidden = true;
      area
        .querySelectorAll("canvas")
        .forEach((el) => (el.style.pointerEvents = "none"));
    }
    finish(ok, false);
    feedback.innerHTML = `<p>${ok ? "정답" : "오답"} · ${esc(answer)}</p>${button("advance", "다음", "primary")}`;
    feedback.querySelector("button").focus();
  }
}

// Keep the sheet in memory when switching screens. Never persist raw strokes.
let sheet;
function notebook(body) {
  if (!sheet) {
    const paper = document.createElement("div");
    paper.innerHTML = `<div class="bar"><small>이 탭에서만 유지</small><div class="actions">${button("undo", icon("undo-2") + "한 획 취소", "link")}${button("clear", icon("trash-2") + "지우기", "link")}</div></div><canvas class="paper" width="2000" height="1400" aria-label="자유 필기장"></canvas>`;
    const pad = bindBoard(
      paper.querySelector("canvas"),
      "",
      (count, busy) => {
        paper
          .querySelectorAll("button")
          .forEach((b) => (b.disabled = busy || !count));
      },
      1000,
      700,
      4,
    );
    sheet = { paper, pad };
  }
  board = sheet.pad;
  body.append(sheet.paper);
}

// Both questions and distractors use the same ordered slice as the Hanja deck.
function quizScope(rows, profile, mode) {
  const course = coursePool(rows, profile);
  const cycle = packMethod(profile, "한자") === "cycle";
  const range = cycleRange(
    course.length,
    cycle ? profile.ranges[rangeKey(profile)] : undefined,
  );
  const pool = course.slice(range.from - 1, range.to);
  const lower = courseType(profile) === "exam" && profile.cumulative;
  const label = [
    courseTitle(profile),
    lower && "하위 급수 포함",
    cycle && `${range.from}–${range.to}번`,
    `${pool.length}자`,
  ]
    .filter(Boolean)
    .join(" · ");
  if (mode === "word") {
    const vocabulary = rows.filter((c) => c.category === "한자어");
    const wordCycle = packMethod(profile, "한자어") === "cycle";
    const saved = wordCycle && profile.ranges[packKey(profile, "한자어")];
    const { from, to } = cycleRange(vocabulary.length, saved || undefined);
    const eligible = wordPool(pool, vocabulary.slice(from - 1, to));
    const suffix = saved ? ` · 한자어 ${from}–${to}번` : "";
    return {
      pool: eligible,
      label: label + suffix + ` · ${eligible.length}단어`,
    };
  }
  return { pool, label };
}
function choiceOptions(answer, pool, format) {
  const choices = new Map([[format(answer), answer]]);
  for (const x of pool) {
    if (x.term !== answer.term && !choices.has(format(x)))
      choices.set(format(x), x);
    if (choices.size === 4) break;
  }
  return [...choices.values()];
}
