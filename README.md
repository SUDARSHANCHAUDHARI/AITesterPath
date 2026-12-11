# AITesterPath

[![CI](https://github.com/SUDARSHANCHAUDHARI/AITesterPath/actions/workflows/ci.yml/badge.svg)](https://github.com/SUDARSHANCHAUDHARI/AITesterPath/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Syllabus](https://img.shields.io/badge/CT--AI%20Syllabus-v2.0-1b4a6b.svg)](#overview)
[![PWA](https://img.shields.io/badge/PWA-works%20offline-5a0fc8.svg)](#how-it-works)
[![Version](https://img.shields.io/badge/version-0.2.0-blue.svg)](#roadmap--status)
[![Live site](https://img.shields.io/badge/Live-site-green.svg)](https://sudarshanchaudhari.github.io/AITesterPath/)

> Free, unofficial study notes and practice questions for the ISTQB® CT-AI exam, Syllabus v2.0.

AITesterPath is a small static website for testers preparing for the ISTQB® Certified Tester AI
Testing (CT-AI) exam. It explains each syllabus chapter in plain language and lets you check
yourself with practice questions. It works offline once loaded and keeps no data anywhere but
your own browser.

**Live site:** <https://sudarshanchaudhari.github.io/AITesterPath/>

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Installation](#installation)
- [Usage](#usage)
- [How It Works](#how-it-works)
- [Development](#development)
- [Project Structure](#project-structure)
- [Roadmap / Status](#roadmap--status)
- [Tech Stack](#tech-stack)
- [Contributing](#contributing)
- [Credits and Acknowledgements](#credits-and-acknowledgements)
- [License](#license)
- [About](#about)

## Overview

The CT-AI exam covers seven chapters, from what AI is through to testing machine learning
systems and using AI in testing. AITesterPath is for testers who want short, readable notes
on each chapter and enough practice questions to find their weak spots before the exam.

**Not affiliated with ISTQB.** The ISTQB® name is a registered trademark of the International
Software Testing Qualifications Board. All notes, questions and definitions here are our own
wording. Read the official syllabus alongside them.

## Features

| Part | What it gives you |
| --- | --- |
| Study notes | One page per chapter (1–7), each topic tagged with its syllabus section and learning objective |
| Practice questions | 92 questions, at least two for each of the 43 examinable learning objectives, each answer explained |
| Glossary | 110 AI terms in plain language, searchable, linked to the notes |
| Flashcards | The glossary terms one at a time |
| Mock exam | 40 questions in 60 minutes, scored out of 44 with a pass mark of 29 |

Practice answers are saved in your browser's local storage so you can come back to what you
missed. The glossary, flashcards and mock exam store nothing. See `privacy.html`.

## Installation

No build step and no dependencies.

```bash
git clone https://github.com/SUDARSHANCHAUDHARI/AITesterPath.git
cd AITesterPath
```

Requirements: Python 3 (or any static file server) to preview the site, and Node 24 or newer to run
the checks (CI uses Node 26).

## Usage

Serve the folder with any static server:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8000/> and start with the "Start here" page.

## How It Works

* **Plain static pages.** Each chapter is an HTML page; questions and glossary terms are JSON
  files under `data/` that small vanilla JavaScript modules load and render.
* **Offline.** A service worker (`sw.js`) caches the site's pages and data files on the first
  visit, so it keeps working without a connection. `manifest.webmanifest` lets you install it.
* **Local progress only.** `js/progress.js` is the only script that uses local storage, and
  only for chapter practice answers. Nothing is sent anywhere.

## Development

```bash
node scripts/check-content.mjs --strict   # content validator, as CI runs it; fails when an objective has fewer than 2 questions
node --test                               # validator tests
```

The validator checks the question and glossary files against the syllabus map in
`data/syllabus.json`, the page footers, and the scripts for unsafe DOM calls and external URLs.
With `--syllabus <path to a local text copy>` it also flags any run of 12 or more words copied
from the syllabus. The syllabus itself is never committed.

## Project Structure

```
index.html, start-here.html, glossary.html, flashcards.html, mock.html, practice.html, privacy.html
chapters/ch1.html … ch7.html     study notes
data/syllabus.json               chapters, sections and learning objectives
data/questions/ch1.json … ch7.json
data/glossary.json
js/                              quiz, progress, glossary, flashcards, mock exam, service worker registration
css/style.css
sw.js, manifest.webmanifest      offline support
scripts/check-content.mjs        validator
```

## Roadmap / Status

**v0.2.0** (current): public on GitHub Pages; credits and acknowledgements for ISTQB® and the
syllabus authors; links to the official syllabus from every chapter; the official wording of
each of the 43 learning objectives quoted under its topic; sharper validator script checks;
CI on Node 26.

**v0.1.0**: all seven chapters of study notes, 92 practice questions, the glossary, flashcards
and the mock exam. Content follows CT-AI Syllabus v2.0.

## Tech Stack

* HTML, CSS and vanilla JavaScript (ES modules), with no framework and no build step
* Service worker and web app manifest for offline use
* Node built-ins (Node 24 or newer) for the validator and its tests (no npm dependencies)
* GitHub Actions for CI

## Contributing

Found a mistake? Open an issue with the "Content error" template. Content rules are in
[GUARDRAILS.md](GUARDRAILS.md) and the workflow in [CONTRIBUTING.md](CONTRIBUTING.md). In short:
write in your own words, cite the syllabus section, and never paste syllabus or exam text.

## Credits and Acknowledgements

We do not own the study material. The notes and questions are written in our own words and are
based on the **ISTQB® Certified Tester AI Testing (CT-AI) Syllabus, version 2.0** (released
17 April 2026). ISTQB® and the syllabus authors are its source and copyright owners.

* **Syllabus v2.0 authors:** Klaudia Dussa-Zieger (chair), Stuart Reid, Vipul Kocher, Qin Liu,
  Jarosław Hryszko, Kyle Alexander Siemens and Werner Henschelchen.
* **Syllabus v1.0 authors (2021), on which v2.0 builds:** Klaudia Dussa-Zieger (chair), Vipul
  Kocher, Qin Liu, Stuart Reid, Kyle Alexander Siemens, Werner Henschelchen and Adam Leon Smith.
* **Reviewers:** the many reviewers named in the syllabus's acknowledgements.

The syllabus is not included in this repository. Get it free from the
[ISTQB® CT-AI page](https://istqb.org/certifications/artificial-inteligence-tester/).

The idea of a free CT-AI study site came from
[ISTQB-AI-testing](https://github.com/nehasu19/ISTQB-AI-testing) by nehasu19, which covers
syllabus v1.0. No content was copied from it.

## License

MIT — see [LICENSE](LICENSE). See [NOTICE](NOTICE) for the trademark and syllabus
acknowledgements.

---

## About

I'm Sudarshan Kishor Chaudhari, a Senior Quality Engineer, Test Automation specialist, and AI systems builder based in Bangkok, Thailand.

I have 13+ years of experience in software quality engineering, working across SaaS, fintech, gaming, web, mobile, cloud, and digital signage platforms. My background combines hands-on test automation with QA leadership, test strategy, CI/CD, release quality, production investigation, and cross-platform validation.

Alongside my professional QA career, I run [SudarshanTechLabs](https://sudarshantechlabs.com/), my independent engineering and product lab where I design, build, test, and ship software across Android, web, AI, cybersecurity, developer tooling, and cross-platform applications.

### What I work on

- ⚙️ **Quality Engineering & Test Automation** — Playwright, Selenium, Cypress, Appium, API testing, automation frameworks, end-to-end testing, CI/CD, release gates, GitHub Actions, risk-based testing, and production validation
- 🤖 **AI Systems & Automation** — AI agents, multi-agent orchestration, MCP servers, AI-assisted QA, prompt tooling, developer workflows, automation systems, and Claude Code plugins
- 📱 **Mobile & Cross-Platform Applications** — Android applications built with Kotlin and Jetpack Compose, Google Play releases, automated build and publishing pipelines, and cross-platform development spanning iOS, web, Windows, and macOS
- 🌐 **Web Applications & Platforms** — Full-stack applications using Next.js, TypeScript, Firebase, Cloudflare, REST APIs, and modern web infrastructure
- 🛠️ **Developer Tooling & CLI Engineering** — Rust, Python, TypeScript, CLI utilities, multi-repository tooling, build automation, release tooling, and engineering productivity systems
- 🛡️ **Cybersecurity & Observability** — Threat detection, log analysis, security auditing, vulnerability assessment, monitoring, and security-focused developer tools
- 📺 **Digital Signage & Device Platforms** — Content validation, playback testing, device compatibility, production investigation, monitoring, and QA across diverse hardware and operating-system environments

My work sits at the intersection of quality engineering, automation, AI, and software development. I approach products with a QA mindset from the beginning: understanding failure modes, designing for testability, automating repetitive work, and building release confidence into the engineering process.

Through SudarshanTechLabs, I also build products and tools from idea to production, covering architecture, development, testing, CI/CD, release automation, monitoring, and ongoing maintenance.

🌐 [sudarshantechlabs.com](https://sudarshantechlabs.com/) · 💼 [LinkedIn](https://linkedin.com/in/sudarshan-chaudhari) · 🐙 [GitHub](https://github.com/SUDARSHANCHAUDHARI) · ✉️ [sunny.sudarshan@gmail.com](mailto:sunny.sudarshan@gmail.com)
