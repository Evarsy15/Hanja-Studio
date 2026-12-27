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
const schools = ["중학교", "고등학교", "전체"];
function courseType(p) {
  return p.course || (grades.includes(p.grade) ? "exam" : "free");
}
function courseTitle(p) {
  if (courseType(p) === "school") return "교육용 · " + p.school;
  return courseType(p) === "exam" ? "어문회 · " + p.grade : free;
}
function coursePool(rows, p) {
  if (courseType(p) === "school")
    return rows.filter(
      (c) =>
        c.category === "한자" &&
        c.school &&
        (p.school === "전체" || c.school === p.school),
    );
  return gradePool(
    rows,
    courseType(p) === "exam" ? p.grade : free,
    p.cumulative,
  );
}
function radio(name, value, label, current) {
  return `<label><input type="radio" name="${name}" value="${value}" ${current === value ? "checked" : ""}><span>${label}</span>${icon("check")}</label>`;
}
function profile(body) {
  art ??= panorama();
  const current = db.course || (db.grade ? courseType(db) : "exam");
  const label = db.nickname || "학습자";
  body.innerHTML = `<form class="profile-form">
  <div class="identity" style="background-image:url(${art})">
    <span class="avatar" aria-hidden="true">${esc([...label][0])}</span>
    <label>닉네임<input name="nickname" maxlength="16" placeholder="학습자" autocomplete="nickname" value="${esc(db.nickname || "")}"></label>
  </div>
  <fieldset><legend>학습 과정</legend>
    <div class="course-grid tracks">${[
      ["exam", "한국어문회"],
      ["school", "교육용 한자"],
      ["free", free],
    ]
      .map(([value, label]) => radio("course", value, label, current))
      .join("")}</div>
  </fieldset>
  <fieldset id="exam"><legend>목표 급수</legend>
    <div class="course-grid">${grades.map((g) => radio("grade", g, g, grades.includes(db.grade) ? db.grade : grades[0])).join("")}</div>
  </fieldset>
  <fieldset id="school"><legend>한문 교육용 기초 한자</legend>
    <p>중학교 900자와 고등학교 900자를 따로 또는 함께 학습합니다.</p>
    <div class="course-grid tracks">${schools.map((g) => radio("school", g, g, db.school || schools[0])).join("")}</div>
  </fieldset>
  <div class="scope"><label><input name="cumulative" type="checkbox" ${db.cumulative ? "checked" : ""}>하위 급수도 함께 학습</label><output aria-live="polite"></output></div>
  <fieldset class="rotation"><legend>기본 암기 방식</legend>
    <div class="targets">${radio("defaultMode", "spaced", "간격 반복", db.method)}${radio("defaultMode", "cycle", "범위 순회", db.method)}</div>
  </fieldset>
  <fieldset><legend>하루 학습 목표</legend><div class="targets">${[5, 10, 20, 30].map((n) => `<label><input type="radio" name="goal" value="${n}" ${db.goal === n ? "checked" : ""}>${n}개</label>`).join("")}</div></fieldset>
  <div class="profile-bottom"><p>이 브라우저에 저장되며, 과정을 바꿔도 이전 기록은 유지됩니다.</p>
    <button type="submit" class="primary">${db.grade ? "변경 사항 저장" : "저장하고 시작하기"}</button></div>
  </form>`;
  const form = $(".profile-form"),
    { nickname, course, school, grade, cumulative, goal } = form.elements;
  const selection = () => ({
    course: course.value,
    school: school.value,
    grade: grade.value,
    cumulative: grade.value !== grades[0] && cumulative.checked,
  });
  const update = () => {
    const p = selection();
    $("#exam").hidden = p.course !== "exam";
    $("#school").hidden = p.course !== "school";
    cumulative.closest("label").hidden = p.course !== "exam";
    cumulative.disabled = p.grade === grades[0];
    const n = coursePool(all(), p).length;
    form.querySelector(".scope output").textContent =
      courseTitle(p) + " · " + n.toLocaleString("ko-KR") + "자";
    form.querySelector(".avatar").textContent =
      [...nickname.value.trim()][0] || "학";
  };
  form.oninput = update;
  update();
  form.onsubmit = (e) => {
    e.preventDefault();
    Object.assign(db, {
      nickname: nickname.value.trim(),
      ...selection(),
      goal: Number(goal.value),
      method: form.elements.defaultMode.value,
    });
    save();
    featured = firstCard();
    page = "home";
    window.scrollTo(0, 0);
    render();
  };
}
