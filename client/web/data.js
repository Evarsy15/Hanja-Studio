// JSON.parse를 마친 배열만 받는다. 한국어문회 급수 표기가 있는 단일 한자는 과정 선택에 포함한다.
function importCards(value) {
  if (!Array.isArray(value) || !value.length || value.length > 10000) {
    throw new Error("카드 1~10,000개가 담긴 배열을 선택해 주세요.");
  }
  const result = [];
  const categories = ["한자", "사자성어", "반대 한자", "반대어"];
  for (const [index, item] of value.entries()) {
    function fail(reason) {
      throw new Error(index + 1 + "번째 항목: " + reason);
    }
    function text(input, field, limit = 200) {
      if (
        typeof input !== "string" ||
        !input.trim() ||
        input.length > limit ||
        /[<>\x00-\x1F\x7F\u202A-\u202E\u2066-\u2069]/u.test(input)
      ) {
        fail(
          field +
            " 값을 확인하세요. 일반 텍스트 " +
            limit +
            "자 이내로 입력해 주세요.",
        );
      }
      return input.trim();
    }
    function record(entry) {
      if (!entry || typeof entry !== "object" || Array.isArray(entry))
        fail("카드 객체가 필요합니다.");
    }
    function parseMeaning(input) {
      // 옛 형식은 훈음 쌍 목록을 작은따옴표로 직렬화한다. 허용한 문자열만 JSON으로 변환한다.
      if (typeof input === "string" && input.trimStart().startsWith("[")) {
        if (input.length > 2048) fail("훈음 정보가 너무 깁니다.");
        try {
          input = JSON.parse(input.replace(/'([^'\\"]*)'/gu, '"$1"'));
        } catch {
          fail("훈음 목록의 괄호와 따옴표를 확인하세요.");
        }
      }
      if (!Array.isArray(input)) return text(input, "뜻");
      if (!input.length || input.length > 32)
        fail("훈음 목록의 개수를 확인하세요.");
      const glosses = input.map((pair) => {
        if (
          !Array.isArray(pair) ||
          pair.length !== 2 ||
          !pair.every(
            (part) =>
              Array.isArray(part) && part.length > 0 && part.length <= 16,
          )
        )
          fail("훈과 음은 각각 목록으로 묶어 주세요.");
        pair[1].forEach((sound) => text(sound, "음", 32));
        return pair[0].map((gloss) => text(gloss, "훈")).join(", ");
      });
      return text(glosses.join(" / "), "뜻");
    }
    function legacy(entry) {
      record(entry);
      return [
        text(entry.hanja, "한자", 32),
        text(entry.sound, "음", 32),
        parseMeaning(entry.meaning),
      ];
    }
    function add(category, term, reading, meaning) {
      if (!categories.includes(category)) fail("지원하지 않는 분류입니다.");
      if (result.length >= 10000)
        fail("반대 항목을 펼친 뒤 카드가 10,000개를 넘습니다.");
      const parts = term.split(/\s*↔\s*/u);
      const count = category.startsWith("반대") ? 2 : 1;
      if (
        parts.length !== count ||
        parts.some((part) => !/^\p{Script=Han}+$/u.test(part))
      ) {
        fail("한자 표기를 확인하세요. 반대 항목의 구분자는 ↔입니다.");
      }
      const lengths = parts.map((part) => Array.from(part).length);
      if (
        lengths.some((n) =>
          category === "반대어"
            ? n < 2
            : n !== (category === "사자성어" ? 4 : 1),
        )
      ) {
        fail("분류와 한자 수가 일치하지 않습니다.");
      }
      const grade = String(item.grade ?? item.level ?? "")
        .trim()
        .replace(/II$/, "Ⅱ");
      result.push({
        ...(category === "한자" && grades.includes(grade) ? { grade } : {}),
        id: "import-" + (result.length + 1),
        term: parts.join(" ↔ "),
        reading,
        meaning,
        category,
      });
    }
    record(item);
    if (Object.hasOwn(item, "term")) {
      add(
        item.category,
        text(item.term, "한자", 68),
        text(item.reading, "음", 68),
        text(item.meaning, "뜻", 404),
      );
      continue;
    }
    const base = legacy(item);
    if (!Object.hasOwn(item, "opposite")) {
      add(Array.from(base[0]).length === 1 ? "한자" : "사자성어", ...base);
      continue;
    }
    if (!Array.isArray(item.opposite) || !item.opposite.length)
      fail("opposite에 반대 항목을 하나 이상 넣어 주세요.");
    for (const other of item.opposite) {
      const second = legacy(other);
      const category =
        Array.from(base[0]).length === 1 ? "반대 한자" : "반대어";
      add(category, ...base.map((part, i) => part + " ↔ " + second[i]));
    }
  }
  return result;
}
