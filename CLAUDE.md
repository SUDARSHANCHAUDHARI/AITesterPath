# CLAUDE.md

Project context for Claude Code working on AITesterPath.

The shared instructions for every agent are in [AGENTS.md](AGENTS.md), and the content rules
are in [GUARDRAILS.md](GUARDRAILS.md). Claude Code does not load `AGENTS.md` on its own, so
read both at the start of a session.

## What this is

Free, unofficial study notes and practice questions for the ISTQB® CT-AI exam, Syllabus
v2.0. A static site: HTML, CSS and vanilla JavaScript, no build step and no dependencies.

## Rules

- Content in our own words only. Never paste syllabus text, and never add the syllabus PDF
  or its text to the repository.
- Insert JSON content with `textContent` or `createElement`, never `innerHTML`.
- No external requests of any kind: no CDN, fonts, analytics or embeds.
- Relative paths only.
- Always handle the failure path: a missing or malformed JSON file shows a readable message,
  and storage that is full or blocked does not break a quiz.
- Text and colours come from the stylesheet's custom properties, not inline styles.

## Commands

```bash
node scripts/check-content.mjs --strict         # content validator, as CI runs it
node --test                                     # validator tests
python3 -m http.server 8000 --bind 127.0.0.1   # local preview
```

## Claude-only working rules

- Edit for existing files, Write only for new files or a full rewrite.
- Never route a file write through Bash to get past a hook. If a hook blocks a change,
  report it and stop.
- Local-only files (`.claude/`, `.flow/`, any syllabus copy) are git-ignored and stay that
  way.
