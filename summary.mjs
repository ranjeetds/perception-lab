import {canonical} from "./scoring.mjs"
export function summarize(rows) {
  const groups = new Map();

  for (const row of rows) {
    const { question, state, value } = row;
    let group = groups.get(question);
    if (!group) {
      group = { question, values: new Set(), correct: 0, unknown: 0, errors: 0 };
      groups.set(question, group);
    }

    if (state === "Correct" || state === "Conflict") {
      group.values.add(canonical(value,question));
    }

    if (state === "Correct") {
      group.correct += 1;
    } else if (state === "Review" || state === "Ambiguous" || state === "Unknown" || state === "Unverified") {
      group.unknown += 1;
    } else if (state === "Error") {
      group.errors += 1;
    }
  }

  return Array.from(groups.values(), ({ question, values, correct, unknown, errors }) => ({
    question,
    disagreement: values.size > 1,
    correct,
    unknown,
    errors,
  }));
}
