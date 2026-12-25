// Visit planning: backward from a proposed IDNYC visit date, using the
// reviewed hours, walk-in days and closures. A proposed date is never a booking.

import {
  ALL_CENTER_CLOSURES, BIRTH_CERT, BOROUGHS, ENROLLMENT_CENTERS, SOURCES, VISIT_FACTS,
} from "./rules.js";
import {
  addDays, daysBetween, formatDate, formatMoney, isIsoDate, pick, weekday, languageInfo,
} from "./i18n.js";
import { docWindow, evaluateAddressRoute, heldEntries, visitReference } from "./plan.js";
import { DOC_BY_ID } from "./rules.js";

const DAY_NAMES = {
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  es: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"],
};

export function dayName(lang, iso) {
  const day = weekday(iso);
  if (day === null) return "";
  if (lang !== "en" && lang !== "es") {
    try {
      const ms = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
      return new Intl.DateTimeFormat(languageInfo(lang).locale, { weekday: "long", timeZone: "UTC" }).format(new Date(ms));
    } catch {
      return "";
    }
  }
  return DAY_NAMES[lang === "es" ? "es" : "en"][day];
}

export function closureFor(center, date) {
  const all = ALL_CENTER_CLOSURES.find(item => item.date === date);
  if (all) return { scope: "all", label: all.label };
  if (center && center.closures.includes(date)) {
    return { scope: "center", label: { en: "Published center closure", es: "Cierre publicado del centro" } };
  }
  return null;
}

export function isOpenDay(center, date) {
  const day = weekday(date);
  if (day === null || day === 0 || day === 6) return false;
  return !closureFor(center, date);
}

export function walkInOpen(center, date) {
  return isOpenDay(center, date) && center.walkIn === weekday(date);
}

export function centersForBorough(borough) {
  if (!borough) return ENROLLMENT_CENTERS;
  return ENROLLMENT_CENTERS.filter(center => center.borough === borough);
}

/**
 * Find the next supported visit date after a proposed one: inside the borough
 * (when chosen), open on that weekday, avoiding published closures. If a
 * walk-in is required, only days with a published walk-in count.
 */
export function nextSupportedDate(borough, fromDate, needWalkIn = false, limit = 21) {
  const centers = centersForBorough(borough);
  for (let offset = 1; offset <= limit; offset += 1) {
    const date = addDays(fromDate, offset);
    const open = centers.filter(center => (needWalkIn ? walkInOpen(center, date) : isOpenDay(center, date)));
    if (open.length) {
      return { date, centers: open };
    }
  }
  return null;
}

/**
 * Describe what a proposed date means at the centers: open/closed, walk-in
 * availability and appointment status. Never labels a date as booked.
 */
export function proposedDateInfo(session, lang) {
  const date = session.visit.date;
  const borough = session.visit.borough;
  if (!isIsoDate(date)) return null;
  const centers = centersForBorough(borough);
  const open = [];
  const closed = [];
  for (const center of centers) {
    const closure = closureFor(center, date);
    if (closure || !isOpenDay(center, date)) {
      closed.push({ center, closure, weekend: weekday(date) === 0 || weekday(date) === 6 });
    } else {
      open.push({ center, walkIn: walkInOpen(center, date) });
    }
  }
  const walkInCenters = open.filter(item => item.walkIn).map(item => item.center);
  const next = nextSupportedDate(borough, date, false);
  const nextWalkIn = nextSupportedDate(borough, date, true);
  return {
    date, borough, open, closed, walkInCenters, next, nextWalkIn,
    day: dayName(lang, date),
    isClosedAll: open.length === 0,
  };
}

/**
 * Build the backward plan for the IDNYC goal against a proposed visit date.
 */
export function visitPlan(session, lang, refDate) {
  const visitDate = session.visit.date;
  const windows = [];
  const entries = heldEntries(session);
  for (const entry of entries) {
    const doc = DOC_BY_ID[entry.id];
    if (!doc) continue;
    const window = docWindow(doc, entry, visitDate);
    if (window.kind === "none") continue;
    windows.push({ doc, entry, window });
  }

  // The chosen address letter's signing window, when one is chosen.
  const address = evaluateAddressRoute(session, visitDate || refDate, lang);
  if (address.chosen && address.route) {
    const signed = address.route.signedField === "signed"
      ? (session.addressRoute === "idnyc8" ? session.address8.signed : session.address9.signed)
      : "";
    const window = {
      kind: "window",
      label: "signed",
      from: signed || null,
      to: signed ? addDays(signed, address.route.windowDays) : null,
      days: address.route.windowDays,
      ok: signed ? (!visitDate || daysBetween(signed, visitDate) <= address.route.windowDays) : null,
    };
    windows.push({
      doc: { id: `${session.addressRoute}-letter`, name: address.route.title, validity: { type: "signed-days" } },
      entry: { date: signed },
      window,
      letter: address.route,
    });
  }

  const stale = [];
  const fragile = [];
  for (const item of windows) {
    const { window, doc } = item;
    if (!window.to || !visitDate) continue;
    const left = daysBetween(visitDate, window.to);
    if (window.ok === false || left < 0) {
      stale.push(item);
    } else if (left <= 7) {
      fragile.push({ ...item, daysLeft: left });
    }
  }

  const suggestions = [];
  for (const item of stale) {
    if (item.window.kind === "window" && item.window.label === "statement") {
      const earliest = addDays(visitDate, -60);
      suggestions.push({
        text: {
          en: `Get a newer ${pick(lang, item.doc.name).toLowerCase()} dated on or after ${formatDate(lang, earliest)} for the visit on ${formatDate(lang, visitDate)}.`,
          es: `Consigue una ${pick(lang, item.doc.name).toLowerCase()} más reciente, fechada el ${formatDate(lang, earliest)} o después, para la visita del ${formatDate(lang, visitDate)}.`,
        },
        source: item.doc.source,
      });
    } else if (item.window.kind === "expiry") {
      suggestions.push({
        text: {
          en: `The ${pick(lang, item.doc.name).toLowerCase()} is past the 3-year expiry limit at this visit. Use the current passport rule or another identity document.`,
          es: `El ${pick(lang, item.doc.name).toLowerCase()} supera el límite de 3 años vencido en esta visita. Usa la regla del pasaporte vigente u otro documento de identidad.`,
        },
        source: item.doc.source,
      });
    } else if (item.letter) {
      suggestions.push({
        text: {
          en: `The ${pick(lang, item.letter.title)} must be signed within ${item.letter.windowDays} days before submission. A new signing session is needed.`,
          es: `La ${pick(lang, item.letter.title)} debe firmarse dentro de ${item.letter.windowDays} días antes de presentarla. Hace falta una nueva sesión de firma.`,
        },
        source: item.letter.source,
      });
    }
  }

  return {
    windows, stale, fragile, suggestions,
    dateInfo: proposedDateInfo(session, lang),
    boroughs: BOROUGHS,
    centers: centersForBorough(session.visit.borough),
    facts: VISIT_FACTS,
    birthVisit: {
      note: VISIT_FACTS.nycHealthNote,
      fee: BIRTH_CERT.fees.inPerson,
      appointment: SOURCES.dohAppointment,
    },
    sources: { locations: SOURCES.locations, appointment: SOURCES.appointment, dohAppointment: SOURCES.dohAppointment },
  };
}

export function describeWindow(lang, window) {
  if (!window || window.kind === "none") return "";
  if (window.kind === "expiry") {
    if (!window.to) return pick(lang, window.note || { en: "Add the expiry date.", es: "Agrega la fecha de vencimiento." });
    return {
      en: `Unexpired as expired ID until ${formatDate(lang, window.to)} (3 years after expiry).`,
      es: `Vale como documento vencido hasta ${formatDate(lang, window.to)} (3 años tras el vencimiento).`,
    };
  }
  if (!window.to) return pick(lang, window.note || { en: "Add the date to check it.", es: "Agrega la fecha para revisarla." });
  return {
    en: `Valid for a visit from ${formatDate(lang, window.from)} through ${formatDate(lang, window.to)} (${window.days} days).`,
    es: `Válido para una visita del ${formatDate(lang, window.from)} al ${formatDate(lang, window.to)} (${window.days} días).`,
  };
}
