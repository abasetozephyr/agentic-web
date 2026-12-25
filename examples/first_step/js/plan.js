// Session model and route evaluation for the Planner. Everything here is pure
// and in memory: no storage, no network, no personal identifiers.

import {
  ADDRESS_ROUTES, ALTERNATIVES, BIRTH_CERT, DOCUMENTS, DOC_BY_ID, PLANNER_PACK,
  SOURCES, STAFF_FACTS,
} from "./rules.js";
import {
  countDistinctProofs, diffEvaluations, evaluate, explainMissing, rankAlternatives,
} from "./solver.js";
import { addDays, addYears, daysBetween, isIsoDate, pick } from "./i18n.js";

export const SAMPLE_TODAY = "2026-12-24";
export const SAMPLE_VISIT = "2027-01-26";

const ADDRESS_DOCS = [
  {
    id: "idnyc8-letter", group: "residency",
    name: { en: "IDNYC-8 letter (no address)", es: "Carta IDNYC-8 (sin dirección)" },
    identity: 0, residency: 1, photo: false, dob: false,
    validity: { type: "current" }, source: SOURCES.materials,
  },
  {
    id: "idnyc9-letter", group: "residency",
    name: { en: "IDNYC-9 care-of letter", es: "Carta de cuidado de dirección IDNYC-9" },
    identity: 0, residency: 1, photo: false, dob: false,
    validity: { type: "current" }, source: SOURCES.materials,
  },
];
const ALL_DOCS = DOCUMENTS.concat(ADDRESS_DOCS);

export function createSession() {
  return {
    goal: "idnyc",
    docs: {},
    addressRoute: "none",
    address8: { providerQualifies: false, daysInCity: "", signed: "" },
    address9: { cityFunded: false, serviceDays: "", mailPermission: false, signed: "" },
    lookupConsent: false,
    lookupFailed: false,
    birth: {
      bornInNyc: null,
      adult: null,
      onRecord: null,
      category1: null,
      mailAccess: null,
      appointment: false,
      paymentOk: null,
      onlinePossible: null,
      proofs: [],
      orderMethod: null,
    },
    certificate: { requested: false, received: false, method: null },
    visit: { borough: "", date: "" },
    changed: false,
  };
}

export function cloneSession(session) {
  return JSON.parse(JSON.stringify(session));
}

// One clearly fictional sample session for the replay. It is kept apart from
// any personal session.
export function sampleSession(step = 0) {
  const session = createSession();
  session.sample = true;
  session.visit = { borough: "Manhattan", date: SAMPLE_VISIT };
  session.docs["expired-foreign-passport"] = { held: true, date: "2025-12-10" };
  session.docs["utility-bill"] = { held: true, date: "2026-12-01" };
  if (step === 1) {
    session.docs["foreign-birth-certificate"] = { held: true, variant: "research" };
  } else if (step === 2 || step === 4) {
    session.docs["foreign-birth-certificate"] = { held: true, variant: "certified" };
  } else if (step === 3) {
    session.docs["us-diploma"] = { held: true };
  }
  session.sampleStep = step;
  return session;
}

export const SAMPLE_STEPS = [
  { id: 0, focus: "gap", title: { en: "One point short", es: "Falta un punto" } },
  { id: 1, focus: "research", title: { en: "The €5 warning", es: "La advertencia de €5" } },
  { id: 2, focus: "certified", title: { en: "Certified route closes the gap", es: "La copia certificada cierra la brecha" } },
  { id: 3, focus: "diploma", title: { en: "A diploma avoids the order", es: "Un diploma evita el pedido" } },
  { id: 4, focus: "issuer", title: { en: "Switch the issuing region", es: "Cambiar la región emisora" } },
];

export function sampleIssuanceRegion(step) {
  return step === 4 ? "ew" : "ie";
}

export function heldEntries(session) {
  const entries = [];
  for (const doc of DOCUMENTS) {
    const state = session.docs[doc.id];
    if (state && state.held) {
      entries.push({ id: doc.id, variant: state.variant, date: state.date });
    }
  }
  return entries;
}

export function signedDateFor(session) {
  if (session.addressRoute === "idnyc8") return session.address8.signed;
  if (session.addressRoute === "idnyc9") return session.address9.signed;
  return "";
}

/**
 * Evaluate the chosen no-address letter against the reviewed form rules.
 * Returns problems (blocking) and the point it contributes when valid.
 */
export function evaluateAddressRoute(session, refDate, lang = "en") {
  const routeId = session.addressRoute;
  if (!routeId || routeId === "none") {
    return { chosen: false, valid: false, route: null, problems: [], residency: 0 };
  }
  const route = ADDRESS_ROUTES[routeId];
  const problems = [];
  if (routeId === "idnyc8") {
    const answer = session.address8;
    if (!answer.providerQualifies) {
      problems.push({ key: "providerQualifies", text: { en: "The letter must come from a New York City agency, nonprofit organization or religious institution that serves people without a stable residence.", es: "La carta debe venir de una agencia, organización sin fines de lucro o institución religiosa de NYC que atiende a personas sin vivienda estable." } });
    }
    const days = Number(answer.daysInCity);
    if (answer.daysInCity === "" || Number.isNaN(days) || days < route.minDaysInCity) {
      problems.push({ key: "daysInCity", text: { en: `The form confirms at least ${route.minDaysInCity} days living in NYC. Entered: ${answer.daysInCity === "" ? "not answered" : days} day${days === 1 ? "" : "s"}.`, es: `El formulario confirma al menos ${route.minDaysInCity} días viviendo en NYC. Ingresado: ${answer.daysInCity === "" ? "sin respuesta" : days + " día" + (days === 1 ? "" : "s")}.` } });
    }
    const window = checkSignedWindow(answer.signed, refDate, route.windowDays, lang);
    if (window.problem) problems.push({ key: "signed", text: window.problem });
    return { chosen: true, valid: problems.length === 0, route, problems, residency: problems.length === 0 ? route.residency : 0, window };
  }
  const answer = session.address9;
  if (!answer.cityFunded) {
    problems.push({ key: "cityFunded", text: { en: "The organization must be located in NYC, serve homeless individuals and receive funding from the City of New York.", es: "La organización debe estar en NYC, atender a personas sin hogar y recibir fondos de la ciudad de Nueva York." } });
  }
  const days = Number(answer.serviceDays);
  if (answer.serviceDays === "" || Number.isNaN(days) || days < route.minServiceDays) {
    problems.push({ key: "serviceDays", text: { en: `The form affirms ${route.minServiceDays} days of services. Entered: ${answer.serviceDays === "" ? "not answered" : days + " day" + (days === 1 ? "" : "s")}.`, es: `El formulario afirma ${route.minServiceDays} días de servicios. Ingresado: ${answer.serviceDays === "" ? "sin respuesta" : days + " día" + (days === 1 ? "" : "s")}.` } });
  }
  if (!answer.mailPermission) {
    problems.push({ key: "mailPermission", text: { en: "The organization must agree that you may receive mail in its care. Without that permission this letter does not qualify.", es: "La organización debe aceptar que recibas correo a su nombre. Sin ese permiso, la carta no califica." } });
  }
  const window = checkSignedWindow(answer.signed, refDate, route.windowDays, lang);
  if (window.problem) problems.push({ key: "signed", text: window.problem });
  return { chosen: true, valid: problems.length === 0, route, problems, residency: problems.length === 0 ? route.residency : 0, window };
}

function checkSignedWindow(signed, refDate, windowDays, lang) {
  if (!signed) {
    return { problem: { en: `Enter the date the letter was signed. It must be submitted within ${windowDays} days of that date.`, es: `Escribe la fecha de la firma. Debe presentarse dentro de ${windowDays} días de esa fecha.` }, days: null, limit: windowDays };
  }
  if (!isIsoDate(signed)) {
    return { problem: { en: "The signature date is not a valid date.", es: "La fecha de firma no es válida." }, days: null, limit: windowDays };
  }
  if (!refDate) {
    return { problem: null, days: null, limit: windowDays, unchecked: true };
  }
  const days = daysBetween(signed, refDate);
  if (days < 0) {
    return { problem: { en: "The signature date is after the reference date. Check the date.", es: "La fecha de firma es posterior a la fecha de referencia. Revisa la fecha." }, days, limit: windowDays };
  }
  if (days > windowDays) {
    return {
      problem: {
        en: `Signed ${days} days before the visit. The letter must be submitted within ${windowDays} days, so it is ${days - windowDays} day${days - windowDays === 1 ? "" : "s"} too old.`,
        es: `Firmada ${days} días antes de la visita. Debe presentarse dentro de ${windowDays} días, así que está ${days - windowDays} día${days - windowDays === 1 ? "" : "s"} de más.`,
      },
      days, limit: windowDays,
    };
  }
  return { problem: null, days, limit: windowDays };
}

/**
 * Evaluate the IDNYC goal: totals, address letter, ranked alternatives and
 * the plain-language next step. Never produces an eligibility verdict.
 */
export function evaluateIdnyc(session, lang, refDate) {
  const entries = heldEntries(session);
  const address = evaluateAddressRoute(session, refDate, lang);
  const withLetter = entries.slice();
  if ((session.addressRoute === "idnyc8" || session.addressRoute === "idnyc9") && address.valid) {
    withLetter.push({ id: `${session.addressRoute}-letter` });
  }
  const evaluation = evaluate(PLANNER_PACK, ALL_DOCS, withLetter, { refDate });
  const ranked = rankAlternatives(ALTERNATIVES, PLANNER_PACK, ALL_DOCS, entries, evaluation, { refDate });
  const missing = explainMissing(PLANNER_PACK, evaluation, ranked, lang);
  const rejected = [];

  // Documents that are held but do not count for the reference date.
  for (const item of evaluation.perDoc) {
    if (item.doc.id === "idnyc8-letter" || item.doc.id === "idnyc9-letter") {
      continue;
    }
    if (!item.accepted && item.variant?.why) {
      rejected.push({ id: item.doc.id, reason: item.variant.why, source: item.doc.source });
    }
    if (!item.validity.ok && item.validity.reason) {
      rejected.push({ id: item.doc.id, reason: item.validity.reason, source: item.doc.source });
    }
  }
  if (address.chosen && !address.valid) {
    rejected.push({
      id: `${session.addressRoute}-letter`,
      reason: {
        en: `The address letter does not count yet: ${address.problems.map(problem => pick(lang, problem.text)).join(" ")}`,
        es: `La carta de domicilio aún no cuenta: ${address.problems.map(problem => pick(lang, problem.text)).join(" ")}`,
      },
      source: SOURCES.materials,
    });
  }

  // The address letter's own problems are shown separately too.
  let nextStep;
  if (evaluation.met) {
    nextStep = {
      en: "These documents cover all four requirements. Bring originals or copies certified by the issuing agency. IDNYC makes the final decision.",
      es: "Estos documentos cubren los cuatro requisitos. Lleva originales o copias certificadas por la agencia emisora. IDNYC toma la decisión final.",
    };
  } else if (!evaluation.perDoc.length) {
    nextStep = {
      en: "Select the documents you have to see what is missing, or open the sample replay.",
      es: "Selecciona los documentos que tienes para ver qué falta, o abre la repetición de ejemplo.",
    };
  } else if (missing) {
    nextStep = missing.suggestion
      ? {
        en: `You are ${describeGap(evaluation, lang)}. ${pick(lang, missing.text)}`,
        es: `Te ${gapEs(evaluation)}. ${pick(lang, missing.text)}`,
      }
      : {
        en: `You are ${describeGap(evaluation, lang)}. ${pick(lang, missing.text)}`,
        es: `Te ${gapEs(evaluation)}. ${pick(lang, missing.text)}`,
      };
  } else {
    nextStep = { en: "Check the requirements above.", es: "Revisa los requisitos de arriba." };
  }

  return {
    evaluation, address, ranked, missing, rejected, nextStep,
    entries,
    language: STAFF_FACTS.languageLine,
  };
}

function describeGap(evaluation, lang) {
  const parts = [];
  if (!evaluation.requirements.find(r => r.key === "identity").met) {
    const gap = evaluation.requirements.find(r => r.key === "identity").missing;
    parts.push(`${gap} identity point${gap === 1 ? "" : "s"} short`);
  }
  if (!evaluation.flags.photo) parts.push("no photo document");
  if (!evaluation.flags.dob) parts.push("no document showing your date of birth");
  if (!evaluation.requirements.find(r => r.key === "residency").met) parts.push("no NYC residency proof");
  return parts.join(", ") || "checking your documents";
}

function gapEs(evaluation) {
  const parts = [];
  if (!evaluation.requirements.find(r => r.key === "identity").met) {
    const gap = evaluation.requirements.find(r => r.key === "identity").missing;
    parts.push(`faltan ${gap} punto${gap === 1 ? "" : "s"} de identidad`);
  }
  if (!evaluation.flags.photo) parts.push("falta un documento con foto");
  if (!evaluation.flags.dob) parts.push("falta un documento con tu fecha de nacimiento");
  if (!evaluation.requirements.find(r => r.key === "residency").met) parts.push("falta prueba de residencia en NYC");
  return parts.join(", ") || "revisando tus documentos";
}

// ---------------------------------------------------------------------------
// NYC birth certificate goal
// ---------------------------------------------------------------------------

export const BIRTH_PROOF_TYPES = [
  { id: "utility", label: { en: "Utility bill", es: "Factura de servicios" } },
  { id: "telephone", label: { en: "Telephone bill", es: "Factura de teléfono" } },
  { id: "government", label: { en: "Letter from a government agency", es: "Carta de una agencia gubernamental" } },
  { id: "other", label: { en: "Other original bill or letter", es: "Otra factura o carta original" } },
];

export function evaluateBirthProofs(proofs, refDate, lang = "en") {
  const items = [];
  let count = 0;
  const seenKeys = new Set();
  const duplicateInstances = new Set();
  const reasons = [];

  for (const proof of proofs || []) {
    const reasonsFor = [];
    const date = proof.date || "";
    if (!proof.type) reasonsFor.push({ en: "Choose the proof type.", es: "Elige el tipo de comprobante." });
    if (!date || !isIsoDate(date)) {
      reasonsFor.push({ en: "Enter the date printed on the document.", es: "Escribe la fecha impresa en el documento." });
    } else if (refDate) {
      const age = daysBetween(date, refDate);
      if (age < 0) {
        reasonsFor.push({ en: "The document's date is after the visit date.", es: "La fecha del documento es posterior a la visita." });
      } else if (age > 60) {
        reasonsFor.push({ en: `Dated ${age} days before the visit. It must be within 60 days (${age - 60} day${age - 60 === 1 ? "" : "s"} too old).`, es: `Fechado ${age} días antes de la visita. Debe estar dentro de 60 días (${age - 60} día${age - 60 === 1 ? "" : "s"} de más).` });
      }
    }
    if (proof.original === false) reasonsFor.push({ en: "Must be the original, not a copy.", es: "Debe ser el original, no una copia." });
    if (proof.nameMatch === false) reasonsFor.push({ en: "Must show your name.", es: "Debe mostrar tu nombre." });
    if (proof.addressMatch === false) reasonsFor.push({ en: "Must show your current address.", es: "Debe mostrar tu dirección actual." });

    // Two entries with the same type and date are the same document twice.
    const key = `${proof.type || ""}::${date}`;
    let duplicate = false;
    if (proof.instance && duplicateInstances.has(proof.instance)) duplicate = true;
    if (!duplicate && proof.type && date && seenKeys.has(key)) duplicate = true;
    if (duplicate) {
      duplicate = true;
      reasonsFor.push({ en: "Duplicate of another proof: the same document does not count twice.", es: "Duplicado de otro comprobante: el mismo documento no cuenta dos veces." });
    }
    if (proof.instance) duplicateInstances.add(proof.instance);
    if (proof.type && date) seenKeys.add(key);

    const ok = reasonsFor.length === 0;
    if (ok) count += 1;
    items.push({ proof, ok, duplicate, reasons: reasonsFor });
    if (!ok && !duplicate) reasons.push(...reasonsFor);
  }

  return { count, items, reasons, duplicateCount: items.filter(i => i.duplicate).length };
}

export function evaluateBirth(session, lang, refDate) {
  const birth = session.birth;
  const proofs = evaluateBirthProofs(birth.proofs, refDate, lang);
  const eligibility = [];
  if (birth.bornInNyc !== true) eligibility.push({ key: "bornInNyc", text: { en: "You must have been born in New York City (the five boroughs).", es: "Debes haber nacido en la ciudad de Nueva York (los cinco condados)." } });
  if (birth.adult !== true) eligibility.push({ key: "adult", text: { en: "You must be 18 or older to order your own record.", es: "Debes tener 18 años o más para pedir tu propio registro." } });
  if (birth.onRecord !== true) eligibility.push({ key: "onRecord", text: { en: "Your name must appear on the record as the child or parent.", es: "Tu nombre debe aparecer en el registro como hijo o padre/madre." } });

  const proofsOk = proofs.count >= 2;
  const mailAccess = birth.mailAccess === true;
  const category1 = birth.category1 === true;
  const paymentOk = birth.paymentOk !== false;
  const paymentReason = { en: "No payment method for the fee: in person and online take card, check or money order; cash is not accepted.", es: "Sin forma de pagar la tarifa: en persona y en línea aceptan tarjeta, cheque o giro postal; no se acepta efectivo." };

  const category2Reasons = [];
  if (!paymentOk) category2Reasons.push(paymentReason);
  if (proofs.duplicateCount > 0) category2Reasons.push({ en: "A duplicate proof does not count twice. Add a distinct document.", es: "Un comprobante duplicado no cuenta dos veces. Agrega un documento distinto." });
  if (!proofsOk) category2Reasons.push({ en: `Needs two valid proofs of address. You have ${proofs.count} valid.`, es: `Necesitas dos comprobantes de dirección válidos. Tienes ${proofs.count} válido${proofs.count === 1 ? "" : "s"}.` });
  if (birth.mailAccess === false) category2Reasons.push({ en: "With Category 2 documents the certificate is mailed to the address on them. You said you cannot receive mail there.", es: "Con documentos de Categoría 2 el acta se envía por correo a la dirección de los documentos. Dijiste que no puedes recibir correo allí." });
  if (birth.mailAccess === null) category2Reasons.push({ en: "Answer whether you can receive mail at the address on these proofs.", es: "Responde si puedes recibir correo en la dirección de estos comprobantes." });
  const category2Ok = proofsOk && mailAccess && proofs.duplicateCount === 0 && paymentOk;

  const routeList = [
    {
      id: "in-person-category2",
      title: { en: "In person with two address proofs", es: "En persona con dos comprobantes de dirección" },
      feasible: eligibility.length === 0 && category2Ok,
      reasons: category2Reasons,
      visits: 1,
      fee: BIRTH_CERT.fees.inPerson.total,
      currency: "USD",
      outputs: { en: "The certificate is mailed to the address on your proofs.", es: "El acta se envía por correo a la dirección de tus comprobantes." },
      steps: [
        { en: "Book an appointment with NYC Health (separate from IDNYC).", es: "Reserva una cita con NYC Health (aparte de IDNYC)." },
        { en: "Bring both original proofs and the application; $17.75 by card, check or money order. No cash.", es: "Lleva los dos comprobantes originales y la solicitud; $17.75 con tarjeta, cheque o giro postal. Sin efectivo." },
        { en: "The certificate arrives by mail at the address on your proofs.", es: "El acta llega por correo a la dirección de tus comprobantes." },
      ],
      source: SOURCES.doh311,
      category: "category2",
    },
    {
      id: "in-person-category1",
      title: { en: "In person with a Category 1 photo ID", es: "En persona con identificación con foto de Categoría 1" },
      feasible: eligibility.length === 0 && category1 && paymentOk,
      reasons: [
        ...(category1 ? [] : [{ en: "Needs an unexpired photo ID with your signature (for example a driver license, IDNYC, passport, or student ID with a current transcript).", es: "Necesitas una identificación vigente con foto y firma (por ejemplo licencia, IDNYC, pasaporte o identificación estudiantil con expediente vigente)." }]),
        ...(paymentOk ? [] : [paymentReason]),
      ],
      visits: 1,
      fee: BIRTH_CERT.fees.inPerson.total,
      currency: "USD",
      outputs: { en: "Same-day pickup is possible at the office with a Category 1 document.", es: "Es posible recogerla el mismo día en la oficina con un documento de Categoría 1." },
      steps: [
        { en: "Book an appointment at the Office of Vital Records, 125 Worth Street (45 Lafayette Street entrance).", es: "Reserva una cita en Office of Vital Records, 125 Worth Street (entrada por 45 Lafayette Street)." },
        { en: "Bring the photo ID and the application; $17.75 by card, check or money order. No cash.", es: "Lleva la identificación con foto y la solicitud; $17.75 con tarjeta, cheque o giro postal. Sin efectivo." },
      ],
      source: SOURCES.doh311,
      category: "category1",
    },
    {
      id: "mail",
      title: { en: "By mail", es: "Por correo" },
      feasible: eligibility.length === 0 && (category1 || category2Ok) && mailAccess && paymentOk,
      reasons: [
        ...(category1 || category2Ok ? [] : [{ en: "Include a photocopy of a Category 1 ID or two original Category 2 proofs.", es: "Incluye una fotocopia de identificación de Categoría 1 o dos comprobantes originales de Categoría 2." }]),
        ...(mailAccess ? [] : [{ en: "You need an address where you can receive the certificate and the returned mail.", es: "Necesitas una dirección donde recibir el acta y el correo devuelto." }]),
        ...(paymentOk ? [] : [paymentReason]),
      ],
      visits: 0,
      fee: BIRTH_CERT.fees.mail.total,
      currency: "USD",
      outputs: { en: "The certificate is mailed after 6 to 8 weeks of processing, plus delivery.", es: "El acta se envía por correo tras 6 a 8 semanas de procesamiento, más la entrega." },
      steps: [
        { en: "Mail the notarized application, originals or photocopies, payment and a self-addressed stamped envelope.", es: "Envía la solicitud notariada, originales o fotocopias, el pago y un sobre con estampilla y tu dirección." },
      ],
      source: SOURCES.dohOrdering,
      category: "mail",
    },
    {
      id: "online",
      title: { en: "Online through VitalChek", es: "En línea por VitalChek" },
      feasible: eligibility.length === 0 && mailAccess && paymentOk && birth.onlinePossible !== false,
      reasons: [
        ...(mailAccess ? [] : [{ en: "The certificate is mailed, so you need access to mail.", es: "El acta se envía por correo, así que necesitas acceso al correo." }]),
        ...(paymentOk ? [] : [paymentReason]),
        ...(birth.onlinePossible === false ? [{ en: "Not available: this scenario assumes no online order.", es: "No disponible: este caso supone que no hay pedido en línea." }] : []),
      ],
      visits: 0,
      fee: BIRTH_CERT.fees.online.total,
      currency: "USD",
      outputs: { en: "Processing takes 2 to 3 weeks; regular mail delivery can add 2 weeks. Express delivery is extra.", es: "El procesamiento tarda 2 a 3 semanas; el correo regular puede sumar 2 semanas. El envío exprés cuesta aparte." },
      steps: [
        { en: "Order through VitalChek, the only authorized online vendor, and answer the identity questions.", es: "Pide por VitalChek, el único proveedor en línea autorizado, y responde las preguntas de identidad." },
      ],
      source: SOURCES.vitalchek,
      category: "online",
    },
  ];

  routeList.sort((a, b) => {
    if (a.feasible !== b.feasible) return a.feasible ? -1 : 1;
    if (a.visits !== b.visits) return a.visits - b.visits;
    return a.fee - b.fee;
  });

  const ready = eligibility.length === 0 && routeList.some(route => route.feasible);
  const lookupAvailable = eligibility.length === 0 || birth.bornInNyc === true;
  const lookup = {
    available: lookupAvailable,
    used: false,
    detail: BIRTH_CERT.lookup.detail,
    source: BIRTH_CERT.lookup.source,
    note: {
      en: "Available is not the same as awarded: the City decides. This guide never counts lookup points as success.",
      es: "Que esté disponible no significa que se otorgue: la Ciudad decide. Esta guía nunca cuenta los puntos de la consulta como un éxito.",
    },
  };

  let nextStep;
  if (session.certificate?.received) {
    nextStep = { en: "Certificate marked received. It now counts as a U.S. birth certificate (2 identity points, date of birth) for IDNYC.", es: "Acta marcada como recibida. Ahora cuenta como acta de nacimiento de EE. UU. (2 puntos de identidad, fecha de nacimiento) para IDNYC." };
  } else if (session.certificate?.requested) {
    nextStep = { en: "Certificate requested but not received yet. It earns no IDNYC points until you mark it received.", es: "Acta pedida pero aún no recibida. No da puntos de IDNYC hasta que la marques como recibida." };
  } else if (ready) {
    const best = routeList.find(route => route.feasible);
    nextStep = { en: `A reviewed route is ready: ${pick(lang, best.title)} (${best.fee === BIRTH_CERT.fees.inPerson.total ? "$17.75" : best.fee === BIRTH_CERT.fees.mail.total ? "$22.50" : "$24.30"}). Use the listed steps. No route guarantees approval.`, es: `Hay una ruta revisada lista: ${pick(lang, best.title)} (${best.fee === BIRTH_CERT.fees.inPerson.total ? "$17.75" : best.fee === BIRTH_CERT.fees.mail.total ? "$22.50" : "$24.30"}). Sigue los pasos indicados. Ninguna ruta garantiza la aprobación.` };
  } else if (eligibility.length) {
    nextStep = { en: `Check eligibility first: ${eligibility.map(item => pick(lang, item.text)).join(" ")}`, es: `Revisa primero la elegibilidad: ${eligibility.map(item => pick(lang, item.text)).join(" ")}` };
  } else if (proofs.duplicateCount > 0) {
    nextStep = { en: "Two of your proofs are the same document. Add a distinct proof dated within 60 days, or bring a Category 1 photo ID.", es: "Dos de tus comprobantes son el mismo documento. Agrega uno distinto fechado dentro de 60 días o lleva una identificación con foto de Categoría 1." };
  } else if (!proofsOk) {
    nextStep = {
      en: "You need two original proofs of current address, each showing your name and address and dated within 60 days. The certificate is mailed to the address on them, so you also need access to mail. Alternatively, bring an unexpired Category 1 photo ID for same-day pickup.",
      es: "Necesitas dos comprobantes originales de tu dirección actual, cada uno con tu nombre y dirección y fechados dentro de 60 días. El acta se envía a esa dirección, así que también necesitas acceso al correo. Otra opción: lleva una identificación vigente con foto de Categoría 1 para recogerla el mismo día.",
    };
  } else if (birth.mailAccess === false) {
    nextStep = {
      en: "With two Category 2 proofs, the certificate is mailed. No mail access blocks this route: bring a Category 1 photo ID instead or ask NYC Health staff about options.",
      es: "Con dos comprobantes de Categoría 2, el acta se envía por correo. Sin acceso al correo esta ruta queda bloqueada: lleva una identificación con foto de Categoría 1 o pregunta al personal de NYC Health.",
    };
  } else {
    nextStep = { en: "Answer the remaining questions to see which route is ready.", es: "Responde las preguntas restantes para ver qué ruta está lista." };
  }

  const question = {
    en: `Ask NYC Health staff (311 or nycdohvr@health.nyc.gov): “I was born in NYC and I am ordering my own birth certificate. I cannot provide a Category 1 ID or two Category 2 address proofs. What documents can I use?”`,
    es: `Pregunta al personal de NYC Health (311 o nycdohvr@health.nyc.gov): “Nací en NYC y pido mi propia acta de nacimiento. No puedo presentar una identificación de Categoría 1 ni dos comprobantes de dirección de Categoría 2. ¿Qué documentos puedo usar?”`,
  };

  return {
    eligibility, proofs, routes: routeList, ready, lookup, nextStep, question,
    category2Blocked: !category2Ok,
    reasons: { category2Reasons, proofs: proofs.reasons },
  };
}

// ---------------------------------------------------------------------------
// Previewed changes (task 04)
// ---------------------------------------------------------------------------

export const PREVIEWS = [
  {
    id: "failed-lookup",
    label: { en: "What if the IDNYC records lookup fails?", es: "¿Y si falla la consulta de registros de IDNYC?" },
    apply: session => {
      session.lookupFailed = true;
      session.lookupConsent = false;
    },
    describe: { en: "Consent-based lookup still available, but no points are awarded from it. The document route decides.", es: "La consulta con consentimiento sigue disponible, pero no otorga puntos. La ruta de documentos decide." },
  },
  {
    id: "lost-proof",
    label: { en: "What if a proof is lost?", es: "¿Y si se pierde un comprobante?" },
    apply: session => {
      for (const doc of DOCUMENTS) {
        if (doc.group === "residency" && session.docs[doc.id]?.held) {
          session.docs[doc.id].held = false;
          return doc.id;
        }
      }
      const first = DOCUMENTS.find(doc => doc.group === "identity" && session.docs[doc.id]?.held);
      if (first) session.docs[first.id].held = false;
      return null;
    },
    describe: { en: "One held document is removed. Only the steps that depend on it change.", es: "Se quita un documento en tu poder. Solo cambian los pasos que dependen de él." },
  },
  {
    id: "found-document",
    label: { en: "What if a document is found?", es: "¿Y si encuentras un documento?" },
    apply: session => {
      const candidate = DOCUMENTS.find(doc => doc.id === "us-diploma" && !session.docs[doc.id]?.held);
      if (candidate) {
        session.docs[candidate.id] = { held: true };
        return candidate.id;
      }
      const other = DOCUMENTS.find(doc => doc.group === "identity" && !session.docs[doc.id]?.held && doc.id !== "nys-dmv");
      if (other) {
        session.docs[other.id] = { held: true };
        return other.id;
      }
      return null;
    },
    describe: { en: "A found document is added. No personal details are needed.", es: "Se agrega un documento encontrado. No se necesitan datos personales." },
  },
];

export function previewChange(session, previewId, lang) {
  const preview = PREVIEWS.find(item => item.id === previewId);
  if (!preview) return null;
  const proposed = cloneSession(session);
  const changed = preview.apply(proposed);
  return {
    id: preview.id,
    label: preview.label,
    describe: preview.describe,
    changedId: changed,
    proposed,
  };
}

export function describePreviewDiff(before, after, lang, refDate = null) {
  const beforeId = before.goal === "birth-certificate" ? evaluateBirth(before, lang, refDate) : evaluateIdnyc(before, lang, refDate);
  const afterId = after.goal === "birth-certificate" ? evaluateBirth(after, lang, refDate) : evaluateIdnyc(after, lang, refDate);
  if (before.goal === "birth-certificate") {
    const changes = [];
    if (beforeId.ready !== afterId.ready) {
      changes.push({ text: { en: afterId.ready ? "A reviewed route becomes ready." : "No reviewed route would be ready.", es: afterId.ready ? "Una ruta revisada queda lista." : "Ninguna ruta revisada quedaría lista." } });
    }
    if (beforeId.proofs.count !== afterId.proofs.count) {
      changes.push({ text: { en: `Valid address proofs: ${beforeId.proofs.count} → ${afterId.proofs.count}`, es: `Comprobantes de dirección válidos: ${beforeId.proofs.count} → ${afterId.proofs.count}` } });
    }
    return changes;
  }
  return diffEvaluations(beforeId.evaluation, afterId.evaluation, lang);
}

// State transitions kept in one place so Discard can never leak.
export function applyPreview(state) {
  if (!state.preview) return;
  const proposed = state.preview.proposed;
  if (state.mode === "sample") state.sampleSession = proposed;
  else state.session = proposed;
  state.preview = null;
}

export function discardPreview(state) {
  state.preview = null;
}

export function markCertificate(session, status) {
  if (!session.certificate) session.certificate = { requested: false, received: false, method: null };
  if (status === "requested") {
    session.certificate.requested = true;
    session.certificate.received = false;
  } else if (status === "received") {
    session.certificate.requested = true;
    session.certificate.received = true;
    session.docs["us-birth-certificate"] = { held: true };
    if (session.certificate.method) {
      session.docs["us-birth-certificate"].sourceMethod = session.certificate.method;
    }
  } else {
    session.certificate = { requested: false, received: false, method: null };
    if (session.docs["us-birth-certificate"]?.sourceMethod) delete session.docs["us-birth-certificate"];
  }
}

export function updateDoc(session, docId, patch) {
  const current = session.docs[docId] || { held: false };
  session.docs[docId] = { ...current, ...patch };
  session.changed = true;
}

export function updateBirthProof(session, instance, patch) {
  const list = session.birth.proofs;
  const found = list.find(item => item.instance === instance);
  if (found) Object.assign(found, patch);
}

export function addBirthProof(session, type) {
  const instance = `p-${Math.random().toString(36).slice(2, 8)}`;
  session.birth.proofs.push({ instance, type, date: "", original: true, nameMatch: true, addressMatch: true });
  return instance;
}

export function removeBirthProof(session, instance) {
  session.birth.proofs = session.birth.proofs.filter(item => item.instance !== instance);
}

export function visitReference(session, fallbackToday) {
  if (session.visit && isIsoDate(session.visit.date)) return session.visit.date;
  return fallbackToday || SAMPLE_TODAY;
}

// ---------------------------------------------------------------------------
// Visit planning (task 11)
// ---------------------------------------------------------------------------

export function docWindow(doc, entry, visitDate) {
  const validity = doc.validity || { type: "current" };
  const date = entry.date || "";
  if (validity.type === "statement-days") {
    if (!isIsoDate(date)) {
      return { kind: "date", label: "statement", from: null, to: null, checked: false, note: { en: "Add the statement date to check it against your visit.", es: "Agrega la fecha de la factura para revisarla con tu visita." } };
    }
    const from = date;
    const to = addDays(date, validity.days);
    const age = visitDate ? daysBetween(date, visitDate) : null;
    const ok = visitDate ? age >= 0 && age <= validity.days : null;
    return { kind: "window", label: "statement", from, to, days: validity.days, age, ok };
  }
  if (validity.type === "expired-within-years") {
    if (!isIsoDate(date)) {
      return { kind: "expiry", label: "expiry", from: null, to: null, checked: false, note: { en: "Add the expiry date to check the 3-year limit.", es: "Agrega la fecha de vencimiento para revisar el límite de 3 años." } };
    }
    const to = addYears(date, validity.years);
    const age = visitDate ? daysBetween(date, visitDate) : null;
    const ok = visitDate ? age >= 0 && visitDate <= to : null;
    return { kind: "expiry", label: "expiry", from: date, to, years: validity.years, age, ok };
  }
  return { kind: "none", ok: true };
}
