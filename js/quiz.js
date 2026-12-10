// Practice quiz for one chapter: practice.html?ch=N
// Content comes from JSON and is always inserted as text, never as HTML.

import { loadAnswers, saveAnswer, stats, resetQuestions, storageAvailable } from "./progress.js";

const LETTERS = ["A", "B", "C", "D"];
const dataUrl = (path) => new URL(`../data/${path}`, import.meta.url);

const root = document.getElementById("quiz");
const titleEl = document.getElementById("quiz-title");
const introEl = document.getElementById("quiz-intro");
const resetButton = document.getElementById("reset");
const resetStatus = document.getElementById("reset-status");

/** Create an element with optional class, text and attributes. */
function el(tag, { cls, text, attrs } = {}, children = []) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  if (attrs) for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  for (const child of children) node.append(child);
  return node;
}

function showError(message) {
  introEl.textContent = "";
  root.replaceChildren(
    el("div", { cls: "notice", attrs: { role: "alert" } }, [
      el("p", { text: message }),
      el("p", {}, [el("a", { text: "Back to the chapters", attrs: { href: "./" } })]),
    ]),
  );
  resetButton.hidden = true;
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

function chapterFromQuery() {
  const raw = new URLSearchParams(window.location.search).get("ch");
  if (raw === null || !/^[1-9][0-9]*$/.test(raw)) return null;
  return Number(raw);
}

async function start() {
  const chapterNumber = chapterFromQuery();
  if (chapterNumber === null) {
    showError("No chapter was chosen. Pick a chapter from the list to practise.");
    return;
  }

  let syllabus;
  let questions;
  try {
    [syllabus, questions] = await Promise.all([
      fetchJson(dataUrl("syllabus.json")),
      fetchJson(dataUrl(`questions/ch${chapterNumber}.json`)),
    ]);
  } catch {
    showError(
      navigator.onLine
        ? `There are no practice questions for chapter ${chapterNumber} yet.`
        : "You are offline, and these questions have not been saved on this device yet.",
    );
    return;
  }

  const chapter = syllabus.chapters.find((c) => c.n === chapterNumber);
  if (!chapter || !Array.isArray(questions) || questions.length === 0) {
    showError(`There are no practice questions for chapter ${chapterNumber} yet.`);
    return;
  }

  const sectionOf = new Map(chapter.sections.map((s) => [s.lo, s]));
  document.title = `Chapter ${chapterNumber} practice: ${chapter.title} | AITesterPath`;
  titleEl.textContent = `Chapter ${chapterNumber} practice`;
  introEl.textContent = `${chapter.title}. ${questions.length} questions. Choose an answer, then check it.`;

  if (!storageAvailable()) {
    root.before(
      el("p", { cls: "notice", text: "This browser is not saving progress, so your answers will be forgotten when you leave the page." }),
    );
  }

  resetButton.hidden = false;
  resetButton.addEventListener("click", () => {
    if (!window.confirm(`Clear your saved answers for chapter ${chapterNumber}?`)) return;
    const ok = resetQuestions(questions.map((q) => q.id));
    resetStatus.textContent = ok ? "Your saved answers for this chapter were cleared." : "Could not clear saved answers in this browser.";
  });

  runRound(questions, questions, chapterNumber, sectionOf);
}

/** Ask each question in `queue` once, then show the result. */
function runRound(allQuestions, queue, chapterNumber, sectionOf) {
  const roundResults = [];
  let index = 0;

  const showQuestion = () => {
    const q = queue[index];
    const options = q.options.map((text, i) => {
      const input = el("input", { attrs: { type: "radio", name: "answer", value: String(i), id: `opt-${i}` } });
      return el("label", { cls: "option", attrs: { for: `opt-${i}` } }, [
        input,
        el("span", { cls: "option-letter", text: LETTERS[i], attrs: { "aria-hidden": "true" } }),
        el("span", { cls: "option-text", text }),
      ]);
    });

    const legend = el("legend", { cls: "question-stem", text: q.stem });
    const fieldset = el("fieldset", { cls: "question" }, [legend, ...options]);
    const checkButton = el("button", { cls: "button", text: "Check answer", attrs: { type: "submit" } });
    const form = el("form", { attrs: { novalidate: "" } }, [fieldset, el("p", {}, [checkButton])]);
    const feedback = el("div", { cls: "feedback", attrs: { "aria-live": "polite" } });
    const count = el("p", { cls: "question-count" }, [
      `Question ${index + 1} of ${queue.length} · `,
      el("span", { cls: "mono", text: q.id }),
    ]);
    const heading = el("h2", { cls: "visually-hidden", text: `Question ${index + 1}`, attrs: { tabindex: "-1" } });

    root.replaceChildren(heading, count, form, feedback);
    heading.focus();

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const picked = form.querySelector('input[name="answer"]:checked');
      if (!picked) {
        feedback.replaceChildren(el("p", { cls: "feedback-error", text: "Choose an answer first." }));
        return;
      }
      const chosen = Number(picked.value);
      const correct = chosen === q.answer;
      roundResults.push({ q, correct });
      saveAnswer(q.id, chosen, correct);

      for (const input of form.querySelectorAll("input")) input.disabled = true;
      checkButton.hidden = true;
      options[q.answer].classList.add("is-right");
      if (!correct) options[chosen].classList.add("is-wrong");

      const section = sectionOf.get(q.lo);
      const last = index === queue.length - 1;
      const nextButton = el("button", {
        cls: "button",
        text: last ? "See your results" : "Next question",
        attrs: { type: "button" },
      });
      nextButton.addEventListener("click", () => {
        index += 1;
        if (index < queue.length) showQuestion();
        else showResults();
      });

      feedback.replaceChildren(
        el("p", {
          cls: correct ? "feedback-right" : "feedback-wrong",
          text: correct ? "Correct." : `Not quite. The answer is ${LETTERS[q.answer]}.`,
        }),
        el("p", { text: q.explain }),
        el("p", {
          cls: "question-ref",
          text: `Syllabus v2.0 §${section ? section.id : "?"} · ${q.lo} (${q.k})${section ? ` · ${section.title}` : ""}`,
        }),
        el("p", {}, [nextButton]),
      );
      nextButton.focus();
    });
  };

  const showResults = () => {
    const right = roundResults.filter((r) => r.correct).length;
    const missed = roundResults.filter((r) => !r.correct).map((r) => r.q);
    const saved = stats(allQuestions, loadAnswers());

    const heading = el("h2", { text: "Your results", attrs: { tabindex: "-1" } });
    const actions = el("p", { cls: "actions" });
    if (missed.length > 0) {
      const retry = el("button", {
        cls: "button",
        text: `Retry the ${missed.length} you missed`,
        attrs: { type: "button" },
      });
      retry.addEventListener("click", () => runRound(allQuestions, missed, chapterNumber, sectionOf));
      actions.append(retry);
    }
    const again = el("button", { cls: "button secondary", text: "Start again", attrs: { type: "button" } });
    again.addEventListener("click", () => runRound(allQuestions, allQuestions, chapterNumber, sectionOf));
    actions.append(again);

    root.replaceChildren(
      heading,
      el("p", { cls: "lede", text: `You answered ${right} of ${roundResults.length} correctly.` }),
      el("p", {
        text: `Across all ${saved.total} questions in this chapter you have answered ${saved.answered}, and got ${saved.correct} right on your last try.`,
      }),
      actions,
      el("p", {}, [el("a", { text: "Back to the chapters", attrs: { href: "./" } })]),
    );
    heading.focus();
  };

  showQuestion();
}

start().catch(() => showError("Something went wrong while loading the questions. Reload the page to try again."));
