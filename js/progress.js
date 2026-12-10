// Study progress, kept in this browser's localStorage only.
// Every key starts with PREFIX so a reset never touches anything else on the origin.
// If storage is blocked or full, the functions degrade quietly: answers still work for the
// current page, they just are not remembered.

const PREFIX = "atp:v1:";
const ANSWERS_KEY = `${PREFIX}answers`;

function readAll() {
  try {
    const raw = localStorage.getItem(ANSWERS_KEY);
    if (raw === null) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(answers) {
  try {
    localStorage.setItem(ANSWERS_KEY, JSON.stringify(answers));
    return true;
  } catch {
    return false;
  }
}

/** True when progress can be saved in this browser. */
export function storageAvailable() {
  try {
    const probe = `${PREFIX}probe`;
    localStorage.setItem(probe, "1");
    localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

/** Last saved result per question id: { chosen, correct, at }. */
export function loadAnswers() {
  return readAll();
}

/** Save the latest answer to one question. Returns false if it could not be stored. */
export function saveAnswer(questionId, chosen, correct) {
  const answers = readAll();
  answers[questionId] = { chosen, correct, at: new Date().toISOString() };
  return writeAll(answers);
}

/** Counts for a list of questions: how many answered, how many right at the last try. */
export function stats(questions, answers = readAll()) {
  let answered = 0;
  let correct = 0;
  for (const q of questions) {
    const a = answers[q.id];
    if (!a) continue;
    answered += 1;
    if (a.correct) correct += 1;
  }
  return { total: questions.length, answered, correct };
}

/** Remove the saved answers for these question ids. Returns false if storage failed. */
export function resetQuestions(questionIds) {
  const answers = readAll();
  for (const id of questionIds) delete answers[id];
  return writeAll(answers);
}
