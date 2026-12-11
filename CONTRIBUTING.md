# Contributing

Thanks for looking at AITesterPath. Most useful contributions are corrections: a wrong
answer, an unclear explanation or a wrong syllabus reference. Read
[GUARDRAILS.md](GUARDRAILS.md) first; every content change has to follow it.

## Dev setup

You need Node 24 or newer (for the checks) and any way to serve static files. There is
nothing to install and no build step.

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8000/`. Opening the HTML files directly from disk does not work,
because the pages load their JSON with `fetch`.

## Checks

Both must pass before a pull request:

```bash
node scripts/check-content.mjs --strict
node --test
```

The validator checks every question and glossary entry against `data/syllabus.json`, and
fails on unsafe script patterns. CI runs the same two commands on Node 26.

## Project layout

```
index.html, start-here.html, privacy.html, 404.html
chapters/chN.html        study notes, one <section data-section="…"> per syllabus section
practice.html            chapter quiz
mock-exam.html           timed mock exam
glossary.html            searchable glossary
flashcards.html          glossary flashcards
css/style.css
js/                      progress, quiz, mock exam, flashcards, service worker setup
data/syllabus.json       chapters, sections, learning objectives
data/questions/chN.json  practice questions
data/glossary.json       glossary terms
scripts/                 content validator and its tests
```

## Guidelines

- **Own words only.** Never paste syllabus text, and never add the syllabus PDF or its text
  to the repository.
- **No exam questions.** Do not use or adapt questions from the official sample exam, exam
  dumps or other study sites.
- **Content is data.** JSON text is inserted with `textContent`, never `innerHTML`.
- **No external requests.** No CDN, fonts, analytics or embeds.
- **Relative paths only.**
- Keep pull requests small: one topic or one feature, at most five files.

## Filing issues

Use the **Content error** template for anything wrong in the notes or questions, and give
the Syllabus v2.0 section that supports the correction.

For a security issue, do not open a public issue. See [SECURITY.md](SECURITY.md).
