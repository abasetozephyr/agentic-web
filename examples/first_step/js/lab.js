// Barrier Lab: 12 fixed fictional cases replayed against the baseline and the
// revised fictional Community Desk schedule. Also the isolated Rule Pack Lab
// that previews a data-only rule pack without touching the Planner.

import {
  DEMO_CHANGE, DESK_BASELINE, SAMPLE_VISIT_DATE, applyScheduleChange, pickSession,
} from "./desk.js";
import { ISSUANCE, ISSUANCE_VERSION, ISSUANCE_REVIEWED, REGION_BY_ID } from "./issuance.js";
import { createSession, evaluateBirth, evaluateIdnyc } from "./plan.js";
import { formatMoney, isIsoDate, pick } from "./i18n.js";

export function revisedSchedule() {
  const result = applyScheduleChange(DESK_BASELINE, DEMO_CHANGE);
  return result.ok ? result.schedule : DESK_BASELINE;
}

function idnycSession(schedule, { docs = [], variants = {}, letter, policy = "latest", address8 = {}, address9 = {} }) {
  const session = createSession();
  session.visit = { borough: "Manhattan", date: SAMPLE_VISIT_DATE };
  for (const id of docs) {
    session.docs[id] = { held: true };
  }
  for (const [id, variant] of Object.entries(variants)) {
    session.docs[id] = { held: true, variant };
  }
  if (letter) {
    session.addressRoute = letter;
    const chosen = pickSession(schedule, letter, SAMPLE_VISIT_DATE, policy);
    const signed = chosen ? chosen.date : "";
    if (letter === "idnyc8") {
      Object.assign(session.address8, { providerQualifies: true, daysInCity: 45, signed }, address8);
    } else {
      Object.assign(session.address9, { cityFunded: true, serviceDays: 75, mailPermission: true, signed }, address9);
    }
  }
  return session;
}

function birthSession({ proofs = [], mailAccess = true, paymentOk = true, category1 = false, onlinePossible = true, eligible = true }) {
  const session = createSession();
  session.goal = "birth-certificate";
  session.visit = { borough: "Manhattan", date: SAMPLE_VISIT_DATE };
  session.birth = {
    ...session.birth,
    bornInNyc: eligible,
    adult: eligible,
    onRecord: eligible,
    category1,
    mailAccess,
    paymentOk,
    onlinePossible,
    proofs,
  };
  return session;
}

export const BARRIER_CASES = [
  {
    id: "care-of-timing",
    title: { en: "Care-of letter: only an 18-day-old letter exists", es: "Carta de cuidado: solo existe una carta de hace 18 días" },
    category: { en: "Timing (care-of)", es: "Tiempo (cuidado de dirección)" },
    build: schedule => idnycSession(schedule, { docs: ["us-passport"], letter: "idnyc9", policy: "latest" }),
  },
  {
    id: "idnyc8-timing",
    title: { en: "Omit-address letter: latest session is 18 days before the visit", es: "Carta sin dirección: la última sesión es 18 días antes" },
    category: { en: "Timing (omit address)", es: "Tiempo (omitir dirección)" },
    build: schedule => idnycSession(schedule, { docs: ["us-passport"], letter: "idnyc8", policy: "latest" }),
  },
  {
    id: "idnyc8-stale",
    title: { en: "Omit-address letter: only the 33-day-old session is used", es: "Carta sin dirección: solo se usa la sesión de hace 33 días" },
    category: { en: "Timing (omit address)", es: "Tiempo (omitir dirección)" },
    build: schedule => idnycSession(schedule, { docs: ["us-passport"], letter: "idnyc8", policy: "earliest" }),
  },
  {
    id: "care-of-no-mail-permission",
    title: { en: "Care-of letter without permission to receive mail", es: "Carta de cuidado sin permiso para recibir correo" },
    category: { en: "Care-of requirements", es: "Requisitos de cuidado" },
    build: schedule => idnycSession(schedule, { docs: ["us-passport"], letter: "idnyc9", address9: { mailPermission: false } }),
  },
  {
    id: "care-of-not-city-funded",
    title: { en: "Care-of letter from an organization without City funding", es: "Carta de cuidado de una organización sin fondos de la Ciudad" },
    category: { en: "Care-of requirements", es: "Requisitos de cuidado" },
    build: schedule => idnycSession(schedule, { docs: ["us-passport"], letter: "idnyc9", address9: { cityFunded: false } }),
  },
  {
    id: "care-of-under-60-days",
    title: { en: "Care-of letter after 45 days of services", es: "Carta de cuidado tras 45 días de servicios" },
    category: { en: "Care-of requirements", es: "Requisitos de cuidado" },
    build: schedule => idnycSession(schedule, { docs: ["us-passport"], letter: "idnyc9", address9: { serviceDays: 45 } }),
  },
  {
    id: "missing-photo",
    title: { en: "Missing photo document with a valid care-of letter", es: "Falta documento con foto con carta de cuidado válida" },
    category: { en: "Missing photo", es: "Falta foto" },
    build: schedule => idnycSession(schedule, {
      docs: ["us-diploma"],
      variants: { "foreign-birth-certificate": "certified" },
      letter: "idnyc9",
      policy: "latest",
    }),
  },
  {
    id: "birth-no-mail",
    title: { en: "Birth certificate: two proofs but no mail access", es: "Acta de nacimiento: dos comprobantes pero sin acceso al correo" },
    category: { en: "Inaccessible mail", es: "Correo inaccesible" },
    build: () => birthSession({
      proofs: [
        { instance: "c8a", type: "utility", date: "2026-12-10", original: true, nameMatch: true, addressMatch: true },
        { instance: "c8b", type: "telephone", date: "2026-12-20", original: true, nameMatch: true, addressMatch: true },
      ],
      mailAccess: false,
    }),
  },
  {
    id: "birth-payment-barrier",
    title: { en: "Birth certificate: no way to pay the $17.75 fee (cash only)", es: "Acta de nacimiento: sin forma de pagar $17.75 (solo efectivo)" },
    category: { en: "Payment barrier", es: "Barrera de pago" },
    build: () => birthSession({
      proofs: [
        { instance: "c9a", type: "utility", date: "2026-12-10", original: true, nameMatch: true, addressMatch: true },
        { instance: "c9b", type: "telephone", date: "2026-12-20", original: true, nameMatch: true, addressMatch: true },
      ],
      paymentOk: false,
    }),
  },
  {
    id: "birth-duplicate-proof",
    title: { en: "Birth certificate: the same utility bill entered twice", es: "Acta de nacimiento: la misma factura ingresada dos veces" },
    category: { en: "Duplicate proof", es: "Comprobante duplicado" },
    build: () => birthSession({
      proofs: [
        { instance: "c10a", type: "utility", date: "2026-12-10", original: true, nameMatch: true, addressMatch: true },
        { instance: "c10b", type: "utility", date: "2026-12-10", original: true, nameMatch: true, addressMatch: true },
      ],
      onlinePossible: false,
    }),
  },
  {
    id: "birth-expired-proof",
    title: { en: "Birth certificate: one proof dated 67 days before the visit", es: "Acta de nacimiento: un comprobante fechado 67 días antes" },
    category: { en: "Expired proof", es: "Comprobante vencido" },
    build: () => birthSession({
      proofs: [
        { instance: "c11a", type: "utility", date: "2026-11-20", original: true, nameMatch: true, addressMatch: true },
        { instance: "c11b", type: "telephone", date: "2026-12-20", original: true, nameMatch: true, addressMatch: true },
      ],
      onlinePossible: false,
    }),
  },
  {
    id: "birth-ready",
    title: { en: "Birth certificate: two distinct proofs, mail access and a card", es: "Acta de nacimiento: dos comprobantes distintos, correo y tarjeta" },
    category: { en: "Ready", es: "Lista" },
    build: () => birthSession({
      proofs: [
        { instance: "c12a", type: "utility", date: "2026-12-10", original: true, nameMatch: true, addressMatch: true },
        { instance: "c12b", type: "telephone", date: "2026-12-20", original: true, nameMatch: true, addressMatch: true },
      ],
    }),
  },
];

function missingSummary(evaluation, lang) {
  const parts = [];
  for (const requirement of evaluation.requirements) {
    if (requirement.met) continue;
    if (requirement.key === "photo") {
      parts.push(lang === "es" ? "falta un documento con foto" : "no photo document");
    } else if (requirement.key === "dob") {
      parts.push(lang === "es" ? "falta la fecha de nacimiento" : "no date of birth");
    } else {
      parts.push(lang === "es" ? `faltan ${requirement.missing} de ${pick(lang, requirement.unit)}` : `${requirement.missing} ${pick(lang, requirement.unit)} short`);
    }
  }
  return parts.join(", ");
}

/**
 * Evaluate one fixed fictional case against a schedule.
 */
export function replayCase(caseDef, schedule, lang) {
  const session = caseDef.build(schedule);
  if (session.goal === "birth-certificate") {
    const result = evaluateBirth(session, lang, SAMPLE_VISIT_DATE);
    if (result.ready) {
      return {
        status: "open",
        reason: { en: "A reviewed route is ready with the first listed fee and steps.", es: "Hay una ruta revisada lista con la primera tarifa y pasos indicados." },
      };
    }
    const firstRoute = result.routes.find(route => route.id === "in-person-category2" && route.reasons.length)
      || result.routes.find(route => route.reasons.length);
    const reason = firstRoute?.reasons[0] || result.question;
    return { status: "blocked", reason };
  }
  const result = evaluateIdnyc(session, lang, SAMPLE_VISIT_DATE);
  if (result.evaluation.met) {
    return {
      status: "open",
      reason: { en: "All four requirements are met with the reviewed rules.", es: "Se cumplen los cuatro requisitos con las reglas revisadas." },
    };
  }
  if (result.address.chosen && !result.address.valid && result.address.problems.length) {
    return {
      status: "blocked",
      reason: {
        en: `Address letter fails: ${result.address.problems.map(problem => pick(lang, problem.text)).join(" ")}`,
        es: `La carta de domicilio falla: ${result.address.problems.map(problem => pick(lang, problem.text)).join(" ")}`,
      },
    };
  }
  return {
    status: "blocked",
    reason: {
      en: `Blocked: ${missingSummary(result.evaluation, lang)}.`,
      es: `Bloqueado: ${missingSummary(result.evaluation, lang)}.`,
    },
  };
}

export function runBarrierLab(lang) {
  const revised = revisedSchedule();
  const rows = BARRIER_CASES.map(caseDef => {
    const before = replayCase(caseDef, DESK_BASELINE, lang);
    const after = replayCase(caseDef, revised, lang);
    return {
      id: caseDef.id,
      title: caseDef.title,
      category: caseDef.category,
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
    rows,
    before: summarize("before"),
    after: summarize("after"),
    total: rows.length,
    improved: rows.filter(row => row.before.status === "blocked" && row.after.status === "open").map(row => row.id),
    worsened: rows.filter(row => row.before.status === "open" && row.after.status === "blocked").map(row => row.id),
    baselineVersion: DESK_BASELINE.version,
    revisedVersion: revised.version,
  };
}

// ---------------------------------------------------------------------------
// Rule Pack Lab
// ---------------------------------------------------------------------------

export const RULE_PACK_TEMPLATE = {
  jurisdiction: "England and Wales",
  purpose: "Birth certificate issuance guide",
  certification: "certified",
  officialSource: "https://www.gov.uk/order-copy-birth-death-marriage-certificate",
  reviewDate: "2026-12-24",
  version: "ew-2026.12.24",
  currency: "GBP",
  issuer: "General Register Office (GRO)",
  fees: [
    { id: "standard", label: "Standard certificate", amount: 12.5, dispatch: "Sent 4 days after you apply" },
    { id: "with-search", label: "Without an index reference, including the search fee", amount: 16, dispatch: "Sent 15 working days after you apply" },
  ],
  examples: [
    { input: "GRO index reference available", expectedOutcome: "Standard certificate", expectedAmount: 12.5 },
    { input: "No index reference", expectedOutcome: "Certificate including one search", expectedAmount: 16 },
  ],
};

const MESSAGES = {
  root: { en: "The rule pack must be a JSON object.", es: "El paquete de reglas debe ser un objeto JSON." },
  jurisdiction: { en: "jurisdiction is required: the region this pack covers.", es: "jurisdiction es obligatorio: la región que cubre este paquete." },
  purpose: { en: "purpose is required: what the pack is for, such as issuance.", es: "purpose es obligatorio: para qué sirve el paquete, por ejemplo emisión." },
  certification: { en: "certification must be \"certified\" or \"uncertified\".", es: "certification debe ser \"certified\" o \"uncertified\"." },
  officialSource: { en: "officialSource must be an https link to the official service.", es: "officialSource debe ser un enlace https al servicio oficial." },
  reviewDate: { en: "reviewDate must be a real date as YYYY-MM-DD.", es: "reviewDate debe ser una fecha real como AAAA-MM-DD." },
  version: { en: "version is required, such as ew-2026.12.24.", es: "version es obligatorio, por ejemplo ew-2026.12.24." },
  currency: { en: "currency must be a three-letter code such as GBP or EUR.", es: "currency debe ser un código de tres letras como GBP o EUR." },
  issuer: { en: "issuer is required.", es: "issuer es obligatorio." },
  fees: { en: "fees must list at least one fee with id, label, amount and dispatch.", es: "fees debe listar al menos una tarifa con id, label, amount y dispatch." },
  feeItem: { en: "Each fee needs a non-empty id, a label, a number amount of 0 or more, and a dispatch sentence.", es: "Cada tarifa necesita un id no vacío, label, un monto numérico de 0 o más y una frase de dispatch." },
  examples: { en: "examples must list at least one example outcome.", es: "examples debe listar al menos un resultado de ejemplo." },
  exampleItem: { en: "Each example needs input, expectedOutcome and expectedAmount.", es: "Cada ejemplo necesita input, expectedOutcome y expectedAmount." },
  exampleMismatch: { en: "An example's expectedAmount does not match any fee amount in the pack.", es: "expectedAmount de un ejemplo no coincide con ningún monto del paquete." },
};

export function validateRulePack(pack) {
  const errors = [];
  const add = (field, key) => errors.push({ field, message: MESSAGES[key] });
  if (!pack || typeof pack !== "object" || Array.isArray(pack)) {
    add("(root)", "root");
    return errors;
  }
  if (!pack.jurisdiction || typeof pack.jurisdiction !== "string") add("jurisdiction", "jurisdiction");
  if (!pack.purpose || typeof pack.purpose !== "string") add("purpose", "purpose");
  if (pack.certification !== "certified" && pack.certification !== "uncertified") add("certification", "certification");
  if (typeof pack.officialSource !== "string" || !pack.officialSource.startsWith("https://")) add("officialSource", "officialSource");
  if (!isIsoDate(pack.reviewDate)) add("reviewDate", "reviewDate");
  if (!pack.version || typeof pack.version !== "string") add("version", "version");
  if (typeof pack.currency !== "string" || !/^[A-Z]{3}$/.test(pack.currency)) add("currency", "currency");
  if (!pack.issuer || typeof pack.issuer !== "string") add("issuer", "issuer");
  if (!Array.isArray(pack.fees) || !pack.fees.length) {
    add("fees", "fees");
  } else {
    pack.fees.forEach((fee, index) => {
      if (!fee || typeof fee !== "object"
        || typeof fee.id !== "string" || !fee.id.trim()
        || typeof fee.label !== "string" || !fee.label.trim()
        || typeof fee.amount !== "number" || !Number.isFinite(fee.amount) || fee.amount < 0
        || typeof fee.dispatch !== "string" || !fee.dispatch.trim()) {
        errors.push({ field: `fees[${index}]`, message: MESSAGES.feeItem });
      }
    });
  }
  if (!Array.isArray(pack.examples) || !pack.examples.length) {
    add("examples", "examples");
  } else {
    const amounts = Array.isArray(pack.fees) ? pack.fees.map(fee => fee.amount) : [];
    pack.examples.forEach((example, index) => {
      if (!example || typeof example !== "object"
        || typeof example.input !== "string" || !example.input.trim()
        || typeof example.expectedOutcome !== "string" || !example.expectedOutcome.trim()
        || typeof example.expectedAmount !== "number") {
        errors.push({ field: `examples[${index}]`, message: MESSAGES.exampleItem });
        return;
      }
      if (!amounts.includes(example.expectedAmount)) {
        errors.push({ field: `examples[${index}].expectedAmount`, message: MESSAGES.exampleMismatch });
      }
    });
  }
  return errors;
}

export function parseRulePack(text) {
  try {
    return { pack: JSON.parse(text), error: null };
  } catch (error) {
    return { pack: null, error: error.message };
  }
}

/**
 * Preview a pack against the Ireland baseline in isolation. No currency
 * conversion: each side stays in its own currency.
 */
export function previewRulePack(pack, lang) {
  const errors = validateRulePack(pack);
  const baseline = REGION_BY_ID.ie;
  if (errors.length) {
    return { valid: false, errors, baseline: { name: baseline.name, fees: baseline.fees, standardRoute: baseline.standardRoute }, lang };
  }
  const fees = pack.fees.map(fee => ({
    ...fee,
    formatted: formatMoney(lang, fee.amount, pack.currency),
  }));
  return {
    valid: true,
    errors: [],
    pack: {
      jurisdiction: pack.jurisdiction,
      purpose: pack.purpose,
      certification: pack.certification,
      officialSource: pack.officialSource,
      reviewDate: pack.reviewDate,
      version: pack.version,
      issuer: pack.issuer,
      currency: pack.currency,
    },
    fees,
    examples: pack.examples,
    baseline: {
      name: baseline.name,
      fees: baseline.fees.map(fee => ({ ...fee, formatted: formatMoney(lang, fee.amount, fee.currency) })),
      standardRoute: baseline.standardRoute,
    },
    note: {
      en: "Preview only: this sandbox draws only from the JSON you entered. The Ireland baseline stays in EUR and the preview stays in its own currency; nothing is converted. Leaving the sandbox restores the Planner unchanged.",
      es: "Solo vista previa: este entorno usa solo el JSON que ingresaste. La base de Irlanda queda en EUR y la vista previa en su propia moneda; nada se convierte. Al salir se restaura el Planificador sin cambios.",
    },
  };
}

export function issuanceBaseline() {
  return { version: ISSUANCE_VERSION, reviewed: ISSUANCE_REVIEWED, regions: ISSUANCE.regions };
}
