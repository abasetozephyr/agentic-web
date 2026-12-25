// Rules-change replay: compare an illustrative rule update against fixed,
// public fictional cases. The live Planner pack, personal session and Desk
// schedule are never modified. A change adopted for real must first have an
// official source and human review.

import { DOCUMENTS, PLANNER_PACK } from "./rules.js";
import { evaluate, explainMissing } from "./solver.js";
import { createSession, heldEntries } from "./plan.js";
import { addDays, pick } from "./i18n.js";

export const REPLAY_VISIT = "2027-01-26";

// Illustrative future rule sets. These are NOT reviewed official rules.
export const ILLUSTRATIVE_CHANGES = [
  {
    id: "bill-window-45",
    windowDays: 45,
    label: {
      en: "Illustrative: shorten the utility-bill window from 60 to 45 days",
      es: "Ilustrativo: acortar la ventana de la factura de 60 a 45 días",
    },
    describe: {
      en: "Compares the current 60-day window with an illustrative 45-day window.",
      es: "Compara la ventana actual de 60 días con una ventana ilustrativa de 45 días.",
    },
  },
  {
    id: "bill-window-75",
    windowDays: 75,
    label: {
      en: "Illustrative: extend utility-bill validity from 60 to 75 days",
      es: "Ilustrativo: ampliar la validez de la factura de 60 a 75 días",
    },
    describe: {
      en: "Compares the current 60-day window with an illustrative 75-day window.",
      es: "Compara la ventana actual de 60 días con una ventana ilustrativa de 75 días.",
    },
  },
];

export const REPLAY_SOURCE = "Illustrative only — not a real NYC rule change";

function buildSession(docs, billDaysAgo) {
  const session = createSession();
  session.visit = { borough: "Manhattan", date: REPLAY_VISIT };
  for (const [id, value] of Object.entries(docs)) {
    session.docs[id] = { held: true, ...(value || {}) };
  }
  if (billDaysAgo !== null && billDaysAgo !== undefined) {
    session.docs["utility-bill"] = { held: true, date: addDays(REPLAY_VISIT, -billDaysAgo) };
  }
  return session;
}

// Fixed fictional cases, each keyed only by documents and a bill date. The rule
// set under test is "the current pack" or "the current pack with a different
// utility-bill validity window".
export const REPLAY_CASES = [
  {
    id: "bill-50-days",
    title: { en: "Bill dated 50 days before the visit", es: "Factura fechada 50 días antes de la visita" },
    build: () => buildSession({
      "expired-foreign-passport": { date: "2025-12-10" },
      "college-id": {},
    }, 50),
  },
  {
    id: "bill-40-days",
    title: { en: "Bill dated 40 days before the visit", es: "Factura fechada 40 días antes de la visita" },
    build: () => buildSession({
      "expired-foreign-passport": { date: "2025-12-10" },
      "college-id": {},
    }, 40),
  },
  {
    id: "bill-20-days",
    title: { en: "Bill dated 20 days before the visit", es: "Factura fechada 20 días antes de la visita" },
    build: () => buildSession({
      "expired-foreign-passport": { date: "2025-12-10" },
      "college-id": {},
    }, 20),
  },
  {
    id: "missing-photo",
    title: { en: "No photo document (unchanged by a bill window)", es: "Sin documento con foto (sin cambio por la ventana de factura)" },
    build: () => buildSession({
      "foreign-birth-certificate": { variant: "certified" },
    }, 20),
  },
  {
    id: "diploma-closes",
    title: { en: "Diploma closes the gap (unchanged by a bill window)", es: "El diploma cierra la brecha (sin cambio por la ventana de factura)" },
    build: () => buildSession({
      "expired-foreign-passport": { date: "2025-12-10" },
      "us-diploma": {},
    }, 20),
  },
];

function documentsWithWindow(windowDays) {
  return DOCUMENTS.map(doc => (windowDays && doc.id === "utility-bill"
    ? { ...doc, validity: { ...doc.validity, days: windowDays } }
    : doc));
}

function statusFor(session, windowDays, lang) {
  const evaluation = evaluate(PLANNER_PACK, documentsWithWindow(windowDays), heldEntries(session), { refDate: REPLAY_VISIT });
  if (evaluation.met) {
    return {
      status: "open",
      reason: {
        en: "All four requirements are met under this rule set.",
        es: "Se cumplen los cuatro requisitos con este conjunto de reglas.",
      },
    };
  }
  const missing = explainMissing(PLANNER_PACK, evaluation, [], lang);
  return {
    status: "blocked",
    reason: missing?.text || { en: "A reviewed requirement is not met.", es: "No se cumple un requisito revisado." },
  };
}

/**
 * Compare the current rules with an illustrative rule change on fixed cases.
 * Pure: it reads no visitor state and writes nothing back to the Planner.
 */
export function runRuleChangeReplay(changeId, lang = "en") {
  const change = ILLUSTRATIVE_CHANGES.find(item => item.id === changeId) || ILLUSTRATIVE_CHANGES[0];
  const rows = REPLAY_CASES.map(def => {
    const session = def.build();
    const before = statusFor(session, null, lang);
    const after = statusFor(session, change.windowDays, lang);
    return {
      id: def.id,
      title: def.title,
      before,
      after,
      changed: before.status !== after.status,
    };
  });
  const summarize = key => ({
    open: rows.filter(row => row[key].status === "open").length,
    blocked: rows.filter(row => row[key].status === "blocked").length,
  });
  return {
    change,
    illustrative: true,
    before: summarize("before"),
    after: summarize("after"),
    rows,
    reopened: rows.filter(row => row.before.status === "blocked" && row.after.status === "open").map(row => row.id),
    closed: rows.filter(row => row.before.status === "open" && row.after.status === "blocked").map(row => row.id),
    unchanged: rows.filter(row => !row.changed).length,
    total: rows.length,
    requiresReview: true,
  };
}

export function replaySummary(lang) {
  return { en: "Illustrative only. Not an NYC rule change and not used by the Planner.", es: "Solo ilustrativo. No es un cambio real de NYC y el Planificador no lo usa." }[lang === "es" ? "es" : "en"];
}

export function explainRow(row, lang) {
  return pick(lang, row.after.reason);
}
