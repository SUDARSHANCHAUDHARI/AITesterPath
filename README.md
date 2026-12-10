# AITesterPath

> Free, unofficial study notes and practice questions for the ISTQB® CT-AI exam, Syllabus v2.0.

AITesterPath is a small static website for testers preparing for the ISTQB® Certified Tester AI
Testing (CT-AI) exam. It explains each syllabus chapter in plain language and lets you check
yourself with practice questions. It works offline once loaded and keeps no data anywhere but
your own browser.

**Not affiliated with ISTQB.** The ISTQB® name is a registered trademark of the International
Software Testing Qualifications Board. All notes, questions and definitions here are our own
wording. Read the official syllabus alongside them.

## What is in it

| Part | What it gives you |
| --- | --- |
| Study notes | One page per chapter (1–7), each topic tagged with its syllabus section and learning objective |
| Practice questions | 92 questions, at least two for each of the 43 examinable learning objectives, each answer explained |
| Glossary | 110 AI terms in plain language, searchable, linked to the notes |
| Flashcards | The glossary terms one at a time |
| Mock exam | 40 questions in 60 minutes, scored out of 44 with a pass mark of 29 |

Practice answers are saved in your browser's local storage so you can come back to what you
missed. The glossary, flashcards and mock exam store nothing. See `privacy.html`.

## Run it locally

No build step and no dependencies. Serve the folder with any static server:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8000/>.

## Check it

```bash
node scripts/check-content.mjs            # content validator, as CI runs it
node scripts/check-content.mjs --strict   # also fail when an objective has fewer than 2 questions
node --test                               # validator tests
```

The validator checks the question and glossary files against the syllabus map in
`data/syllabus.json`, the page footers, and the scripts for unsafe DOM calls and external URLs.
With `--syllabus <path to a local text copy>` it also flags any run of 12 or more words copied
from the syllabus. The syllabus itself is never committed.

## Layout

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

## Contributing

Found a mistake? Open an issue with the "Content error" template. Content rules are in
[GUARDRAILS.md](GUARDRAILS.md) and the workflow in [CONTRIBUTING.md](CONTRIBUTING.md). In short:
write in your own words, cite the syllabus section, and never paste syllabus or exam text.

## Licence

Code and content are released under the [MIT licence](LICENSE). See [NOTICE](NOTICE) for the
trademark and syllabus acknowledgements.
