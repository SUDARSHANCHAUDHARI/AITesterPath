# AGENTS.md

Guidance for AI coding agents working on **AITesterPath**. Claude Code and Codex both read
this file natively.

Stack: static HTML, CSS and vanilla JavaScript (ES modules). No framework, no build step, no
npm dependencies. Checks run on Node built-ins (Node 24 or newer; CI uses 26):
`node scripts/check-content.mjs --strict` and `node --test`.

## What this project is

Free, unofficial study notes and practice questions for the ISTQB® CT-AI exam, Syllabus
v2.0. Chapter pages are static HTML so search engines can read them. Questions and the
glossary are JSON files read by small scripts. Progress stays in the browser.

Read [GUARDRAILS.md](GUARDRAILS.md) before writing or changing any content. Copying the
syllabus, copying exam questions and calling this a "course" are the mistakes that matter
most here.

## Non-negotiable

**Verify before claiming.** Read the actual source before stating that something exists,
changed, passed or failed. Run the checks and quote what came back.

**Own words only.** Content is written from the syllabus, never copied from it. Never commit
the syllabus PDF or its text.

**Content is data, never markup.** Text from JSON is inserted with `textContent` or
`createElement`, never `innerHTML`. No `eval`, no `new Function`.

**Nothing from other sites.** No CDN, web font, analytics, embed or tracker. Every page loads
only this site's own files, and the Content-Security-Policy on each page enforces it.

**Relative links only.** No link or asset path starts with `/`, so the site works under a
subpath and on its own domain.

**Smallest change that solves the problem.** No speculative features, no abstraction for
single-use code. Every changed line traces to the request.

**Stage explicitly.** Never `git add .` or `git add -A`. Feature branches only; never commit
straight to `main`. Never commit `.flow/`, `.env` files or credentials.

## Layout

- `index.html`, `start-here.html`, `privacy.html`, `404.html`: site pages
- `chapters/chN.html`: study notes, one `<section data-section="…">` per syllabus section
- `practice.html`, `mock-exam.html`, `glossary.html`, `flashcards.html`: interactive pages
- `js/`: `progress.js` (localStorage), `quiz.js`, `mock.js`, `flashcards.js`
- `data/syllabus.json`: chapters, sections and learning objectives
- `data/questions/chN.json`, `data/glossary.json`: content
- `scripts/check-content.mjs`: the content validator CI runs
- `sw.js`, `manifest.webmanifest`: offline support

## Verifying

Preview locally with `python3 -m http.server 8000 --bind 127.0.0.1` from the repo root and
open `http://127.0.0.1:8000/`. Anything that changes what a learner sees is checked in a
browser before it is called done.
