const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { cards, importCards, bindBoard } = vm.runInNewContext(
  fs.readFileSync("data.js", "utf8") +
    "\n" +
    fs.readFileSync("pen.js", "utf8") +
    "\n;({cards,importCards,bindBoard})",
  { crypto, structuredClone, cards: require("../../data/samples.json") },
);
test("bundled data round trips without duplicates", () => {
  assert.equal(importCards(cards).length, 72);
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
