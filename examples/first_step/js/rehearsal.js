// Text appointment rehearsal. A clearly labeled simulation that asks one
// question at a time from the same public rules, never asks for identifying
// details and never changes the real plan without confirmation.

import { pick } from "./i18n.js";

export const REHEARSALS = {
  idnyc: {
    id: "idnyc",
    label: { en: "IDNYC appointment", es: "Cita de IDNYC" },
    intro: {
      en: "Practice with a simulated IDNYC representative. This is not an IDNYC employee and nothing you type here is saved or sent. Do not type names, addresses or document numbers.",
      es: "Practica con un representante simulado de IDNYC. No es un empleado de IDNYC y nada de lo que escribas se guarda ni se envía. No escribas nombres, direcciones ni números de documentos.",
    },
    questions: [
      {
        id: "photo",
        question: { en: "Do you have a document that includes your photo?", es: "¿Tienes un documento que incluya tu foto?" },
        missing: {
          en: "Look for a photo document: a college photo ID (1 identity point plus photo), a current passport (3 identity points), or a NYS DMV ID with a current NYC address (4 points).",
          es: "Busca un documento con foto: una identificación universitaria con foto (1 punto de identidad más foto), un pasaporte vigente (3 puntos) o una licencia del DMV de NYS con dirección actual en NYC (4 puntos).",
        },
      },
      {
        id: "identity",
        question: { en: "Do your identity documents add up to at least 3 identity points?", es: "¿Tus documentos de identidad suman al menos 3 puntos de identidad?" },
        missing: {
          en: "Add identity points with the Plan tab's list. A U.S. diploma (high school, equivalency or college) counts 1 point, and a certified foreign birth certificate counts 1 point plus date of birth.",
          es: "Suma puntos de identidad con la lista de la pestaña Plan. Un diploma de EE. UU. (secundaria, equivalencia o universidad) vale 1 punto, y un acta de nacimiento extranjera certificada vale 1 punto más la fecha de nacimiento.",
        },
      },
      {
        id: "dob",
        question: { en: "Does at least one document show your date of birth?", es: "¿Al menos un documento muestra tu fecha de nacimiento?" },
        missing: {
          en: "A U.S. birth certificate or a certified foreign birth certificate shows your date of birth. An uncertified research copy does not.",
          es: "Un acta de nacimiento de EE. UU. o un acta extranjera certificada muestra tu fecha de nacimiento. Una copia de investigación sin certificar no.",
        },
      },
      {
        id: "residency",
        question: { en: "Do you have at least 1 residency point — for example a bill dated within 60 days showing your name and NYC address?", es: "¿Tienes al menos 1 punto de residencia, por ejemplo una factura fechada dentro de 60 días con tu nombre y dirección en NYC?" },
        missing: {
          en: "Find a utility, phone or cable bill dated within 60 days with your name and NYC address, or ask the desk about the IDNYC-8 or IDNYC-9 letters if you lack a fixed address.",
          es: "Busca una factura de servicios, teléfono o cable fechada dentro de 60 días con tu nombre y dirección en NYC, o pregunta en la ventanilla por las cartas IDNYC-8 o IDNYC-9 si no tienes dirección fija.",
        },
      },
      {
        id: "originals",
        question: { en: "Can you bring originals or copies certified by the issuing agency?", es: "¿Puedes llevar originales o copias certificadas por la agencia emisora?" },
        missing: {
          en: "Only originals or copies certified by the issuing agency are accepted. Ask the issuing office for a certified copy before your visit.",
          es: "Solo se aceptan originales o copias certificadas por la agencia emisora. Pide una copia certificada a la oficina emisora antes de tu visita.",
        },
      },
    ],
    applyFields: {},
  },
  birth: {
    id: "birth",
    label: { en: "NYC birth records appointment", es: "Cita de registros de nacimiento de NYC" },
    intro: {
      en: "Practice with a simulated NYC Health records clerk. This is not an official employee and nothing you type is saved. No names, addresses or record numbers please.",
      es: "Practica con un empleado simulado de registros de NYC Health. No es un empleado oficial y nada de lo que escribas se guarda. Sin nombres, direcciones ni números de registro.",
    },
    questions: [
      {
        id: "bornInNyc",
        question: { en: "Were you born in New York City (the five boroughs)?", es: "¿Naciste en la ciudad de Nueva York (los cinco condados)?" },
        missing: {
          en: "NYC Health issues certificates only for births in the five boroughs. For Nassau, Suffolk or other New York counties, contact the New York State Health Department.",
          es: "NYC Health emite actas solo para nacimientos en los cinco condados. Para Nassau, Suffolk u otros condados de Nueva York, contacta al Departamento de Salud del Estado de Nueva York.",
        },
      },
      {
        id: "adult",
        question: { en: "Are you 18 or older, ordering your own record?", es: "¿Tienes 18 años o más y pides tu propio registro?" },
        missing: {
          en: "An adult (18 or older) listed on the record orders for themselves.",
          es: "Un adulto (18 años o más) que aparece en el registro pide para sí mismo.",
        },
      },
      {
        id: "onRecord",
        question: { en: "Does your name appear on the record as the child or parent?", es: "¿Tu nombre aparece en el registro como hijo o padre/madre?" },
        missing: {
          en: "Only people listed on the record can order. Ask NYC Health at nycdohvr@health.nyc.gov if your name is not listed.",
          es: "Solo quienes aparecen en el registro pueden pedir. Pregunta a NYC Health en nycdohvr@health.nyc.gov si tu nombre no aparece.",
        },
      },
      {
        id: "proofs",
        question: { en: "Can you bring two original proofs of address dated within 60 days, or an unexpired Category 1 photo ID?", es: "¿Puedes llevar dos comprobantes originales de dirección fechados dentro de 60 días, o una identificación vigente con foto de Categoría 1?" },
        missing: {
          en: "Gather two original proofs of current address (each showing your name and address, dated within 60 days and of a different type), or bring an unexpired photo ID with your signature.",
          es: "Reúne dos comprobantes originales de tu dirección actual (cada uno con tu nombre y dirección, fechados dentro de 60 días y de tipo diferente), o lleva una identificación vigente con foto y firma.",
        },
      },
      {
        id: "mailAccess",
        question: { en: "If you use two address proofs, can you receive mail at that address?", es: "Si usas dos comprobantes de dirección, ¿puedes recibir correo en esa dirección?" },
        missing: {
          en: "With Category 2 proofs the certificate is mailed to that address. Without mail access, bring a Category 1 photo ID for same-day pickup.",
          es: "Con comprobantes de Categoría 2 el acta se envía a esa dirección. Sin acceso al correo, lleva una identificación con foto de Categoría 1 para recogerla el mismo día.",
        },
      },
      {
        id: "paymentOk",
        question: { en: "Can you pay $17.75 in person by card, check or money order? Cash is not accepted.", es: "¿Puedes pagar $17.75 en persona con tarjeta, cheque o giro postal? No se acepta efectivo." },
        missing: {
          en: "Cash is not accepted. Bring a credit or debit card, or a check or money order for the exact amount.",
          es: "No se acepta efectivo. Lleva tarjeta de crédito o débito, o un cheque o giro postal por el monto exacto.",
        },
      },
    ],
    applyFields: { bornInNyc: "bornInNyc", adult: "adult", onRecord: "onRecord", mailAccess: "mailAccess", paymentOk: "paymentOk" },
  },
};

export function createRehearsal(scriptId = "idnyc") {
  return { scriptId, index: 0, answers: {}, done: false, log: [] };
}

export function currentQuestion(rehearsal) {
  const script = REHEARSALS[rehearsal.scriptId];
  return script.questions[rehearsal.index] || null;
}

export function answerQuestion(rehearsal, value) {
  const question = currentQuestion(rehearsal);
  if (!question) return rehearsal;
  if (value !== "skip") {
    rehearsal.answers[question.id] = value;
  } else {
    rehearsal.answers[question.id] = "skipped";
  }
  rehearsal.log.push({ question: question.id, answer: value });
  rehearsal.index += 1;
  if (rehearsal.index >= REHEARSALS[rehearsal.scriptId].questions.length) {
    rehearsal.done = true;
  }
  return rehearsal;
}

export function skipQuestion(rehearsal) {
  return answerQuestion(rehearsal, "skip");
}

export function stopRehearsal(rehearsal) {
  rehearsal.done = true;
  return rehearsal;
}

/**
 * Turn the rehearsal answers into a readiness checklist. A missed proof always
 * becomes an actionable next step.
 */
export function readiness(rehearsal, lang) {
  const script = REHEARSALS[rehearsal.scriptId];
  const checklist = script.questions.map(question => {
    const value = rehearsal.answers[question.id];
    let status;
    if (value === "yes") status = "ok";
    else if (value === "no") status = "missing";
    else if (value === "unsure") status = "unsure";
    else status = "not-asked";
    let next = "";
    if (status === "missing" || status === "unsure") {
      next = pick(lang, question.missing);
    }
    return { id: question.id, question: pick(lang, question.question), status, next };
  });
  const allGood = checklist.every(item => item.status === "ok");
  const missed = checklist.filter(item => item.status === "missing" || item.status === "unsure");
  const nextUnanswered = missed[0];
  return {
    checklist,
    allGood,
    missed,
    nextStep: allGood
      ? { en: "You answered yes to every question. Still bring originals and remember the agency decides.", es: "Respondiste sí a todas las preguntas. Lleva los originales y recuerda que la agencia decide." }
      : (nextUnanswered
        ? nextUnanswered.next
        : { en: "Some questions were not answered. Restart the practice or check the Plan tab.", es: "Algunas preguntas quedaron sin responder. Reinicia la práctica o revisa la pestaña Plan." }),
  };
}

/**
 * Answers that can be applied to the real plan after an explicit confirmation.
 */
export function applicableChanges(rehearsal) {
  const script = REHEARSALS[rehearsal.scriptId];
  const fields = script.applyFields || {};
  const changes = {};
  for (const [questionId, field] of Object.entries(fields)) {
    const value = rehearsal.answers[questionId];
    if (value === "yes") changes[field] = true;
    else if (value === "no") changes[field] = false;
  }
  return changes;
}
