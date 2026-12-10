// Timed mock exam drawn from the chapter practice questions.
// Content comes from JSON and is always inserted as text, never as HTML. Nothing is stored.

const LETTERS = ["A", "B", "C", "D"];
const CHAPTERS = [1, 2, 3, 4, 5, 6, 7];
// Questions per chapter, in proportion to the syllabus training time of each chapter (total 40).
const QUOTA = { 1: 4, 2: 2, 3: 13, 4: 7, 5: 6, 6: 7, 7: 1 };
const TOTAL_POINTS = 44;
const PASS_POINTS = 29;
const pointsFor = (q) => (q.k === "K3" ? 2 : 1);

const dataUrl = (path) => new URL(`../data/${path}`, import.meta.url);

const startEl = document.getElementById("mock-start");
const startButton = document.getElementById("mock-begin");
const longTimeEl = document.getElementById("mock-long-time");
const statusEl = document.getElementById("mock-status");
const root = document.getElementById("mock");

function el(tag, { cls, text, attrs } = {}, children = []) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  if (attrs) for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  for (const child of children) node.append(child);
  return node;
}

function shuffled(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function showError(message) {
  root.replaceChildren(el("div", { cls: "notice", attrs: { role: "alert" } }, [el("p", { text: message })]));
  startEl.hidden = true;
}

async function fetchJson(path) {
  const response = await fetch(dataUrl(path));
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/** Pick the paper: the chapter quota, with every K3 question slot filled first. */
function buildPaper(bank) {
  const paper = [];
  for (const n of CHAPTERS) {
    const pool = bank.get(n) ?? [];
    const k3ByLo = new Map();
    for (const q of shuffled(pool.filter((q) => q.k === "K3"))) if (!k3ByLo.has(q.lo)) k3ByLo.set(q.lo, q);
    const picked = [...k3ByLo.values()].slice(0, QUOTA[n]);
    const rest = shuffled(pool.filter((q) => q.k !== "K3"));
    while (picked.length < QUOTA[n] && rest.length > 0) picked.push(rest.pop());
    paper.push(...picked.map((q) => ({ ...q, chapter: n })));
  }
  return paper;
}

const formatTime = (ms) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

function runExam(paper, minutes, sections) {
  const answers = new Array(paper.length).fill(null);
  const flagged = new Array(paper.length).fill(false);
  const deadline = Date.now() + minutes * 60_000;
  let index = 0;
  let finished = false;

  const timerEl = el("p", { cls: "mock-timer", attrs: { role: "timer", "aria-live": "off" } });
  const progressEl = el("p", { cls: "question-count" });
  const questionEl = el("div");
  const gridEl = el("ol", { cls: "mock-grid", attrs: { "aria-label": "Questions" } });
  const warnEl = el("p", { cls: "visually-hidden", attrs: { "aria-live": "assertive" } });

  const onLeave = (event) => {
    event.preventDefault();
    event.returnValue = "";
  };
  window.addEventListener("beforeunload", onLeave);

  const gridButtons = paper.map((_, i) => {
    const b = el("button", { cls: "mock-cell", text: String(i + 1), attrs: { type: "button" } });
    b.addEventListener("click", () => show(i));
    gridEl.append(el("li", {}, [b]));
    return b;
  });

  const refreshNav = () => {
    const answered = answers.filter((a) => a !== null).length;
    progressEl.textContent = `Question ${index + 1} of ${paper.length} · ${answered} answered · ${flagged.filter(Boolean).length} flagged`;
    gridButtons.forEach((b, i) => {
      b.classList.toggle("is-answered", answers[i] !== null);
      b.classList.toggle("is-flagged", flagged[i]);
      b.classList.toggle("is-current", i === index);
      const state = [answers[i] !== null ? "answered" : "not answered", flagged[i] ? "flagged" : ""].filter(Boolean).join(", ");
      b.setAttribute("aria-label", `Question ${i + 1}, ${state}`);
      if (i === index) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });
  };

  function show(i) {
    index = i;
    const q = paper[index];
    const options = q.options.map((text, o) => {
      const input = el("input", { attrs: { type: "radio", name: "answer", value: String(o), id: `opt-${o}` } });
      if (answers[index] === o) input.checked = true;
      input.addEventListener("change", () => {
        answers[index] = o;
        refreshNav();
      });
      return el("label", { cls: "option", attrs: { for: `opt-${o}` } }, [
        input,
        el("span", { cls: "option-letter", text: LETTERS[o], attrs: { "aria-hidden": "true" } }),
        el("span", { cls: "option-text", text }),
      ]);
    });
    const heading = el("h2", { cls: "visually-hidden", text: `Question ${index + 1}`, attrs: { tabindex: "-1" } });
    const fieldset = el("fieldset", { cls: "question" }, [el("legend", { cls: "question-stem", text: q.stem }), ...options]);
    const points = el("p", { cls: "question-ref", text: pointsFor(q) === 2 ? "Worth 2 points" : "Worth 1 point" });

    const prev = el("button", { cls: "button secondary", text: "Previous", attrs: { type: "button" } });
    prev.disabled = index === 0;
    prev.addEventListener("click", () => show(index - 1));
    const next = el("button", { cls: "button secondary", text: "Next", attrs: { type: "button" } });
    next.disabled = index === paper.length - 1;
    next.addEventListener("click", () => show(index + 1));
    const flag = el("button", {
      cls: "button secondary",
      text: "Flag for review",
      attrs: { type: "button", "aria-pressed": String(flagged[index]) },
    });
    flag.addEventListener("click", () => {
      flagged[index] = !flagged[index];
      flag.setAttribute("aria-pressed", String(flagged[index]));
      refreshNav();
    });
    const finish = el("button", { cls: "button", text: "Finish the exam", attrs: { type: "button" } });
    finish.addEventListener("click", () => {
      const open = answers.filter((a) => a === null).length;
      const message = open > 0 ? `You have ${open} unanswered questions. Finish the exam now?` : "Finish the exam now?";
      if (window.confirm(message)) finishExam(false);
    });

    questionEl.replaceChildren(
      heading,
      points,
      fieldset,
      el("p", { cls: "actions" }, [prev, next, flag]),
      el("p", { cls: "actions" }, [finish]),
    );
    refreshNav();
    heading.focus();
  }

  const warned = new Set();
  const tick = () => {
    if (finished) return;
    const left = deadline - Date.now();
    timerEl.textContent = `Time left ${formatTime(left)}`;
    for (const mins of [10, 1]) {
      if (left <= mins * 60_000 && !warned.has(mins) && left > 0) {
        warned.add(mins);
        warnEl.textContent = `${mins === 1 ? "One minute" : "Ten minutes"} left.`;
      }
    }
    if (left <= 0) finishExam(true);
  };
  const timer = window.setInterval(tick, 1000);

  function finishExam(timedOut) {
    if (finished) return;
    finished = true;
    window.clearInterval(timer);
    window.removeEventListener("beforeunload", onLeave);
    showResults(paper, answers, sections, timedOut);
  }

  root.replaceChildren(
    timerEl,
    warnEl,
    progressEl,
    questionEl,
    el("h2", { cls: "mock-grid-title", text: "All questions" }),
    gridEl,
  );
  tick();
  show(0);
}

function showResults(paper, answers, sections, timedOut) {
  let points = 0;
  let right = 0;
  const byChapter = new Map(CHAPTERS.map((n) => [n, { right: 0, total: 0 }]));
  paper.forEach((q, i) => {
    const ok = answers[i] === q.answer;
    const row = byChapter.get(q.chapter);
    row.total += 1;
    if (ok) {
      right += 1;
      points += pointsFor(q);
      row.right += 1;
    }
  });
  const passed = points >= PASS_POINTS;

  const heading = el("h2", { text: "Your result", attrs: { tabindex: "-1" } });
  const tbody = el("tbody");
  for (const [n, row] of byChapter) {
    tbody.append(
      el("tr", {}, [
        el("td", { text: `Chapter ${n}` }),
        el("td", { cls: "num", text: `${row.right} of ${row.total}` }),
        el("td", {}, [el("a", { text: "Notes", attrs: { href: `chapters/ch${n}.html` } })]),
      ]),
    );
  }
  const table = el("div", { cls: "table-wrap" }, [
    el("table", {}, [
      el("thead", {}, [
        el("tr", {}, [
          el("th", { text: "Chapter", attrs: { scope: "col" } }),
          el("th", { cls: "num", text: "Correct", attrs: { scope: "col" } }),
          el("th", { text: "Study", attrs: { scope: "col" } }),
        ]),
      ]),
      tbody,
    ]),
  ]);

  const review = el("ol", { cls: "mock-review" });
  paper.forEach((q, i) => {
    const chosen = answers[i];
    const ok = chosen === q.answer;
    const section = sections.get(q.lo);
    review.append(
      el("li", {}, [
        el("p", { cls: "question-stem", text: q.stem }),
        el("p", {
          cls: ok ? "feedback-right" : "feedback-wrong",
          text: ok
            ? `Correct: ${LETTERS[q.answer]}. ${q.options[q.answer]}`
            : `${chosen === null ? "Not answered" : `You chose ${LETTERS[chosen]}`}. The answer is ${LETTERS[q.answer]}. ${q.options[q.answer]}`,
        }),
        el("p", { text: q.explain }),
        el("p", {
          cls: "question-ref",
          text: `Syllabus v2.0 §${section ? section.id : "?"} · ${q.lo} (${q.k}) · ${q.id}`,
        }),
      ]),
    );
  });

  const again = el("button", { cls: "button", text: "Start a new mock exam", attrs: { type: "button" } });
  again.addEventListener("click", () => {
    root.replaceChildren();
    startEl.hidden = false;
    startButton.focus();
  });

  root.replaceChildren(
    heading,
    timedOut ? el("p", { cls: "notice", text: "Time ran out, so the exam was finished for you." }) : "",
    el("p", {
      cls: `lede ${passed ? "feedback-right" : "feedback-wrong"}`,
      text: `${points} of ${TOTAL_POINTS} points: ${passed ? "a pass" : "not a pass yet"}. The pass mark is ${PASS_POINTS}.`,
    }),
    el("p", { text: `You answered ${right} of ${paper.length} questions correctly.` }),
    table,
    el("p", { cls: "actions" }, [again]),
    el("h2", { text: "Review every answer" }),
    review,
  );
  heading.focus();
}

async function start() {
  let syllabus;
  const bank = new Map();
  try {
    const files = await Promise.all([fetchJson("syllabus.json"), ...CHAPTERS.map((n) => fetchJson(`questions/ch${n}.json`))]);
    syllabus = files[0];
    CHAPTERS.forEach((n, i) => bank.set(n, Array.isArray(files[i + 1]) ? files[i + 1] : []));
  } catch {
    showError(
      navigator.onLine
        ? "The mock exam could not be loaded. Please try again later."
        : "You are offline, and the mock exam has not been saved on this device yet.",
    );
    return;
  }
  const sections = new Map(syllabus.chapters.flatMap((c) => c.sections.map((s) => [s.lo, s])));
  const total = Object.values(QUOTA).reduce((a, b) => a + b, 0);

  startButton.disabled = false;
  statusEl.textContent = "";
  startButton.addEventListener("click", () => {
    const paper = buildPaper(bank);
    if (paper.length < total) {
      showError("There are not enough practice questions yet to build a full mock exam.");
      return;
    }
    startEl.hidden = true;
    runExam(paper, longTimeEl.checked ? 75 : 60, sections);
  });
}

start();
