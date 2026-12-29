const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const {
  cards,
  importCards,
  bindBoard,
  grades,
  gradePool,
  coursePool,
  words,
  wordPool,
  accepts,
  schedule,
  dueCards,
  studyGroups,
  rangeKey,
  cycleRange,
  stepRange,
  packKey,
  packMethod,
  quizScope,
  choiceOptions,
  mix,
} = vm.runInNewContext(
  fs.readFileSync("profile.js", "utf8") +
    "\n" +
    fs.readFileSync("data.js", "utf8") +
    "\n" +
    fs.readFileSync("pen.js", "utf8") +
    "\n" +
    fs.readFileSync("quizzes.js", "utf8") +
    "\n" +
    fs.readFileSync("study.js", "utf8") +
    "\n" +
    fs.readFileSync("cycle.js", "utf8") +
    "\n;({cards,importCards,bindBoard,grades,gradePool,coursePool,words,wordPool,accepts,schedule,dueCards,studyGroups,rangeKey,cycleRange,stepRange,packKey,packMethod,quizScope,choiceOptions,mix})",
  { crypto, structuredClone, cards: require("./catalog.cjs") },
);
test("bundled data round trips without duplicates", () => {
  assert.equal(importCards(cards).length, 6002);
  assert.equal(new Set(cards.map((c) => c.id)).size, cards.length);
});
test("legacy paired characters and invalid imports", () => {
  const entry = {
    hanja: "開",
    sound: "개",
    meaning: "[[['열'], ['개']]]",
    opposite: [{ hanja: "閉", sound: "폐", meaning: "닫을" }],
  };
  assert.equal(importCards([entry])[0].term, "開 ↔ 閉");
  assert.throws(() => importCards([{ ...entry, hanja: "<script>" }]));
  assert.throws(() => importCards([]));
});
test("pen coordinates, undo, cancellation, and immutable snapshots", () => {
  const ctx = new Proxy({}, { get: () => () => {} });
  const el = {
    width: 1000,
    height: 1000,
    getContext: () => ctx,
    setPointerCapture() {},
    getBoundingClientRect: () => ({
      left: 20,
      top: 10,
      width: 250,
      height: 250,
    }),
  };
  const pen = bindBoard(el, "山", () => {});
  const e = {
    isPrimary: true,
    button: 0,
    pointerId: 1,
    clientX: 145,
    clientY: 135,
    timeStamp: 10,
  };
  el.onpointerdown(e);
  el.onpointerup({ ...e, timeStamp: 30, clientX: 400 });
  const req = pen.request();
  assert.deepEqual(req.strokes[0].points, [
    { x: 250, y: 250, tMs: 0 },
    { x: 500, y: 250, tMs: 20 },
  ]);
  el.onpointerdown({ ...e, timeStamp: 40 });
  el.onpointercancel(e);
  assert.equal(pen.request().strokes.length, 1);
  pen.undo();
  assert.equal(pen.request().strokes.length, 0);
  assert.equal(req.strokes.length, 1);
});
test("15 exam grades include distinct quiz choices and optional lower levels", () => {
  assert.equal(grades.length, 15);
  let total = 0;
  for (const grade of grades) {
    const own = gradePool(cards, grade, false);
    assert.ok(new Set(own.map((x) => x.meaning + x.reading)).size >= 4);
    assert.ok(own.every((c) => c.grade === grade));
    total += own.length;
    assert.equal(gradePool(cards, grade, true).length, total);
  }
  assert.equal(total, 5978);
  assert.equal(gradePool(cards, undefined, false).length, total);
});
test("imports keep grade II, ungraded cards only join free practice", () => {
  const items = importCards([
    { ...cards[0], grade: "7급II" },
    { ...cards[1], grade: undefined },
  ]);
  assert.equal(gradePool(items, "7급Ⅱ", false).length, 1);
  assert.equal(gradePool(items, "특급", true).length, 1);
  assert.equal(gradePool(items, "자유 학습", false).length, 2);
});
test("school stages partition the 1800 characters and preserve legacy profiles", () => {
  const pool = (school) =>
    coursePool(cards, {
      course: "school",
      school,
      grade: "8급",
      cumulative: true,
    });
  const middle = pool("중학교"),
    high = pool("고등학교");
  assert.equal(middle.length, 900);
  assert.equal(high.length, 900);
  assert.equal(
    new Set([...middle, ...high].map((c) => c.term.normalize())).size,
    1800,
  );
  assert.equal(pool("전체").length, 1800);
  assert.equal(
    coursePool(cards, { grade: "7급Ⅱ", cumulative: true }).length,
    100,
  );
  assert.equal(
    coursePool(cards, { course: "free", grade: "8급" }).length,
    5978,
  );
  for (const c of require("../../data/samples.json")) {
    assert.equal(cards.find((x) => x.id === c.id).term, c.term);
  }
});
test("word prompts and grade membership", () => {
  assert.equal(new Set(words.map((c) => c.id)).size, 50);
  assert.equal(wordPool(cards).length, 50);
  const beginner = wordPool(gradePool(cards, "8급", false));
  assert.ok(beginner.length >= 10);
  assert.ok(beginner.some((c) => c.term === "學校"));
  assert.ok(!beginner.some((c) => c.term === "讀書"));
});
test("huneum requires both a matching meaning and reading", () => {
  const c = { term: "間", meaning: "사이, 틈[隙]", reading: "간" };
  for (const input of ["사이 간", "틈간", " 틈 간 ".normalize("NFD")]) {
    assert.ok(accepts("huneum", c, input));
  }
  for (const input of ["간", "틈", "간 틈", "틈 강", "다른 간", " "]) {
    assert.ok(!accepts("huneum", c, input));
  }
});
test("written words require the correct characters in order", () => {
  assert.ok(accepts("word", words[0], "學 校"));
  assert.ok(!accepts("word", words[0], "학교"));
  assert.ok(!accepts("word", words[0], "校學"));
});
test("study categories use the selected Hanja course and separate vocabulary", () => {
  const sets = studyGroups(
    [...cards, ...words],
    gradePool(cards, "8급", false),
    {},
  );
  for (const [k, n] of Object.entries({
    한자: 50,
    한자어: 50,
    사자성어: 8,
    "반대 한자": 8,
    반대어: 8,
  })) {
    assert.equal(sets.get(k).length, n);
    assert.ok(sets.get(k).every((c) => c.category === k));
  }
});
test("review scheduling prioritizes due cards without advancing early repeats", () => {
  const day = 86400000;
  const first = schedule(null, true, 0);
  assert.equal(first.due, day);
  assert.equal(schedule(first, true, 100).due, day);
  assert.equal(schedule(first, true, day).due, 4 * day);
  const retry = schedule(first, false, 0);
  assert.equal(retry.due, 600000);
  const rows = [{ id: "a" }, { id: "b" }, { id: "new" }];
  assert.equal(dueCards(rows, { a: first, b: retry }, 599999).length, 0);
  assert.deepEqual(dueCards(rows, { a: first, b: retry }, day), [
    rows[1],
    rows[0],
  ]);
});

test("word cards round-trip as vocabulary rather than idioms", () => {
  assert.equal(importCards(words)[0].category, "한자어");
  assert.throws(() => importCards([{ ...words[0], term: "學" }]));
});
test("inclusive cycle ranges wrap, resume and handle a single card", () => {
  const r = cycleRange(50, { from: 3, to: 5, current: 5 });
  assert.equal(stepRange(r, 1), 3);
  assert.equal(stepRange({ ...r, current: 3 }, -1), 5);
  assert.equal(stepRange(cycleRange(50, { from: 5, to: 5 }), 1), 5);
  assert.equal(cycleRange(50, { from: 4, to: 7, current: 10 }).current, 4);
  assert.equal(cycleRange(4, r).to, 4);
  assert.notEqual(
    rangeKey({ grade: "7급" }),
    rangeKey({ grade: "7급", cumulative: true }),
  );
});
test("decks follow the profile default unless explicitly overridden", () => {
  const p = { grade: "8급", method: "cycle", methods: {} };
  assert.equal(packKey(p, "한자"), rangeKey(p));
  for (const k of ["한자", "한자어", "사자성어", "반대 한자", "반대어"])
    assert.equal(packMethod(p, k), "cycle");
  assert.equal(packMethod(p, "복습할 카드"), "spaced");
  assert.equal(packMethod(p, "가져온 자료"), "spaced");
  p.methods[packKey(p, "한자")] = "spaced";
  assert.equal(packMethod(p, "한자"), "spaced");
  assert.equal(packMethod({ ...p, grade: "7급" }, "한자"), "cycle");
  p.methods[packKey(p, "사자성어")] = "cycle";
  p.method = "spaced";
  assert.equal(packMethod(p, "사자성어"), "cycle");
  assert.equal(packMethod(p, "한자어"), "spaced");
  delete p.methods[packKey(p, "사자성어")];
  assert.equal(packMethod(p, "사자성어"), "spaced");
});
test("multiple choice uses the active course and inclusive range for every option", () => {
  for (const p of [
    { grade: "8급" },
    { grade: "7급", cumulative: true },
    { course: "school", school: "고등학교" },
    { course: "free" },
  ]) {
    const key = rangeKey(p);
    const profile = {
      ...p,
      methods: { [key]: "cycle" },
      method: "spaced",
      ranges: { [key]: { from: 3, to: 6, current: 4 } },
    };
    const course = coursePool(cards, profile);
    const { pool } = quizScope(cards, profile);
    assert.deepEqual(pool, course.slice(2, 6));
    for (const c of pool) {
      const options = choiceOptions(c, pool, (x) => x.meaning + x.reading);
      assert.ok(options.includes(c));
      assert.ok(options.every((x) => pool.includes(x)));
    }
    profile.methods[key] = "spaced";
    assert.deepEqual(quizScope(cards, profile).pool, course);
  }
});
test("small quiz ranges never borrow extra distractors", () => {
  const p = { grade: "8급", methods: {}, method: "cycle", ranges: {} };
  for (const n of [1, 2, 3, 4, 10]) {
    p.ranges[rangeKey(p)] = { from: 1, to: n };
    const { pool } = quizScope(cards, p);
    assert.equal(
      choiceOptions(pool[0], pool, (x) => x.term).length,
      Math.min(n, 4),
    );
  }
});
test("all quiz types share the same range and never fall back to unrelated words", () => {
  const rows = [...cards, ...words];
  const p = { grade: "8급", method: "cycle", methods: {}, ranges: {} };
  const key = rangeKey(p);
  p.ranges[key] = { from: 29, to: 30 };
  for (const mode of ["huneum", "write", "quiz"]) {
    assert.equal(
      quizScope(rows, p, mode)
        .pool.map((c) => c.term)
        .join(""),
      "學校",
    );
  }
  assert.deepEqual(
    Array.from(quizScope(rows, p, "word").pool, (c) => c.term),
    ["學校"],
  );
  p.ranges[key].to = 29;
  assert.equal(mix(quizScope(rows, p, "word").pool).length, 0);
  p.ranges[key].to = 30;
  p.ranges[packKey(p, "한자어")] = { from: 2, to: 4 };
  assert.equal(mix(quizScope(rows, p, "word").pool).length, 0);
  p.methods[packKey(p, "한자어")] = "spaced";
  assert.equal(quizScope(rows, p, "word").pool.length, 1);
});
