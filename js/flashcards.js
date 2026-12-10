// Flashcards built from data/glossary.json: one term at a time, reveal, move, shuffle.
// Content comes from JSON and is always inserted as text, never as HTML. Nothing is stored.

const dataUrl = (path) => new URL(`../data/${path}`, import.meta.url);

const cardEl = document.getElementById("card");
const termEl = document.getElementById("card-term");
const definitionEl = document.getElementById("card-definition");
const refEl = document.getElementById("card-ref");
const counterEl = document.getElementById("card-counter");
const revealButton = document.getElementById("card-reveal");
const prevButton = document.getElementById("card-prev");
const nextButton = document.getElementById("card-next");
const shuffleButton = document.getElementById("card-shuffle");
const controlsEl = document.getElementById("card-controls");
const errorEl = document.getElementById("card-error");

let cards = [];
let index = 0;

function showError(message) {
  errorEl.textContent = message;
  errorEl.hidden = false;
  cardEl.hidden = true;
  controlsEl.hidden = true;
}

function show(i, { focus = false } = {}) {
  index = (i + cards.length) % cards.length;
  const card = cards[index];
  termEl.textContent = card.term;
  definitionEl.textContent = card.definition;
  const chapter = card.section.split(".")[0];
  refEl.replaceChildren();
  const link = document.createElement("a");
  link.textContent = `Read §${card.section} in the notes`;
  link.href = `chapters/ch${chapter}.html#s${card.section.replaceAll(".", "-")}`;
  refEl.append(link);
  definitionEl.hidden = true;
  refEl.hidden = true;
  revealButton.hidden = false;
  counterEl.textContent = `Card ${index + 1} of ${cards.length}`;
  if (focus) termEl.focus();
}

function reveal() {
  definitionEl.hidden = false;
  refEl.hidden = false;
  revealButton.hidden = true;
  definitionEl.focus();
}

function shuffle() {
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  show(0, { focus: true });
}

async function start() {
  let entries;
  try {
    const response = await fetch(dataUrl("glossary.json"));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    entries = await response.json();
  } catch {
    showError(
      navigator.onLine
        ? "The flashcards could not be loaded. Please try again later."
        : "You are offline, and the flashcards have not been saved on this device yet.",
    );
    return;
  }
  cards = Array.isArray(entries)
    ? entries.filter((e) => e && typeof e.term === "string" && typeof e.definition === "string" && typeof e.section === "string")
    : [];
  if (cards.length === 0) {
    showError("There are no flashcards yet.");
    return;
  }
  cards.sort((a, b) => a.term.localeCompare(b.term, "en", { sensitivity: "base" }));

  revealButton.addEventListener("click", reveal);
  prevButton.addEventListener("click", () => show(index - 1, { focus: true }));
  nextButton.addEventListener("click", () => show(index + 1, { focus: true }));
  shuffleButton.addEventListener("click", shuffle);

  cardEl.hidden = false;
  controlsEl.hidden = false;
  show(0);
}

start();
