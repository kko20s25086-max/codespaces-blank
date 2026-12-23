const STORAGE_KEY = "wrong-note-v1";
const WEEKLY_KEY = "wrong-note-weekly-v1";
const palette = [
  { bg: "#f0ebff", color: "#795ed2", dot: "#8a70df" },
  { bg: "#eaf6ff", color: "#5596c6", dot: "#69acd8" },
  { bg: "#fff2e7", color: "#d68a4d", dot: "#e9a363" },
  { bg: "#e9f7ef", color: "#4b9c71", dot: "#68bd8c" },
  { bg: "#fff0f3", color: "#cc7584", dot: "#df8e9b" },
  { bg: "#f0f1f5", color: "#737b91", dot: "#929bb0" },
];
const seedQuestions = [
  { id: "q1", subject: "컴퓨터 일반", text: "캐시 메모리의 적중률이 높아질수록 평균 기억장치 접근 시간은 어떻게 변하는가?", answer: "캐시 적중률이 높아지면 평균 기억장치 접근 시간은 짧아집니다. 캐시에서 데이터를 찾는 비율이 높아져 주기억장치 접근 횟수가 줄어들기 때문입니다.", memo: "적중률이 높을수록 성능이 좋아진다. 접근 시간은 감소!", date: "2026-12-22", mastered: false, reviews: 0 },
  { id: "q2", subject: "정보처리", text: "데이터베이스의 트랜잭션 ACID 특성 중 원자성(Atomicity)의 의미를 설명하시오.", answer: "트랜잭션의 연산은 모두 반영되거나 모두 반영되지 않아야 합니다. 일부만 실행되는 일은 없으며, 전부 성공하거나 전부 취소됩니다.", memo: "All or Nothing. 일관성(Consistency)과 혼동하지 않기.", date: "2026-12-21", mastered: false, reviews: 0 },
  { id: "q3", subject: "네트워크", text: "OSI 7계층에서 라우팅 기능을 담당하고 패킷을 전달하는 계층은?", answer: "네트워크 계층(Layer 3)입니다. IP 주소를 이용하여 목적지까지 경로를 설정하고 패킷을 전달합니다.", memo: "라우터는 네트워크 계층 장비, IP는 3계층 프로토콜.", date: "2026-12-20", mastered: true, reviews: 2 },
  { id: "q4", subject: "컴퓨터 일반", text: "운영체제의 페이지 교체 알고리즘 중 가장 오랫동안 사용되지 않은 페이지를 교체하는 방법은?", answer: "LRU(Least Recently Used) 알고리즘입니다. 가장 오랫동안 참조되지 않은 페이지를 교체 대상으로 선택합니다.", memo: "FIFO와 구분하기. FIFO는 메모리에 가장 먼저 들어온 페이지를 교체.", date: "2026-12-19", mastered: false, reviews: 1 },
  { id: "q5", subject: "정보처리", text: "SQL에서 그룹별 집계 결과에 조건을 적용할 때 사용하는 절은?", answer: "HAVING 절입니다. WHERE는 그룹화 이전의 행에 조건을 적용하고, HAVING은 GROUP BY로 묶은 그룹에 조건을 적용합니다.", memo: "WHERE → GROUP BY → HAVING → ORDER BY 순서 기억.", date: "2026-12-18", mastered: true, reviews: 3 },
];

function readStorage(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch (error) {
    console.error(`저장된 학습 데이터를 불러오지 못했습니다 (${key}).`, error);
    return fallback;
  }
}
let questions = readStorage(STORAGE_KEY, seedQuestions);
let weekly = readStorage(WEEKLY_KEY, { week: getWeekKey(), count: 0 });
if (!Array.isArray(questions)) questions = seedQuestions;
if (!weekly || typeof weekly !== "object" || typeof weekly.count !== "number") weekly = { week: getWeekKey(), count: 0 };
if (weekly.week !== getWeekKey()) weekly = { week: getWeekKey(), count: 0 };

let activeFilter = "all";
let activeSubject = "";
let reviewQueue = [];
let reviewIndex = 0;
let toastTimer;
const $ = (selector) => document.querySelector(selector);
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const subjects = () => [...new Set(questions.map((question) => question.subject).filter(Boolean))];
const subjectColor = (subject) => palette[Math.max(0, subjects().indexOf(subject)) % palette.length];
const isDue = (question) => !question.mastered;

function getWeekKey(date = new Date()) {
  const monday = new Date(date);
  const day = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - day);
  return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, "0")}-${String(monday.getDate()).padStart(2, "0")}`;
}
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(questions));
    localStorage.setItem(WEEKLY_KEY, JSON.stringify(weekly));
    return true;
  } catch (error) {
    console.error("학습 데이터를 저장하지 못했습니다.", error);
    showToast("저장에 실패했어요. 브라우저 저장 공간을 확인해 주세요.");
    return false;
  }
}
function formatDate(value) {
  const date = new Date(`${value}T00:00:00`);
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`;
}
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}
function renderSubjects() {
  const list = $("#subject-list");
  list.innerHTML = subjects().map((subject, index) => {
    const color = palette[index % palette.length];
    const count = questions.filter((question) => question.subject === subject).length;
    return `<button class="subject-item ${activeSubject === subject ? "selected" : ""}" data-subject="${escapeHTML(subject)}"><span class="subject-dot" style="background:${color.dot}"></span><span>${escapeHTML(subject)}</span><span class="subject-total">${count}</span></button>`;
  }).join("");
  list.querySelectorAll("[data-subject]").forEach((button) => button.addEventListener("click", () => {
    activeSubject = activeSubject === button.dataset.subject ? "" : button.dataset.subject;
    activeFilter = "all";
    setActiveTab("all");
    render();
  }));
  $("#subject-options").innerHTML = subjects().map((subject) => `<option value="${escapeHTML(subject)}"></option>`).join("");
}
function renderStats() {
  const due = questions.filter(isDue).length;
  const mastered = questions.length - due;
  const rate = questions.length ? Math.round((mastered / questions.length) * 100) : 0;
  $("#total-count").textContent = questions.length;
  $("#due-count").textContent = due;
  $("#mastered-count").textContent = mastered;
  $("#success-rate").textContent = rate;
  $("#rate-bar").style.width = `${rate}%`;
  $("#weekly-count").textContent = weekly.count;
  $("#nav-count").textContent = questions.length;
  $("#nav-count").style.display = questions.length ? "inline-flex" : "none";
  $("#tab-all-count").textContent = questions.length;
  $("#tab-due-count").textContent = due;
  $("#focus-title").textContent = due ? `복습이 필요한 문제 ${due}개가 있어요` : "오늘은 어떤 문제를 다시 풀어볼까요?";
  $("#focus-description").textContent = due ? "기억이 선명할 때 다시 풀어보면 오래 기억할 수 있어요." : "짧게 복습하는 습관이 합격에 가까워지는 가장 확실한 방법이에요.";
}
function filteredQuestions() {
  const query = $("#search-input").value.trim().toLocaleLowerCase();
  return [...questions].filter((question) => {
    if (activeFilter === "due" && !isDue(question)) return false;
    if (activeFilter === "mastered" && !question.mastered) return false;
    if (activeSubject && question.subject !== activeSubject) return false;
    return !query || `${question.text} ${question.answer} ${question.memo} ${question.subject}`.toLocaleLowerCase().includes(query);
  }).sort((a, b) => b.date.localeCompare(a.date));
}
function renderQuestions() {
  const results = filteredQuestions();
  $("#question-list").innerHTML = results.slice(0, activeFilter === "all" && !activeSubject && !$("#search-input").value ? 5 : results.length).map((question) => {
    const color = subjectColor(question.subject);
    return `<article class="question-row">
      <div class="question-main"><div class="question-meta"><span class="subject-chip" style="color:${color.color};background:${color.bg}">${escapeHTML(question.subject)}</span><span class="question-date">${formatDate(question.date)}</span></div><p class="question-text">${escapeHTML(question.text)}</p></div>
      <div class="question-row-actions"><span class="status-chip ${question.mastered ? "status-mastered" : "status-due"}">${question.mastered ? "✓ 정복했어요" : "↻ 복습 필요"}</span><button class="row-review" data-review="${escapeHTML(question.id)}" aria-label="${question.mastered ? "다시" : ""} 복습하기">↗</button></div>
    </article>`;
  }).join("");
  $("#empty-state").classList.toggle("hidden", results.length > 0);
  $("#question-list").classList.toggle("hidden", results.length === 0);
  $("#list-heading").textContent = activeSubject || (activeFilter === "due" ? "복습할 문제" : activeFilter === "mastered" ? "정복한 문제" : $("#search-input").value ? "검색 결과" : "최근 오답");
  $("#list-subheading").textContent = activeSubject ? `${activeSubject} 과목의 오답을 모아봤어요.` : "다시 풀어볼 문제를 확인해 보세요.";
  $("#question-list").querySelectorAll("[data-review]").forEach((button) => button.addEventListener("click", () => openReview(button.dataset.review)));
}
function render() {
  renderSubjects();
  renderStats();
  renderQuestions();
}
function setActiveTab(filter) {
  document.querySelectorAll(".filter-tab").forEach((tab) => {
    const selected = tab.dataset.filter === filter;
    tab.classList.toggle("selected", selected);
    tab.setAttribute("aria-selected", String(selected));
  });
}
function openQuestionDialog() {
  $("#question-dialog").showModal();
  $("#question-text").focus();
}
function addQuestion(event) {
  event.preventDefault();
  const text = $("#question-text").value.trim();
  if (!text) {
    $("#question-text").focus();
    return;
  }
  const subject = $("#question-subject").value.trim() || "기타";
  questions.unshift({
    id: `q-${Date.now()}`,
    subject,
    text,
    answer: $("#question-answer").value.trim() || "아직 정답이 기록되지 않았어요.",
    memo: $("#question-memo").value.trim(),
    date: new Date().toISOString().slice(0, 10),
    mastered: false,
    reviews: 0,
  });
  if (!save()) {
    questions.shift();
    return;
  }
  $("#question-dialog").close();
  $("#question-form").reset();
  activeSubject = "";
  activeFilter = "all";
  setActiveTab("all");
  $("#search-input").value = "";
  render();
  showToast("오답을 기록했어요. 잊기 전에 복습해 보세요!");
}
function openReview(id) {
  reviewQueue = id ? [questions.find((question) => question.id === id)].filter(Boolean) : questions.filter(isDue).sort((a, b) => a.date.localeCompare(b.date));
  if (!reviewQueue.length) {
    showToast(questions.length ? "복습할 문제가 없어요. 새로운 오답을 기록해 보세요!" : "먼저 오답을 기록해 주세요.");
    if (!questions.length) openQuestionDialog();
    return;
  }
  reviewIndex = 0;
  showReviewQuestion();
  $("#review-dialog").showModal();
}
function showReviewQuestion() {
  const question = reviewQueue[reviewIndex];
  if (!question) {
    $("#review-dialog").close();
    render();
    showToast("복습을 마쳤어요. 오늘도 수고했어요!");
    return;
  }
  $("#review-subject").textContent = question.subject;
  $("#review-progress-label").textContent = `${reviewIndex + 1} / ${reviewQueue.length}`;
  $("#review-progress-bar").style.width = `${((reviewIndex + 1) / reviewQueue.length) * 100}%`;
  $("#review-question").textContent = question.text;
  $("#review-answer-text").textContent = question.answer || "정답이 아직 기록되지 않았어요.";
  $("#review-memo-text").textContent = question.memo;
  $("#review-memo-wrap").classList.toggle("hidden", !question.memo);
  $("#review-answer").classList.add("hidden");
  $("#reveal-actions").classList.remove("hidden");
  $("#result-actions").classList.add("hidden");
}
function recordReview(mastered) {
  const current = reviewQueue[reviewIndex];
  const question = questions.find((item) => item.id === current.id);
  if (question) {
    const previousMastered = question.mastered;
    const previousReviews = question.reviews || 0;
    const previousWeeklyCount = weekly.count;
    question.reviews = (question.reviews || 0) + 1;
    question.mastered = mastered;
    weekly.count += 1;
    if (!save()) {
      question.mastered = previousMastered;
      question.reviews = previousReviews;
      weekly.count = previousWeeklyCount;
      showReviewQuestion();
      return;
    }
  }
  reviewIndex += 1;
  showReviewQuestion();
}

$("#today-date").textContent = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "short" }).format(new Date());
$("#welcome-date").textContent = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", weekday: "long" }).format(new Date());
$("#top-add").addEventListener("click", openQuestionDialog);
$("#empty-add").addEventListener("click", openQuestionDialog);
$("#question-form").addEventListener("submit", addQuestion);
document.querySelectorAll(".close-dialog").forEach((button) => button.addEventListener("click", () => $("#question-dialog").close()));
document.querySelectorAll(".close-review").forEach((button) => button.addEventListener("click", () => $("#review-dialog").close()));
$("#start-review").addEventListener("click", () => openReview());
$("#show-answer").addEventListener("click", () => {
  $("#review-answer").classList.remove("hidden");
  $("#reveal-actions").classList.add("hidden");
  $("#result-actions").classList.remove("hidden");
});
$("#mark-again").addEventListener("click", () => recordReview(false));
$("#mark-mastered").addEventListener("click", () => recordReview(true));
document.querySelectorAll(".filter-tab").forEach((tab) => tab.addEventListener("click", () => {
  activeFilter = tab.dataset.filter;
  activeSubject = "";
  setActiveTab(activeFilter);
  render();
}));
$("#search-input").addEventListener("input", renderQuestions);
$("#view-all").addEventListener("click", () => {
  activeFilter = "all";
  activeSubject = "";
  setActiveTab("all");
  $("#search-input").value = "";
  render();
});
document.querySelectorAll(".nav-item").forEach((item) => item.addEventListener("click", () => {
  document.querySelectorAll(".nav-item").forEach((nav) => nav.classList.toggle("active", nav === item));
  const view = item.dataset.view;
  $("#breadcrumb-current").textContent = view === "dashboard" ? "대시보드" : view === "notes" ? "전체 오답" : "복습하기";
  if (view === "review") openReview();
  if (view === "notes") {
    activeFilter = "all";
    activeSubject = "";
    setActiveTab("all");
    $("#search-input").value = "";
    render();
  }
  if (view === "dashboard") {
    activeFilter = "all";
    activeSubject = "";
    setActiveTab("all");
    render();
  }
}));
$("#add-subject").addEventListener("click", () => {
  openQuestionDialog();
  $("#question-subject").focus();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
    event.preventDefault();
    $("#search-input").focus();
  }
  if (event.key === "Escape") {
    if ($("#question-dialog").open) $("#question-dialog").close();
    if ($("#review-dialog").open) $("#review-dialog").close();
  }
});
render();
