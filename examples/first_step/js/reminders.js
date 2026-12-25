// Expiry reminders: build a small .ics calendar file in the browser for dated
// proofs and signed letters. The file contains no document names and no
// personal details — only generic titles, dates and the official review date.
// Nothing is uploaded and no notification is scheduled by this site.

import { addDays, formatDate, isIsoDate, pick } from "./i18n.js";

function icsDate(iso) {
  return iso.replace(/-/g, "");
}

function icsEvent({ uid, title, date, description }) {
  return [
    "BEGIN:VEVENT",
    `UID:${uid}@first-step-global.example`,
    `DTSTAMP:${icsDate(date)}T090000Z`,
    `DTSTART;VALUE=DATE:${icsDate(date)}`,
    `DTEND;VALUE=DATE:${icsDate(addDays(date, 1))}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:${description}`,
    "END:VEVENT",
  ];
}

/**
 * Build reminder events for dated documents and address-letter windows.
 * @param entries Array of { id, date } for held dated documents
 * @param letters Array of { id, signed, windowDays, title } for chosen letters
 * @param lang Current language
 * @param visitDate Optional proposed visit date (a proposal, never a booking)
 */
export function buildReminderEvents({ entries = [], letters = [], lang = "en", visitDate = "", reviewed = "" }) {
  const events = [];
  const generic = lang === "es" ? "Revisar documento antes de la visita" : "Check document before the visit";
  const genericLetter = lang === "es" ? "Presentar carta antes de que venza" : "Submit letter before its window ends";
  const note = lang === "es"
    ? "Recordatorio creado por First Step Global (guía no oficial). No incluye nombres de documentos."
    : "Reminder created by First Step Global (unofficial guide). It contains no document names.";

  entries.forEach((entry, index) => {
    if (!entry || !isIsoDate(entry.date)) return;
    // Reminder a week before the 60-day window closes, and a final one the day
    // it closes.
    const windowEnd = addDays(entry.date, 60);
    const early = addDays(windowEnd, -7);
    if (isIsoDate(early) && (!visitDate || !isIsoDate(visitDate) || early <= visitDate)) {
      events.push(icsEvent({
        uid: `doc-early-${index}-${entry.date}`,
        title: generic,
        date: early,
        description: note,
      }));
    }
    if (!visitDate || !isIsoDate(visitDate) || windowEnd <= visitDate) {
      events.push(icsEvent({
        uid: `doc-final-${index}-${entry.date}`,
        title: generic,
        date: windowEnd,
        description: note,
      }));
    }
  });

  letters.forEach((letter, index) => {
    if (!letter || !isIsoDate(letter.signed)) return;
    const limit = addDays(letter.signed, letter.windowDays || 14);
    const early = addDays(limit, -3);
    if (isIsoDate(early) && (!visitDate || !isIsoDate(visitDate) || early <= visitDate)) {
      events.push(icsEvent({
        uid: `letter-early-${index}-${letter.signed}`,
        title: genericLetter,
        date: early,
        description: note,
      }));
    }
    if (!visitDate || !isIsoDate(visitDate) || limit <= visitDate) {
      events.push(icsEvent({
        uid: `letter-final-${index}-${letter.signed}`,
        title: genericLetter,
        date: limit,
        description: note,
      }));
    }
  });

  return events;
}

/**
 * Build the full .ics text. Returns null when there is nothing to remind.
 */
export function buildIcs(options) {
  const events = buildReminderEvents(options);
  if (!events.length) return null;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//First Step Global//Expiry Reminders//EN",
    "CALSCALE:GREGORIAN",
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");
}

/**
 * Summarize what the file will contain, in the current language.
 */
export function describeReminders({ entries = [], letters = [] }, lang) {
  const count = entries.filter(entry => isIsoDate(entry.date)).length
    + letters.filter(letter => isIsoDate(letter.signed)).length;
  if (!count) {
    return { empty: true, text: lang === "es" ? "Aún no hay recordatorios." : "No reminders yet." };
  }
  return {
    empty: false,
    text: lang === "es"
      ? `${count} recordatorio${count === 1 ? "" : "s"} genérico${count === 1 ? "" : "s"} de fecha.`
      : `${count} generic date reminder${count === 1 ? "" : "s"}.`,
  };
}

/**
 * Trigger a browser download of the .ics file. Uses an object URL created in
 * this tab; nothing is stored by the site itself.
 */
export function downloadIcs(icsText, lang = "en") {
  if (!icsText) return false;
  const blob = new Blob([icsText], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "first-step-reminders.ics";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}
