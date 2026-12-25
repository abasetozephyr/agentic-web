// Pure rule solver, separate from the page. Given a reviewed rule pack and the
// documents a visitor holds, it evaluates requirements, explains the smallest
// missing proof, ranks supported alternatives and resolves dependency graphs
// with cycle detection. No DOM and no network here.

import { addYears, daysBetween, parseIso, pick } from "./i18n.js";

/**
 * Remove duplicate document entries. The same document, in the same variant,
 * never adds points twice.
 * @param entries Array of {id, variant?, date?}
 * @return Array of unique entries plus a count of dropped duplicates.
 */
export function uniqueHeld(entries) {
  const seen = new Set();
  const unique = [];
  let duplicates = 0;
  for (const entry of entries || []) {
    if (!entry || !entry.id) continue;
    const key = `${entry.id}::${entry.variant || ""}`;
    if (seen.has(key)) {
      duplicates += 1;
      continue;
    }
    seen.add(key);
    unique.push(entry);
  }
  return { unique, duplicates };
}

function variantOf(doc, entry) {
  if (!doc.variants || !doc.variants.length) return null;
  return doc.variants.find(v => v.id === (entry.variant || doc.variants[0].id)) || doc.variants[0];
}

function validityOf(doc, entry, refDate) {
  const validity = doc.validity || { type: "current" };
  const date = entry.date || null;
  if (!date || !refDate) {
    return { ok: true, date, unchecked: Boolean(date === null || !refDate), reason: null };
  }
  if (Number.isNaN(parseIso(date))) {
    return { ok: false, date, reason: { en: "The date entered is not a valid date.", es: "La fecha ingresada no es válida." } };
  }
  if (validity.type === "statement-days") {
    const age = daysBetween(date, refDate);
    if (age < 0) {
      return { ok: false, date, age, reason: { en: `The document's date is after the reference date (${age} days). Check the date.`, es: `La fecha del documento es posterior a la fecha de referencia (${age} días). Revisa la fecha.` } };
    }
    if (age > validity.days) {
      return { ok: false, date, age, reason: { en: `Dated ${age} days before your visit. It must be within ${validity.days} days, so it is ${age - validity.days} day${age - validity.days === 1 ? "" : "s"} too old for this visit.`, es: `Fechado ${age} días antes de tu visita. Debe estar dentro de ${validity.days} días, así que está ${age - validity.days} día${age - validity.days === 1 ? "" : "s"} de más para esta visita.` } };
    }
    return { ok: true, date, age, reason: null };
  }
  if (validity.type === "expired-within-years") {
    const expiredDays = daysBetween(date, refDate);
    if (expiredDays < 0) {
      return { ok: false, date, expiredDays, reason: { en: "The date is still in the future. This entry is for an expired document; use the current version while it is unexpired.", es: "La fecha aún está en el futuro. Esta opción es para un documento vencido; usa la versión vigente mientras no venza." } };
    }
    const limit = addYears(date, validity.years);
    const limitDays = daysBetween(date, limit);
    if (expiredDays > limitDays) {
      return { ok: false, date, expiredDays, limitDays, reason: { en: `Expired ${expiredDays} days ago. The limit is ${validity.years} years (${limitDays} days), so it is past the boundary.`, es: `Venció hace ${expiredDays} días. El límite es de ${validity.years} años (${limitDays} días), así que pasó el límite.` } };
    }
    return { ok: true, date, expiredDays, limit, reason: null };
  }
  return { ok: true, date, reason: null };
}

/**
 * Evaluate held documents against a reviewed pack.
 * @param pack The rule pack with required points and flags.
 * @param documents Array of document definitions.
 * @param entries The held entries.
 * @param options {refDate?: ISO date used for validity checks}
 * @return Evaluation with totals, requirements, per-document details and duplicates dropped.
 */
export function evaluate(pack, documents, entries, options = {}) {
  const byId = new Map(documents.map(doc => [doc.id, doc]));
  const refDate = options.refDate || null;
  const { unique, duplicates } = uniqueHeld(entries);
  const perDoc = [];
  const totals = { identity: 0, residency: 0 };
  const flags = { photo: false, dob: false };
  const skipped = [];

  for (const entry of unique) {
    const doc = byId.get(entry.id);
    if (!doc) {
      skipped.push(entry.id);
      continue;
    }
    const variant = variantOf(doc, entry);
    const validity = validityOf(doc, entry, refDate);
    const accepted = variant ? variant.accepted !== false : true;
    const base = {
      entry, doc, variant, validity, accepted,
      identity: variant ? (variant.identity ?? doc.identity) : doc.identity,
      residency: doc.residency || 0,
      photo: Boolean(doc.photo),
      dob: variant ? Boolean(variant.dob ?? doc.dob) : Boolean(doc.dob),
    };
    if (!accepted) {
      base.identity = 0;
      base.residency = 0;
      base.photo = Boolean(doc.photo);
      base.dob = Boolean(variant?.dob);
    }
    if (!validity.ok) {
      base.identity = 0;
      base.residency = 0;
      base.photo = false;
      base.dob = false;
    }
    perDoc.push(base);
    totals.identity += base.identity;
    totals.residency += base.residency;
    if (base.photo) flags.photo = true;
    if (base.dob) flags.dob = true;
  }

  const required = pack.required;
  const requirements = (pack.requirements || []).map(requirement => {
    const need = requirement.key === "photo" ? required.photo : requirement.key === "dob" ? required.dob : required[requirement.key];
    const have = requirement.key === "photo" ? flags.photo : requirement.key === "dob" ? flags.dob : totals[requirement.key];
    const met = requirement.key === "photo" || requirement.key === "dob" ? have === need : have >= need;
    return {
      ...requirement,
      have,
      need,
      met,
      missing: met ? 0 : Math.max(0, (typeof need === "number" ? need : 1) - have),
    };
  });

  const missingKeys = requirements.filter(r => !r.met).map(r => r.key);
  return {
    totals: { ...totals, total: totals.identity + totals.residency },
    flags,
    perDoc,
    requirements,
    missingKeys,
    met: missingKeys.length === 0,
    duplicates,
    skipped,
  };
}

/**
 * List every reason a held document does not count, in plain language.
 */
export function rejectedHeld(evaluation) {
  const out = [];
  for (const item of evaluation.perDoc) {
    if (!item.accepted && item.variant?.why) {
      out.push({ id: item.doc.id, reason: item.variant.why, source: item.doc.source });
    }
    if (!item.validity.ok && item.validity.reason) {
      out.push({ id: item.doc.id, reason: item.validity.reason, source: item.doc.source });
    }
  }
  return out;
}

/**
 * Compare two evaluations and describe what changed, document by document.
 */
export function diffEvaluations(before, after, lang = "en") {
  const changes = [];
  for (const key of ["identity", "residency"]) {
    if (before.totals[key] !== after.totals[key]) {
      changes.push({
        key,
        text: {
          en: `${key === "identity" ? "Identity" : "Residency"} points: ${before.totals[key]} → ${after.totals[key]}`,
          es: `${key === "identity" ? "Identidad" : "Residencia"}: ${before.totals[key]} → ${after.totals[key]} puntos`,
        },
      });
    }
  }
  for (const key of ["photo", "dob"]) {
    if (before.flags[key] !== after.flags[key]) {
      const label = key === "photo"
        ? { en: "Photo", es: "Foto" }
        : { en: "Date of birth", es: "Fecha de nacimiento" };
      changes.push({
        key,
        text: {
          en: `${pick(lang, label)}: ${before.flags[key] ? "included" : "missing"} → ${after.flags[key] ? "included" : "missing"}`,
          es: `${pick(lang, label)}: ${before.flags[key] ? "incluida" : "falta"} → ${after.flags[key] ? "incluida" : "falta"}`,
        },
      });
    }
  }
  const unmetBefore = before.missingKeys.join(",");
  const unmetAfter = after.missingKeys.join(",");
  if (unmetBefore !== unmetAfter) {
    changes.push({
      key: "route",
      text: {
        en: after.met ? "The route is complete with these documents." : `Still missing: ${after.missingKeys.join(", ")}.`,
        es: after.met ? "La ruta queda completa con estos documentos." : `Aún falta: ${after.missingKeys.join(", ")}.`,
      },
    });
  }
  return changes;
}

const FEE_UNKNOWN = null;

function compareAlternatives(a, b) {
  if (a.visits !== b.visits) return a.visits - b.visits;
  const aFee = a.fee || FEE_UNKNOWN;
  const bFee = b.fee || FEE_UNKNOWN;
  if (aFee && bFee && aFee.currency === bFee.currency) {
    return aFee.amount - bFee.amount;
  }
  if (aFee && !bFee) return -1;
  if (!aFee && bFee) return 1;
  return a.order - b.order;
}

/**
 * Rank supported alternatives that would close part of the gap. Paths are
 * ranked by missing proofs, visits, then known fees in the same currency.
 */
export function rankAlternatives(alternatives, pack, documents, entries, evaluation, options = {}) {
  const refDate = options.refDate || null;
  const ranked = [];
  alternatives.forEach((alternative, index) => {
    const nextEntries = entries.concat([{ id: alternative.adds.doc, variant: alternative.adds.variant }]);
    const next = evaluate(pack, documents, nextEntries, { refDate });
    const improves = next.missingKeys.length < evaluation.missingKeys.length
      || next.totals.identity > evaluation.totals.identity
      || next.totals.residency > evaluation.totals.residency
      || (next.flags.photo && !evaluation.flags.photo)
      || (next.flags.dob && !evaluation.flags.dob);
    if (!improves) return;
    const alreadyHeld = (entries || []).some(entry => entry.id === alternative.adds.doc);
    ranked.push({
      ...alternative,
      order: index,
      missingProofs: alreadyHeld ? 0 : 1,
      closes: evaluation.missingKeys.filter(key => !next.missingKeys.includes(key)),
      resulting: next,
    });
  });
  ranked.sort((a, b) => (a.missingProofs - b.missingProofs) || compareAlternatives(a, b));
  return ranked;
}

/**
 * Describe the smallest missing requirement in plain language, with its source
 * and a concrete question for staff if no reviewed route closes it.
 */
export function explainMissing(pack, evaluation, ranked, lang = "en") {
  if (evaluation.met) return null;
  const first = evaluation.requirements.find(r => !r.met);
  const suggestion = ranked.find(option => option.closes.includes(first.key)) || null;
  const missingText = first.key === "photo" || first.key === "dob"
    ? ""
    : `${first.missing} ${pick(lang, first.unit)}`;
  const question = {
    en: `Ask IDNYC staff or call 311: “My documents cover ${evaluation.totals.identity} of the 3 identity points and ${evaluation.totals.residency} of the 1 residency point${evaluation.flags.photo ? "" : ", with no photo document"}${evaluation.flags.dob ? "" : ", with no document showing my date of birth"}. Which combination can meet the remaining requirement${missingText ? ` (${missingText})` : ""}?”`,
    es: `Pregunta al personal de IDNYC o llama al 311: “Mis documentos cubren ${evaluation.totals.identity} de los 3 puntos de identidad y ${evaluation.totals.residency} del punto de residencia${evaluation.flags.photo ? "" : ", sin documento con foto"}${evaluation.flags.dob ? "" : ", sin documento con mi fecha de nacimiento"}. ¿Qué combinación puede cubrir lo que falta${missingText ? ` (${missingText})` : ""}?”`,
  };
  return {
    requirement: first,
    why: first.why,
    source: first.source,
    suggestion,
    question,
    text: suggestion
      ? { en: `Smallest missing proof: ${pick(lang, suggestion.title)}. ${pick(lang, suggestion.why)}`, es: `Prueba mínima que falta: ${pick(lang, suggestion.title)}. ${pick(lang, suggestion.why)}` }
      : { en: "No reviewed route in this guide closes the gap. This is not a decision on eligibility: ask staff.", es: "Ninguna ruta revisada de esta guía cierra la brecha. Esto no es una decisión de elegibilidad: pregunta al personal." },
  };
}

/**
 * Resolve a dependency graph starting from the given nodes. A cycle ends the
 * walk and is reported with the unresolved requirements, never a verdict.
 * @param nodes Map of id → {id, requires: string[]}
 * @param startIds Array of starting node ids.
 */
export function resolveGraph(nodes, startIds) {
  const state = new Map(); // id → "visiting" | "done"
  const order = [];
  const cycles = [];
  const unresolved = new Set();
  const visit = (id, trail) => {
    if (state.get(id) === "done") return true;
    if (state.get(id) === "visiting") {
      const start = trail.indexOf(id);
      const cycle = trail.slice(start).concat([id]);
      cycles.push(cycle);
      for (const item of cycle) unresolved.add(item);
      return false;
    }
    const node = nodes[id];
    if (!node) {
      unresolved.add(id);
      return false;
    }
    state.set(id, "visiting");
    let ok = true;
    for (const requirement of node.requires || []) {
      if (!visit(requirement, trail.concat([id]))) {
        ok = false;
      }
    }
    state.set(id, "done");
    if (ok) order.push(id);
    else unresolved.add(id);
    return ok;
  };
  for (const id of startIds) visit(id, []);
  return { ok: cycles.length === 0 && unresolved.size === 0, order, cycles, unresolved: [...unresolved] };
}

/**
 * Count how many of a list of entries are distinct valid proofs for a given
 * reference date. A duplicate entry is counted once.
 */
export function countDistinctProofs(entries, documents, refDate) {
  const byId = new Map(documents.map(doc => [doc.id, doc]));
  const seen = new Set();
  let count = 0;
  const items = [];
  for (const entry of entries || []) {
    const doc = byId.get(entry.id);
    if (!doc) continue;
    const key = entry.instance || entry.id;
    if (seen.has(key)) {
      items.push({ entry, doc, ok: false, duplicate: true });
      continue;
    }
    seen.add(key);
    const validity = validityOf(doc, entry, refDate);
    const ok = validity.ok && entry.original !== false && entry.nameMatch !== false && entry.addressMatch !== false;
    if (ok) count += 1;
    items.push({ entry, doc, ok, validity, duplicate: false });
  }
  return { count, items };
}
