import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import {
  indexSyllabus,
  checkQuestions,
  checkCoverage,
  checkGlossary,
  checkPage,
  checkScript,
  buildRunIndex,
  findCopiedRuns,
  stripAttribution,
  stripLineComment,
  run,
  FOOTER_MARKER,
} from "./check-content.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const syllabus = JSON.parse(await readFile(resolve(root, "data/syllabus.json"), "utf8"));
const syl = indexSyllabus(syllabus);

function question(overrides = {}) {
  return {
    id: "ch1-001",
    lo: "AI-1.1.1",
    k: "K2",
    level: "easy",
    stem: "Which statement fits a conventional system?",
    options: ["Option one", "Option two", "Option three", "Option four"],
    answer: 1,
    explain: "Because option two is the only one that fits.",
    ...overrides,
  };
}

test("syllabus map has 7 chapters, 43 examinable and 8 hands-on objectives", () => {
  assert.equal(syllabus.chapters.length, 7);
  const all = [...syl.los.values()];
  assert.equal(all.filter((lo) => lo.examinable).length, 43);
  assert.equal(all.filter((lo) => !lo.examinable).length, 8);
  assert.equal(all.filter((lo) => lo.k === "K3").length, 4);
  for (const [id, lo] of syl.los) {
    assert.equal(id.replace(/^(AI|HO)-/, ""), lo.section, `${id} should map to section ${lo.section}`);
  }
});

test("a valid question passes and counts toward its objective", () => {
  const { errors, perLo } = checkQuestions([question()], "data/questions/ch1.json", syl);
  assert.deepEqual(errors, []);
  assert.equal(perLo.get("AI-1.1.1"), 1);
});

test("unknown, hands-on and wrong-chapter objectives are rejected", () => {
  const cases = [
    [question({ lo: "AI-9.9.9" }), /unknown learning objective/],
    [question({ lo: "HO-3.1.3", k: "H2", id: "x1" }), /hands-on objective/],
    [question({ lo: "AI-2.1.1", id: "x2" }), /belongs to chapter 2/],
    [question({ k: "K3", id: "x3" }), /k is "K3" but AI-1.1.1 is K2/],
  ];
  for (const [q, pattern] of cases) {
    const { errors } = checkQuestions([q], "data/questions/ch1.json", syl);
    assert.ok(errors.some((e) => pattern.test(e)), `expected ${pattern} in ${JSON.stringify(errors)}`);
  }
});

test("shape errors are reported", () => {
  const cases = [
    [question({ options: ["a", "b", "c"] }), /exactly 4 non-empty options/],
    [question({ options: ["a", "b", "c", "A"] }), /different from each other/],
    [question({ answer: 4 }), /index from 0 to 3/],
    [question({ answer: "1" }), /index from 0 to 3/],
    [question({ explain: " " }), /missing explain/],
    [question({ stem: "" }), /missing stem/],
    [question({ level: "expert" }), /level must be/],
    [question({ id: "" }), /missing id/],
  ];
  for (const [q, pattern] of cases) {
    const { errors } = checkQuestions([q], "data/questions/ch1.json", syl);
    assert.ok(errors.some((e) => pattern.test(e)), `expected ${pattern} in ${JSON.stringify(errors)}`);
  }
});

test("duplicate ids are caught across files", () => {
  const seen = new Set();
  checkQuestions([question()], "data/questions/ch1.json", syl, seen);
  const { errors } = checkQuestions([question()], "data/questions/ch1.json", syl, seen);
  assert.ok(errors.some((e) => /duplicate id/.test(e)));
});

test("a non-array question file is an error, not a crash", () => {
  const { errors } = checkQuestions({ questions: [] }, "data/questions/ch1.json", syl);
  assert.match(errors[0], /must be a JSON array/);
});

test("thin coverage warns by default and fails with strict", () => {
  const perLo = new Map([["AI-1.1.1", 2]]);
  const loose = checkCoverage(perLo, syl);
  assert.equal(loose.errors.length, 0);
  assert.equal(loose.warnings.length, 42);
  const strict = checkCoverage(perLo, syl, { strict: true });
  assert.equal(strict.errors.length, 42);
});

test("glossary entries need a term, definition and known section", () => {
  const ok = [{ term: "Test oracle", definition: "A source used to decide the expected result.", section: "4.1.3" }];
  assert.deepEqual(checkGlossary(ok, "data/glossary.json", syl), []);
  const bad = [
    { term: "Drift", definition: "", section: "6.1.7" },
    { term: "drift", definition: "Change over time.", section: "9.9" },
  ];
  const errors = checkGlossary(bad, "data/glossary.json", syl);
  assert.ok(errors.some((e) => /missing definition/.test(e)));
  assert.ok(errors.some((e) => /duplicate term/.test(e)));
  assert.ok(errors.some((e) => /unknown section "9.9"/.test(e)));
});

test("pages need known data-section values and the footer", () => {
  const good = `<section data-section="1.1.2"></section><footer>Unofficial. ${FOOTER_MARKER}.</footer>`;
  assert.deepEqual(checkPage(good, "chapters/ch1.html", syl), []);
  const errors = checkPage(`<section data-section="1.9.9"></section>`, "chapters/ch1.html", syl);
  assert.ok(errors.some((e) => /unknown data-section "1.9.9"/.test(e)));
  assert.ok(errors.some((e) => /footer must include/.test(e)));
});

test("every examinable objective has a stored statement and hands-on ones do not", () => {
  for (const [id, lo] of syl.los) {
    if (lo.examinable) assert.ok(lo.statement && lo.statement.length > 10, `${id} needs a statement`);
    else assert.equal(lo.statement, null, `${id} is hands-on and should have no statement`);
  }
});

test("a learning objective quote must match its stored statement exactly", () => {
  const footer = `<footer>${FOOTER_MARKER}</footer>`;
  const exact = syl.los.get("AI-1.1.4").statement;
  assert.deepEqual(checkPage(`<blockquote data-lo-quote="AI-1.1.4"><p>${exact}</p></blockquote>${footer}`, "p.html", syl), []);
  const edited = checkPage(`<blockquote data-lo-quote="AI-1.1.4"><p>${exact} and more</p></blockquote>${footer}`, "p.html", syl);
  assert.ok(edited.some((e) => /does not match the stored statement/.test(e)));
  const handsOn = checkPage(`<blockquote data-lo-quote="HO-3.1.3"><p>x</p></blockquote>${footer}`, "p.html", syl);
  assert.ok(handsOn.some((e) => /has no stored statement/.test(e)));
  const unknown = checkPage(`<blockquote data-lo-quote="AI-9.9.9"><p>x</p></blockquote>${footer}`, "p.html", syl);
  assert.ok(unknown.some((e) => /has no stored statement/.test(e)));
});

test("a marked objective quote is left out of the copy check, unmarked copies are not", () => {
  const source = "intro words here Calculate common ML functional performance metrics from a given set of confusion matrix data and then more";
  const index = buildRunIndex(source);
  const statement = syl.los.get("AI-3.3.1").statement;
  const html = `<blockquote data-lo-quote="AI-3.3.1"><p>${statement}</p></blockquote><p>${statement}</p>`;
  assert.equal(findCopiedRuns(stripAttribution(html), index).length, 1);
});

test("unsafe script patterns are rejected and safe DOM code passes", () => {
  const unsafe = [
    "el.innerHTML = q.stem;",
    "el.outerHTML = x;",
    "el.insertAdjacentHTML('beforeend', x);",
    "document.write(x);",
    "eval(code);",
    "const f = new Function('return 1');",
    "fetch('https://example.com/a.json');",
  ];
  for (const line of unsafe) {
    assert.equal(checkScript(line, "js/x.js").length, 1, line);
  }
  const safe = "const p = document.createElement('p');\np.textContent = q.stem;\n// innerHTML is banned\nfetch('data/glossary.json');";
  assert.deepEqual(checkScript(safe, "js/x.js"), []);
});

test("trailing comments and the SVG namespace are not false positives", () => {
  assert.deepEqual(checkScript("p.textContent = x; // never use innerHTML here", "js/x.js"), []);
  assert.deepEqual(checkScript('const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");', "js/x.js"), []);
  assert.deepEqual(checkScript("const NS = 'http://www.w3.org/1999/xlink'; // xlink", "js/x.js"), []);
});

test("a // inside a string is not a comment, so URLs and code after it are still caught", () => {
  assert.equal(checkScript("fetch('https://example.com/a.json'); // load", "js/x.js").length, 1);
  assert.equal(checkScript('const u = "http://evil.test"; el.innerHTML = u;', "js/x.js").length, 2);
  assert.equal(checkScript("const s = 'a // b'; el.innerHTML = s;", "js/x.js").length, 1);
  assert.equal(checkScript("fetch(`https://${host}/x`);", "js/x.js").length, 1);
  assert.equal(checkScript('fetch("http://www.w3.org/2000/svg/extra");', "js/x.js").length, 1);
  assert.equal(stripLineComment("a = 'it\\'s // not' // yes"), "a = 'it\\'s // not' ");
});

test("copied runs of 12 words are found, reworded text is not", () => {
  const source = "A test oracle is a source used to determine the expected results to compare with the actual result.";
  const index = buildRunIndex(source);
  const copied = "Note: a test oracle is a source used to determine the expected results to compare, as stated.";
  assert.equal(findCopiedRuns(copied, index).length, 1);
  const own = "An oracle tells the tester what the right outcome should be, so the actual outcome can be judged.";
  assert.equal(findCopiedRuns(own, index).length, 0);
  assert.equal(findCopiedRuns("<p>A test <em>oracle</em> is a source used to determine the expected results to</p>", index).length, 1);
});

test("only elements marked data-attribution are left out of the copy check", () => {
  const source = "A test oracle is a source used to determine the expected results to compare with the actual result.";
  const index = buildRunIndex(source);
  const run12 = "a test oracle is a source used to determine the expected results to compare";
  const marked = `<ul><li data-attribution><strong>Authors:</strong> ${run12}</li><li>${run12}</li></ul>`;
  const stripped = stripAttribution(marked);
  assert.equal(findCopiedRuns(stripped, index).length, 1);
  assert.ok(!stripped.includes("Authors"));
  assert.equal(stripAttribution(`<p data-section="1.1">${run12}</p>`), `<p data-section="1.1">${run12}</p>`);
});

test("the repository as committed passes", async () => {
  const { errors } = await run(root);
  assert.deepEqual(errors, []);
});
