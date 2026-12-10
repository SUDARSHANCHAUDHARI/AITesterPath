// Glossary page: lists every term from data/glossary.json with a search filter.
// Content comes from JSON and is always inserted as text, never as HTML.

const dataUrl = (path) => new URL(`../data/${path}`, import.meta.url);

const listEl = document.getElementById("glossary-list");
const searchEl = document.getElementById("glossary-search");
const statusEl = document.getElementById("glossary-status");

function el(tag, { cls, text, attrs } = {}, children = []) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  if (attrs) for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  for (const child of children) node.append(child);
  return node;
}

function showError(message) {
  listEl.replaceChildren(el("div", { cls: "notice", attrs: { role: "alert" } }, [el("p", { text: message })]));
  searchEl.disabled = true;
}

/** Link to the chapter page section that covers a syllabus section such as "3.3.1". */
function sectionLink(section) {
  const chapter = section.split(".")[0];
  return el("a", {
    text: `§${section}`,
    attrs: { href: `chapters/ch${chapter}.html#s${section.replaceAll(".", "-")}` },
  });
}

function render(entries) {
  const rows = entries.map((entry) => {
    const dt = el("dt", { text: entry.term, attrs: { id: `term-${entry.term.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` } });
    const dd = el("dd", {}, [el("span", { text: `${entry.definition} ` }), el("span", { cls: "term-ref" }, [sectionLink(entry.section)])]);
    return { entry, dt, dd, haystack: `${entry.term} ${entry.definition}`.toLowerCase() };
  });
  const dl = el("dl", { cls: "glossary" });
  for (const row of rows) dl.append(row.dt, row.dd);
  listEl.replaceChildren(dl);

  const filter = () => {
    const query = searchEl.value.trim().toLowerCase();
    let shown = 0;
    for (const row of rows) {
      const match = query === "" || row.haystack.includes(query);
      row.dt.hidden = !match;
      row.dd.hidden = !match;
      if (match) shown += 1;
    }
    statusEl.textContent =
      query === "" ? `${rows.length} terms.` : shown === 0 ? "No terms match your search." : `${shown} of ${rows.length} terms match.`;
  };
  searchEl.addEventListener("input", filter);
  filter();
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
        ? "The glossary could not be loaded. Please try again later."
        : "You are offline, and the glossary has not been saved on this device yet.",
    );
    return;
  }
  if (!Array.isArray(entries) || entries.length === 0) {
    showError("The glossary is empty.");
    return;
  }
  const valid = entries.filter(
    (e) => e && typeof e.term === "string" && typeof e.definition === "string" && typeof e.section === "string",
  );
  valid.sort((a, b) => a.term.localeCompare(b.term, "en", { sensitivity: "base" }));
  render(valid);
}

start();
