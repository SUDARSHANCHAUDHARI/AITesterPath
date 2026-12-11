#!/usr/bin/env node
// Content validator for AITesterPath. Runs in CI and before every push.
//
//   node scripts/check-content.mjs                 check the repo
//   node scripts/check-content.mjs --strict        also fail on thin learning-objective coverage
//   node scripts/check-content.mjs --syllabus F    also look for text copied from a local
//                                                  syllabus text file (never commit it)
//
// Exit code 0 when there are no errors, 1 otherwise.

import { readFile, readdir } from "node:fs/promises";
import { join, resolve, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";

export const FOOTER_MARKER = "Not affiliated with ISTQB";
export const MIN_QUESTIONS_PER_LO = 2;
export const COPY_RUN_WORDS = 12;

const LEVELS = new Set(["easy", "medium", "hard"]);

const BANNED_SCRIPT_PATTERNS = [
  [/\.innerHTML\b/, "innerHTML"],
  [/\.outerHTML\b/, "outerHTML"],
  [/\binsertAdjacentHTML\b/, "insertAdjacentHTML"],
  [/\bdocument\.write(ln)?\b/, "document.write"],
  [/\beval\s*\(/, "eval("],
  [/\bnew\s+Function\b/, "new Function"],
  [/\bhttps?:\/\//, "external URL"],
];

// ---------- syllabus ----------

export function indexSyllabus(syllabus) {
  if (!syllabus || !Array.isArray(syllabus.chapters)) {
    throw new Error("syllabus.json: missing chapters array");
  }
  const sections = new Map();
  const los = new Map();
  for (const chapter of syllabus.chapters) {
    for (const s of chapter.sections ?? []) {
      sections.set(s.id, { chapter: chapter.n, title: s.title });
      los.set(s.lo, {
        k: s.k,
        section: s.id,
        chapter: chapter.n,
        examinable: s.handsOn !== true,
        statement: typeof s.statement === "string" ? s.statement : null,
      });
    }
  }
  return { sections, los };
}

// ---------- questions ----------

export function checkQuestions(questions, file, syl, seenIds = new Set()) {
  const errors = [];
  const perLo = new Map();
  if (!Array.isArray(questions)) {
    return { errors: [`${file}: must be a JSON array of questions`], perLo };
  }
  const chapterMatch = /^ch(\d+)\.json$/.exec(basename(file));
  const fileChapter = chapterMatch ? Number(chapterMatch[1]) : null;

  questions.forEach((q, i) => {
    const where = `${file}[${i}]${q && typeof q.id === "string" ? ` (${q.id})` : ""}`;
    if (!q || typeof q !== "object") {
      errors.push(`${where}: not an object`);
      return;
    }
    if (typeof q.id !== "string" || q.id.trim() === "") {
      errors.push(`${where}: missing id`);
    } else if (seenIds.has(q.id)) {
      errors.push(`${where}: duplicate id`);
    } else {
      seenIds.add(q.id);
    }

    const lo = syl.los.get(q.lo);
    if (!lo) {
      errors.push(`${where}: unknown learning objective "${q.lo}"`);
    } else {
      if (!lo.examinable) errors.push(`${where}: ${q.lo} is a hands-on objective and is not examinable`);
      if (q.k !== lo.k) errors.push(`${where}: k is "${q.k}" but ${q.lo} is ${lo.k}`);
      if (fileChapter !== null && lo.chapter !== fileChapter) {
        errors.push(`${where}: ${q.lo} belongs to chapter ${lo.chapter}, not chapter ${fileChapter}`);
      }
      perLo.set(q.lo, (perLo.get(q.lo) ?? 0) + 1);
    }

    if (!LEVELS.has(q.level)) errors.push(`${where}: level must be easy, medium or hard`);
    if (!nonEmpty(q.stem)) errors.push(`${where}: missing stem`);
    if (!Array.isArray(q.options) || q.options.length !== 4 || !q.options.every(nonEmpty)) {
      errors.push(`${where}: needs exactly 4 non-empty options`);
    } else if (new Set(q.options.map((o) => o.trim().toLowerCase())).size !== 4) {
      errors.push(`${where}: options must be different from each other`);
    }
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) {
      errors.push(`${where}: answer must be an index from 0 to 3`);
    }
    if (!nonEmpty(q.explain)) errors.push(`${where}: missing explain`);
  });
  return { errors, perLo };
}

export function checkCoverage(perLo, syl, { strict = false } = {}) {
  const errors = [];
  const warnings = [];
  for (const [id, lo] of syl.los) {
    if (!lo.examinable) continue;
    const n = perLo.get(id) ?? 0;
    if (n < MIN_QUESTIONS_PER_LO) {
      const msg = `${id}: ${n} question(s), needs at least ${MIN_QUESTIONS_PER_LO}`;
      (strict ? errors : warnings).push(msg);
    }
  }
  return { errors, warnings };
}

// ---------- glossary ----------

export function checkGlossary(entries, file, syl) {
  const errors = [];
  if (!Array.isArray(entries)) return [`${file}: must be a JSON array of terms`];
  const seen = new Set();
  entries.forEach((e, i) => {
    const where = `${file}[${i}]${e && typeof e.term === "string" ? ` (${e.term})` : ""}`;
    if (!e || typeof e !== "object") {
      errors.push(`${where}: not an object`);
      return;
    }
    if (!nonEmpty(e.term)) {
      errors.push(`${where}: missing term`);
    } else {
      const key = e.term.trim().toLowerCase();
      if (seen.has(key)) errors.push(`${where}: duplicate term`);
      seen.add(key);
    }
    if (!nonEmpty(e.definition)) errors.push(`${where}: missing definition`);
    if (!syl.sections.has(e.section)) errors.push(`${where}: unknown section "${e.section}"`);
  });
  return errors;
}

// ---------- pages and scripts ----------

export function checkPage(html, file, syl) {
  const errors = [];
  for (const m of html.matchAll(/data-section="([^"]*)"/g)) {
    if (!syl.sections.has(m[1])) errors.push(`${file}: unknown data-section "${m[1]}"`);
  }
  if (!html.includes(FOOTER_MARKER)) {
    errors.push(`${file}: footer must include "${FOOTER_MARKER}"`);
  }
  // A quoted learning objective must be the exact stored wording for that objective.
  for (const m of html.matchAll(LO_QUOTE)) {
    const lo = syl.los.get(m[2]);
    if (!lo || !lo.statement) {
      errors.push(`${file}: data-lo-quote "${m[2]}" has no stored statement`);
    } else if (plainText(m[3]) !== lo.statement) {
      errors.push(`${file}: data-lo-quote "${m[2]}" does not match the stored statement`);
    }
  }
  return errors;
}

const LO_QUOTE = /<([a-z][a-z0-9]*)\b[^>]*\bdata-lo-quote="([^"]*)"[^>]*>([\s\S]*?)<\/\1>/gi;

function plainText(html) {
  return html.replace(/<[^>]*>/g, " ").replace(/&[a-z#0-9]+;/g, " ").replace(/\s+/g, " ").trim();
}

// XML namespace identifiers, needed for createElementNS. They are names, not requests,
// and are allowed only as an exact quoted string, so a longer URL built on them still fails.
const ALLOWED_NAMESPACES = ["http://www.w3.org/2000/svg", "http://www.w3.org/1999/xlink"];

// Remove a // comment, full-line or trailing, but never a // inside a string literal
// such as 'https://…', so an external URL in code is still caught.
export function stripLineComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
    } else if (ch === "/" && line[i + 1] === "/") {
      return line.slice(0, i);
    }
  }
  return line;
}

export function checkScript(src, file) {
  const errors = [];
  src.split("\n").forEach((line, i) => {
    let code = stripLineComment(line);
    for (const ns of ALLOWED_NAMESPACES) {
      for (const q of ['"', "'", "`"]) code = code.split(q + ns + q).join(q + q);
    }
    for (const [re, label] of BANNED_SCRIPT_PATTERNS) {
      if (re.test(code)) errors.push(`${file}:${i + 1}: ${label} is not allowed`);
    }
  });
  return errors;
}

// ---------- copied-text check ----------

export function words(text) {
  return text
    .toLowerCase()
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z#0-9]+;/g, " ")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

// Credits quote the syllabus authors' names exactly, so an element marked
// data-attribution is left out of the copied-text check. Use it only for names.
// An element marked data-lo-quote is left out too: checkPage has already required
// its text to be the exact stored learning objective wording, a credited extract.
export function stripAttribution(html) {
  return html.replace(/<([a-z][a-z0-9]*)\b[^>]*\bdata-(?:attribution\b|lo-quote=")[^>]*>[\s\S]*?<\/\1>/gi, " ");
}

export function buildRunIndex(sourceText, n = COPY_RUN_WORDS) {
  const w = words(sourceText);
  const runs = new Set();
  for (let i = 0; i + n <= w.length; i++) runs.add(w.slice(i, i + n).join(" "));
  return runs;
}

export function findCopiedRuns(text, runIndex, n = COPY_RUN_WORDS) {
  const w = words(text);
  const found = [];
  for (let i = 0; i + n <= w.length; i++) {
    const run = w.slice(i, i + n).join(" ");
    if (runIndex.has(run)) {
      found.push(run);
      i += n - 1;
    }
  }
  return found;
}

// ---------- runner ----------

export async function run(root, { strict = false, syllabusText = null } = {}) {
  const errors = [];
  const warnings = [];
  const textsToCheck = [];

  const sylPath = join(root, "data", "syllabus.json");
  let syl;
  try {
    syl = indexSyllabus(JSON.parse(await readFile(sylPath, "utf8")));
  } catch (err) {
    return { errors: [`data/syllabus.json: ${err.message}`], warnings, stats: {} };
  }

  const seenIds = new Set();
  const perLo = new Map();
  let questionCount = 0;
  for (const name of await listFiles(join(root, "data", "questions"), ".json")) {
    const rel = `data/questions/${name}`;
    const parsed = await readJson(join(root, rel), rel, errors);
    if (parsed === undefined) continue;
    const res = checkQuestions(parsed, rel, syl, seenIds);
    errors.push(...res.errors);
    for (const [lo, n] of res.perLo) perLo.set(lo, (perLo.get(lo) ?? 0) + n);
    if (Array.isArray(parsed)) {
      questionCount += parsed.length;
      for (const q of parsed) {
        if (q && typeof q === "object") {
          textsToCheck.push([`${rel} (${q.id})`, [q.stem, ...(q.options ?? []), q.explain].join(" ")]);
        }
      }
    }
  }
  const cov = checkCoverage(perLo, syl, { strict });
  errors.push(...cov.errors);
  warnings.push(...cov.warnings);

  let glossaryCount = 0;
  const glossaryRel = "data/glossary.json";
  if (await exists(join(root, glossaryRel))) {
    const parsed = await readJson(join(root, glossaryRel), glossaryRel, errors);
    if (parsed !== undefined) {
      errors.push(...checkGlossary(parsed, glossaryRel, syl));
      if (Array.isArray(parsed)) {
        glossaryCount = parsed.length;
        for (const e of parsed) {
          if (e && typeof e === "object") textsToCheck.push([`${glossaryRel} (${e.term})`, String(e.definition ?? "")]);
        }
      }
    }
  }

  const pages = [
    ...(await listFiles(root, ".html")),
    ...(await listFiles(join(root, "chapters"), ".html")).map((f) => `chapters/${f}`),
  ];
  for (const rel of pages) {
    const html = await readFile(join(root, rel), "utf8");
    errors.push(...checkPage(html, rel, syl));
    textsToCheck.push([rel, stripAttribution(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " "))]);
  }

  const scripts = [
    ...(await listFiles(join(root, "js"), ".js")).map((f) => `js/${f}`),
    ...((await exists(join(root, "sw.js"))) ? ["sw.js"] : []),
  ];
  for (const rel of scripts) {
    errors.push(...checkScript(await readFile(join(root, rel), "utf8"), rel));
  }

  if (syllabusText !== null) {
    const index = buildRunIndex(syllabusText);
    for (const [where, text] of textsToCheck) {
      for (const runText of findCopiedRuns(text, index)) {
        errors.push(`${where}: ${COPY_RUN_WORDS}+ words match the syllabus: "${runText}"`);
      }
    }
  }

  return {
    errors,
    warnings,
    stats: { questions: questionCount, glossary: glossaryCount, pages: pages.length, scripts: scripts.length },
  };
}

// ---------- helpers ----------

function nonEmpty(v) {
  return typeof v === "string" && v.trim() !== "";
}

async function exists(path) {
  try {
    await readFile(path);
    return true;
  } catch (err) {
    if (err.code === "ENOENT") return false;
    throw err;
  }
}

async function listFiles(dir, ext) {
  try {
    return (await readdir(dir, { withFileTypes: true }))
      .filter((d) => d.isFile() && d.name.endsWith(ext))
      .map((d) => d.name)
      .sort();
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

async function readJson(path, rel, errors) {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch (err) {
    errors.push(`${rel}: ${err instanceof SyntaxError ? "invalid JSON: " : ""}${err.message}`);
    return undefined;
  }
}

function parseArgs(argv) {
  const opts = { strict: false, syllabus: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--strict") opts.strict = true;
    else if (argv[i] === "--syllabus") {
      opts.syllabus = argv[++i];
      if (!opts.syllabus) throw new Error("--syllabus needs a file path");
    } else throw new Error(`unknown argument: ${argv[i]}`);
  }
  return opts;
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`check-content: ${err.message}`);
    return 2;
  }
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  let syllabusText = null;
  if (opts.syllabus) {
    try {
      syllabusText = await readFile(resolve(opts.syllabus), "utf8");
    } catch (err) {
      console.error(`check-content: cannot read syllabus text: ${err.message}`);
      return 2;
    }
  }

  const { errors, warnings, stats } = await run(root, { strict: opts.strict, syllabusText });
  for (const w of warnings) console.warn(`warning: ${w}`);
  for (const e of errors) console.error(`error: ${e}`);
  console.log(
    `check-content: ${stats.questions ?? 0} questions, ${stats.glossary ?? 0} glossary terms, ` +
      `${stats.pages ?? 0} pages, ${stats.scripts ?? 0} scripts` +
      `${syllabusText === null ? "" : ", copy check on"}; ` +
      `${errors.length} error(s), ${warnings.length} warning(s)`,
  );
  return errors.length === 0 ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main();
}
