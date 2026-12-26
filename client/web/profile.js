const grades = [
  "8급",
  "7급Ⅱ",
  "7급",
  "6급Ⅱ",
  "6급",
  "5급Ⅱ",
  "5급",
  "4급Ⅱ",
  "4급",
  "3급Ⅱ",
  "3급",
  "2급",
  "1급",
  "특급Ⅱ",
  "특급",
];
const free = "자유 학습";
function gradePool(rows, grade, cumulative) {
  const level = grades.indexOf(grade);
  return rows.filter((c) => {
    if (c.category !== "한자") return false;
    const rank = grades.indexOf(c.grade);
    return (
      level < 0 || rank === level || (cumulative && rank >= 0 && rank < level)
    );
  });
}
function profile(body) {
  art ??= panorama();
  const current = db.grade || free;
  const label = db.nickname || "학습자";
  body.innerHTML = `<form class="profile-form">
  <div class="identity" style="background-image:url(${art})">
    <span class="avatar" aria-hidden="true">${esc([...label][0])}</span>
    <label>닉네임<input name="nickname" maxlength="16" placeholder="학습자" autocomplete="nickname" value="${esc(db.nickname || "")}"></label>
  </div>
  <fieldset><legend>한국어문회 목표 급수</legend>
   <p>준비하는 급수를 선택하세요. 현재 보유한 연습용 예시만 출제됩니다.</p>
   <div class="course-grid">${[...grades, free].map((g) => `<label><input type="radio" name="grade" value="${g}" ${current === g ? "checked" : ""}><span>${g}</span>${icon("check")}</label>`).join("")}</div>
  </fieldset>
  <div class="scope"><label><input name="cumulative" type="checkbox" ${db.cumulative ? "checked" : ""}>하위 급수도 함께 학습</label><output aria-live="polite"></output></div>
  <fieldset><legend>하루 학습 목표</legend><div class="targets">${[5, 10, 20, 30].map((n) => `<label><input type="radio" name="goal" value="${n}" ${db.goal === n ? "checked" : ""}>${n}개</label>`).join("")}</div></fieldset>
  <div class="profile-bottom"><p>이 브라우저에 저장되며, 과정을 바꿔도 이전 기록은 유지됩니다.</p>
    <button type="submit" class="primary">${db.grade ? "변경 사항 저장" : "저장하고 시작하기"}</button></div>
  </form>`;
  const form = $(".profile-form"),
    { nickname, grade, cumulative, goal } = form.elements;
  const update = () => {
    const g = grade.value;
    cumulative.disabled = g === free || g === grades[0];
    const n = gradePool(all(), g, cumulative.checked).length;
    form.querySelector("output").textContent = g + " · 연습 한자 " + n + "자";
    form.querySelector(".avatar").textContent =
      [...nickname.value.trim()][0] || "학";
  };
  form.oninput = update;
  update();
  form.onsubmit = (e) => {
    e.preventDefault();
    Object.assign(db, {
      nickname: nickname.value.trim(),
      grade: grade.value,
      cumulative: !cumulative.disabled && cumulative.checked,
      goal: Number(goal.value),
    });
    save();
    featured = hanja().find((c) => c.grade === db.grade) || hanja()[0];
    page = "home";
    window.scrollTo(0, 0);
    render();
  };
}
