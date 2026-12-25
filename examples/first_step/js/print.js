// Printable handoff sheets in English and Spanish. Two versions: the full
// checklist, or a discreet next-step-only sheet. Nothing from chat, and no
// circumstance the visitor did not select, is ever printed.

import { REVIEWED, SOURCES, STAFF_FACTS } from "./rules.js";
import { formatDate, formatMoney, isRtl, pick } from "./i18n.js";
import { PRINT_EXTRA } from "./translations.js";
import { evaluateBirth, evaluateIdnyc, BIRTH_PROOF_TYPES } from "./plan.js";

function heldNames(session, lang, docs) {
  const names = [];
  for (const doc of docs) {
    const state = session.docs[doc.id];
    if (state && state.held) {
      let label = pick(lang, doc.name);
      if (doc.variants && state.variant) {
        const variant = doc.variants.find(v => v.id === state.variant);
        if (variant) label += ` (${pick(lang, variant.label).toLowerCase()})`;
      }
      if (state.date) label += ` — ${formatDate(lang, state.date)}`;
      names.push(label);
    }
  }
  return names;
}

export function buildPrintModel({ session, lang, mode, refDate }) {
  const isBirth = session.goal === "birth-certificate";
  const idnyc = isBirth ? null : evaluateIdnyc(session, lang, refDate);
  const birth = isBirth ? evaluateBirth(session, lang, refDate) : null;
  const visitDate = session.visit?.date || "";
  const baseStrings = {
    titleIdnyc: "IDNYC document checklist",
    titleBirth: "NYC birth certificate checklist",
    nextOnly: "My next step",
    official: "Unofficial guide",
    reviewed: "Rules reviewed",
    visit: "Proposed visit (not booked)",
    bring: "What to bring",
    steps: "Steps",
    questions: "Questions for staff or 311",
    script: "What to say at the desk",
    sources: "Official sources",
    noDocs: "No documents selected yet.",
    none: "None",
    full: "Full checklist",
    discreet: "Next step only",
    languageAssist: "Free language help",
  };
  const esStrings = {
    titleIdnyc: "Lista de documentos para IDNYC",
    titleBirth: "Lista para el acta de nacimiento de NYC",
    nextOnly: "Mi próximo paso",
    official: "Guía no oficial",
    reviewed: "Reglas revisadas",
    visit: "Visita propuesta (no reservada)",
    bring: "Qué llevar",
    steps: "Pasos",
    questions: "Preguntas para el personal o el 311",
    script: "Qué decir en la ventanilla",
    sources: "Fuentes oficiales",
    noDocs: "Aún no hay documentos seleccionados.",
    none: "Ninguna",
    full: "Lista completa",
    discreet: "Solo el próximo paso",
    languageAssist: "Ayuda gratis con idiomas",
  };
  const t = lang === "es" ? esStrings : { ...baseStrings, ...(PRINT_EXTRA[lang] || {}) };
  const draft = Boolean(PRINT_EXTRA[lang]);
  const sheetLabels = {
    whatToBring: { en: "What to bring", es: "Qué llevar", ...Object.fromEntries(Object.entries(PRINT_EXTRA).map(([code, value]) => [code, value.bring])) },
    nextStep: { en: "Next step", es: "Próximo paso", ...Object.fromEntries(Object.entries(PRINT_EXTRA).map(([code, value]) => [code, value.discreet])) },
    steps: { en: "Steps", es: "Pasos", ...Object.fromEntries(Object.entries(PRINT_EXTRA).map(([code, value]) => [code, value.steps])) },
    staffQuestions: { en: "Questions for staff or 311", es: "Preguntas para el personal o el 311", ...Object.fromEntries(Object.entries(PRINT_EXTRA).map(([code, value]) => [code, value.questions])) },
    deskScript: { en: "What to say at the desk", es: "Qué decir en la ventanilla", ...Object.fromEntries(Object.entries(PRINT_EXTRA).map(([code, value]) => [code, value.script])) },
    officialSources: { en: "Official sources", es: "Fuentes oficiales", ...Object.fromEntries(Object.entries(PRINT_EXTRA).map(([code, value]) => [code, value.sources])) },
  };

  const model = {
    lang,
    mode,
    draft,
    labels: sheetLabels,
    title: mode === "discreet" ? t.nextOnly : (isBirth ? t.titleBirth : t.titleIdnyc),
    metaLine: `${t.official} · ${t.reviewed} ${formatDate(lang, REVIEWED)} · ${isBirth ? "doh-2026.12.24" : "idnyc-2026.12.24"}`,
    visitLine: visitDate ? `${t.visit}: ${formatDate(lang, visitDate, "long")}` : "",
    bring: [],
    steps: [],
    questions: [],
    script: "",
    sources: [],
    languageAssist: pick(lang, STAFF_FACTS.languageLine),
  };

  const docs = isBirth ? [] : (idnyc?.evaluation?.perDoc || []).filter(item => item.entry?.id && !item.entry.id.endsWith("-letter")).map(item => item.doc);

  if (mode === "discreet") {
    if (isBirth) {
      model.steps = [pick(lang, birth.nextStep)];
      model.questions = birth.ready ? [] : [pick(lang, birth.question)];
      model.sources = [{ label: pick(lang, SOURCES.doh311.label), url: SOURCES.doh311.url }];
    } else {
      model.steps = [pick(lang, idnyc.nextStep)];
      if (idnyc.missing?.suggestion) {
        model.bring = [`${pick(lang, idnyc.missing.suggestion.title)} — ${pick(lang, idnyc.missing.suggestion.outputs)}`];
      } else if (idnyc.missing) {
        model.questions = [pick(lang, idnyc.missing.question)];
      }
      const source = idnyc.missing?.source || SOURCES.calculator;
      model.sources = [{ label: pick(lang, source.label), url: source.url }];
    }
    return model;
  }

  if (isBirth) {
    model.bring = [pick(lang, birth.nextStep)];
    if (session.birth.proofs?.length) {
      model.steps = session.birth.proofs.map(proof => {
        const type = BIRTH_PROOF_TYPES.find(item => item.id === proof.type);
        return `${type ? pick(lang, type.label) : proof.type} — ${proof.date || "?"}`;
      });
    }
    const readyRoute = birth.routes.find(route => route.feasible);
    if (readyRoute) {
      model.steps = model.steps.concat(readyRoute.steps.map(step => pick(lang, step)));
    }
    if (!birth.ready) model.questions = [pick(lang, birth.question)];
    model.sources = [
      { label: pick(lang, SOURCES.doh311.label), url: SOURCES.doh311.url },
      { label: pick(lang, SOURCES.dohFees.label), url: SOURCES.dohFees.url },
      { label: pick(lang, SOURCES.dohAppointment.label), url: SOURCES.dohAppointment.url },
    ];
    model.script = lang === "es"
      ? "Hola. Nací en la ciudad de Nueva York y pido mi propia acta de nacimiento. Quiero confirmar qué documentos necesito y cómo pagar (sin efectivo). ¿Pueden ayudarme con un intérprete gratis si hace falta?"
      : (PRINT_EXTRA[lang]?.scriptBirth
        ? PRINT_EXTRA[lang].scriptBirth
        : "Hello. I was born in New York City and I am ordering my own birth certificate. I want to confirm which documents I need and how to pay (no cash). Can you help me with a free interpreter if needed?");
    return model;
  }

  const documentNames = heldNames(session, lang, docs);
  if (idnyc.address.chosen && idnyc.address.valid) {
    documentNames.push(pick(lang, idnyc.address.route.title));
  }
  model.bring = documentNames.length ? documentNames : [t.noDocs];
  if (idnyc.missing?.suggestion) {
    model.bring.push(`${pick(lang, idnyc.missing.suggestion.title)} — ${pick(lang, idnyc.missing.suggestion.outputs)}`);
  }
  model.steps = [pick(lang, idnyc.nextStep)];
  if (!idnyc.evaluation.met) {
    model.questions = [pick(lang, idnyc.missing?.question || {
      en: `Ask IDNYC staff or call 311 about the missing requirements.`,
      es: `Pregunta al personal de IDNYC o llama al 311 sobre los requisitos que faltan.`,
    })];
  }
  model.sources = [
    { label: pick(lang, SOURCES.calculator.label), url: SOURCES.calculator.url },
    { label: pick(lang, SOURCES.k311.label), url: SOURCES.k311.url },
  ];
  if (visitDate) model.sources.push({ label: pick(lang, SOURCES.locations.label), url: SOURCES.locations.url });
  model.script = lang === "es"
    ? `Hola. Solicito mi primera tarjeta IDNYC. Traigo: ${documentNames.join(", ") || "los documentos que tengo"}. ${idnyc.evaluation.met ? "¿Está completa mi documentación?" : "¿Qué documento puede cubrir lo que falta?"}`
    : (PRINT_EXTRA[lang]?.scriptIdnyc
      ? PRINT_EXTRA[lang].scriptIdnyc.replace("{docs}", documentNames.join(", ") || PRINT_EXTRA[lang].fallbackDocs).replace("{ask}", idnyc.evaluation.met ? PRINT_EXTRA[lang].scriptAskReady : PRINT_EXTRA[lang].scriptAskMissing)
      : `Hello. I am applying for my first IDNYC card. I have: ${documentNames.join(", ") || "the documents I have"}. ${idnyc.evaluation.met ? "Do these documents meet the requirements?" : "Which document can cover what is missing?"}`);
  return model;
}

export function renderPrintSheet(model) {
  const lang = model.lang === "es" ? "es" : model.lang;
  const labels = model.labels || {
    whatToBring: { en: "What to bring", es: "Qué llevar" },
    nextStep: { en: "Next step", es: "Próximo paso" },
    steps: { en: "Steps", es: "Pasos" },
    staffQuestions: { en: "Questions for staff or 311", es: "Preguntas para el personal o el 311" },
    deskScript: { en: "What to say at the desk", es: "Qué decir en la ventanilla" },
    officialSources: { en: "Official sources", es: "Fuentes oficiales" },
  };
  const label = key => pick(lang, labels[key]);
  const sheet = document.createElement("article");
  sheet.className = "print-sheet";
  sheet.dir = isRtl(lang) ? "rtl" : "ltr";
  const h1 = document.createElement("h1");
  h1.textContent = model.title;
  const meta = document.createElement("p");
  meta.className = "print-meta";
  meta.textContent = model.metaLine + (model.visitLine ? ` · ${model.visitLine}` : "");
  sheet.append(h1, meta);

  if (model.bring.length) {
    const h2 = document.createElement("h2");
    h2.textContent = label("whatToBring");
    const ul = document.createElement("ul");
    for (const item of model.bring) {
      const li = document.createElement("li");
      li.textContent = item;
      ul.append(li);
    }
    sheet.append(h2, ul);
  }
  if (model.steps.length) {
    const h2 = document.createElement("h2");
    h2.textContent = model.mode === "discreet" ? label("nextStep") : label("steps");
    const ol = document.createElement("ol");
    for (const item of model.steps) {
      const li = document.createElement("li");
      li.textContent = item;
      ol.append(li);
    }
    sheet.append(h2, ol);
  }
  if (model.questions.length) {
    const h2 = document.createElement("h2");
    h2.textContent = label("staffQuestions");
    const ul = document.createElement("ul");
    for (const item of model.questions) {
      const li = document.createElement("li");
      li.textContent = item;
      ul.append(li);
    }
    sheet.append(h2, ul);
  }
  if (model.script && model.mode !== "discreet") {
    const h2 = document.createElement("h2");
    h2.textContent = label("deskScript");
    const p = document.createElement("p");
    p.className = "print-script";
    p.textContent = model.script;
    sheet.append(h2, p);
  }
  const h2 = document.createElement("h2");
  h2.textContent = label("officialSources");
  const ul = document.createElement("ul");
  for (const source of model.sources) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = source.url;
    a.textContent = source.label;
    a.rel = "noreferrer";
    a.target = "_blank";
    li.append(a);
    ul.append(li);
  }
  sheet.append(h2, ul);
  if (model.mode !== "discreet") {
    const p = document.createElement("p");
    p.className = "print-meta";
    p.textContent = model.languageAssist;
    sheet.append(p);
  }
  return sheet;
}
