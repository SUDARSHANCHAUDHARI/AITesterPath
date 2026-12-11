# Content guardrails

Every page, question and glossary entry in AITesterPath follows these rules. A change that
breaks one is not merged.

## Source

1. The only source is the **ISTQB CT-AI Syllabus v2.0** (GA, 2026/04/17). Cover only its
   examinable chapters (1–7) and use its terms.
2. Every topic names its syllabus section (for example "Syllabus v2.0 §3.3.1"). Never cite a
   section number you have not checked in the syllabus.
3. A fact that is not in the syllabus is marked **Background (not in the syllabus)**.

## Own words

4. Write in your own words. Never copy syllabus, glossary or standards text. A short quote is
   allowed only when the exact wording matters, and it must be marked as a quote with its
   section.
   The learning objective statements are the one planned exception: their exact wording is
   stored as `statement` in `data/syllabus.json`, credited to ISTQB and the authors. A page
   may quote one only inside an element marked `data-lo-quote="AI-x.y.z"`, and the validator
   fails the build unless the text matches the stored statement exactly. Nothing else from
   the syllabus is quoted this way.
5. Glossary definitions are reworded, not copied from syllabus section 9.
6. Never commit the syllabus PDF or its extracted text. Keep them outside the repository.

## Questions

7. Every question is written from one learning objective and names it (`lo`, `section`, `k`).
8. Never use, reword or adapt questions from the official sample exam, exam dumps, other
   study sites or other courses. Do not open them while writing questions.
9. Every question has four options, one correct answer and an explanation of why the answer
   is right and why each other option is wrong.

## Wording

10. Call this "study notes" and "practice questions". Never call it a course, a training or
    an accredited or official resource. The syllabus allows only accredited training
    providers to advertise a training course based on it.
11. Every page footer says it is unofficial, based on CT-AI Syllabus v2.0, and not affiliated
    with ISTQB.
12. Keep it free and non-commercial: no ads, payments or paid tiers without written approval
    from ISTQB first.

## Before merge

13. Each chapter is checked against that chapter's learning objectives: every examinable
    objective has content and at least two questions.
14. `node scripts/check-content.mjs` passes.
