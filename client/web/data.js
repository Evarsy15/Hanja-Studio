// 직접 작성한 연습용 예시. 등급 및 교육과정의 배정 목록과는 독립적이다.
const cards = [
  ...[
    ["山", "산", "메"],
    ["水", "수", "물"],
    ["火", "화", "불"],
    ["木", "목", "나무"],
    ["金", "금", "쇠"],
    ["土", "토", "흙"],
    ["日", "일", "날"],
    ["月", "월", "달"],
    ["天", "천", "하늘"],
    ["地", "지", "땅"],
    ["人", "인", "사람"],
    ["心", "심", "마음"],
    ["口", "구", "입"],
    ["手", "수", "손"],
    ["足", "족", "발"],
    ["目", "목", "눈"],
    ["耳", "이", "귀"],
    ["力", "력", "힘"],
    ["父", "부", "아버지"],
    ["母", "모", "어머니"],
    ["子", "자", "아들"],
    ["女", "녀", "계집"],
    ["兄", "형", "형"],
    ["弟", "제", "아우"],
    ["一", "일", "한"],
    ["二", "이", "두"],
    ["三", "삼", "석"],
    ["四", "사", "넉"],
    ["五", "오", "다섯"],
    ["六", "륙", "여섯"],
    ["七", "칠", "일곱"],
    ["八", "팔", "여덟"],
    ["九", "구", "아홉"],
    ["十", "십", "열"],
    ["百", "백", "일백"],
    ["千", "천", "일천"],
    ["東", "동", "동녘"],
    ["西", "서", "서녘"],
    ["南", "남", "남녘"],
    ["北", "북", "북녘"],
    ["休", "휴", "쉴"],
    ["末", "말", "끝"],
    ["未", "미", "아닐"],
    ["本", "본", "근본"],
    ["學", "학", "배울"],
    ["校", "교", "학교"],
    ["書", "서", "글"],
    ["文", "문", "글월"],
  ].map((row) => ["한자", ...row]),
  ...[
    ["一石二鳥", "일석이조", "한 가지 일을 해서 두 가지 이득을 얻음"],
    ["溫故知新", "온고지신", "이미 배운 것을 되새겨 새로운 이치를 깨달음"],
    ["有備無患", "유비무환", "미리 준비하면 걱정할 일이 없음"],
    ["十匙一飯", "십시일반", "여럿이 조금씩 보태 한 사람을 도와줌"],
    ["東問西答", "동문서답", "물어본 내용과 상관없는 대답을 함"],
    ["同苦同樂", "동고동락", "어려움과 즐거움을 함께 나눔"],
    ["大器晩成", "대기만성", "큰 인물은 오랜 노력 끝에 이루어짐"],
    ["自業自得", "자업자득", "자신이 한 일의 결과를 자신이 받음"],
  ].map((row) => ["사자성어", ...row]),
  ...[
    ["大 ↔ 小", "대 ↔ 소", "클 ↔ 작을"],
    ["上 ↔ 下", "상 ↔ 하", "위 ↔ 아래"],
    ["左 ↔ 右", "좌 ↔ 우", "왼 ↔ 오른"],
    ["開 ↔ 閉", "개 ↔ 폐", "열 ↔ 닫을"],
    ["長 ↔ 短", "장 ↔ 단", "길 ↔ 짧을"],
    ["多 ↔ 少", "다 ↔ 소", "많을 ↔ 적을"],
    ["前 ↔ 後", "전 ↔ 후", "앞 ↔ 뒤"],
    ["入 ↔ 出", "입 ↔ 출", "들 ↔ 날"],
  ].map((row) => ["반대 한자", ...row]),
  ...[
    ["成功 ↔ 失敗", "성공 ↔ 실패", "뜻한 일을 이룸 ↔ 뜻한 일을 이루지 못함"],
    ["開始 ↔ 終了", "개시 ↔ 종료", "일을 시작함 ↔ 일을 끝냄"],
    ["增加 ↔ 減少", "증가 ↔ 감소", "수나 양이 늘어남 ↔ 수나 양이 줄어듦"],
    ["過去 ↔ 未來", "과거 ↔ 미래", "지나간 때 ↔ 앞으로 올 때"],
    [
      "贊成 ↔ 反對",
      "찬성 ↔ 반대",
      "의견에 동의함 ↔ 의견에 맞서 동의하지 않음",
    ],
    ["擴大 ↔ 縮小", "확대 ↔ 축소", "크기를 키움 ↔ 크기를 줄임"],
    ["出發 ↔ 到着", "출발 ↔ 도착", "목적지를 향해 떠남 ↔ 목적지에 닿음"],
    [
      "絶對 ↔ 相對",
      "절대 ↔ 상대",
      "다른 것에 의존하지 않음 ↔ 다른 것과의 관계에 따름",
    ],
  ].map((row) => ["반대어", ...row]),
].map(([category, term, reading, meaning], i) => ({
  id: "sample-" + (i + 1),
  term,
  reading,
  meaning,
  category,
}));

// JSON.parse를 마친 배열만 받는다. 옛 예시의 grade와 grade_seq는 학습 카드에 포함하지 않는다.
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
      result.push({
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
