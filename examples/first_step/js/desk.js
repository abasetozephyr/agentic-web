// Fictional Community Desk schedule and the Planner's side of its consent-gated
// read and confirmation window. All sample schedules are fictional and live only
// in memory. No applicant data crosses the boundary.

import { daysBetween, isIsoDate, parseIso, pick } from "./i18n.js";

export const DESK_BASELINE = {
  fictional: true,
  version: 1,
  reviewed: "2026-12-24",
  name: { en: "Sample Community Desk", es: "Mesa Comunitaria de ejemplo" },
  note: {
    en: "Fictional sample. This desk, its rooms and its signing sessions do not exist. Dates are for the demo only.",
    es: "Muestra ficticia. Esta mesa, sus salas y sus sesiones de firma no existen. Las fechas son solo para la demostración.",
  },
  services: ["idnyc8", "idnyc9"],
  sessions: [
    { id: "sess-2026-12-24", date: "2026-12-24", start: "10:00", end: "12:00", room: { en: "Room A", es: "Sala A" }, services: ["idnyc8", "idnyc9"], slots: 6 },
    { id: "sess-2027-01-08", date: "2027-01-08", start: "10:00", end: "12:00", room: { en: "Room A", es: "Sala A" }, services: ["idnyc8", "idnyc9"], slots: 5 },
    { id: "sess-2027-02-09", date: "2027-02-09", start: "14:00", end: "16:00", room: { en: "Room A", es: "Sala A" }, services: ["idnyc8", "idnyc9"], slots: 8 },
  ],
};

export const DEMO_CHANGE = {
  type: "first_step.change_request/v1",
  changeId: "add-2027-01-19",
  expectedVersion: 1,
  change: {
    kind: "add-session",
    session: {
      id: "sess-2027-01-19",
      date: "2027-01-19",
      start: "10:00",
      end: "12:00",
      room: { en: "Room B", es: "Sala B" },
      services: ["idnyc8", "idnyc9"],
      slots: 4,
    },
  },
};

export const SAMPLE_VISIT_DATE = "2027-01-26";

export function cloneSchedule(schedule) {
  return JSON.parse(JSON.stringify(schedule));
}

/**
 * Apply a fixed schedule change request to a schedule. A stale expectedVersion
 * is rejected without changing anything.
 */
export function applyScheduleChange(schedule, request) {
  if (!request || request.type !== "first_step.change_request/v1") {
    return { ok: false, reason: "bad-request" };
  }
  if (request.expectedVersion !== schedule.version) {
    return { ok: false, reason: "stale", currentVersion: schedule.version, expectedVersion: request.expectedVersion };
  }
  const change = request.change || {};
  if (change.kind !== "add-session" || !change.session || !isIsoDate(change.session.date)) {
    return { ok: false, reason: "bad-change" };
  }
  if (schedule.sessions.some(item => item.id === change.session.id || item.date === change.session.date)) {
    return { ok: false, reason: "already-exists" };
  }
  const next = cloneSchedule(schedule);
  next.version = schedule.version + 1;
  next.sessions.push(JSON.parse(JSON.stringify(change.session)));
  next.sessions.sort((a, b) => parseIso(a.date) - parseIso(b.date));
  next.changedBy = request.changeId;
  return { ok: true, schedule: next };
}

export function sessionsFor(schedule, letter, beforeDate) {
  return (schedule.sessions || [])
    .filter(session => (!letter || session.services.includes(letter)))
    .filter(session => !beforeDate || session.date <= beforeDate)
    .sort((a, b) => parseIso(a.date) - parseIso(b.date));
}

export function pickSession(schedule, letter, beforeDate, policy) {
  const list = sessionsFor(schedule, letter, beforeDate);
  if (!list.length) return null;
  return policy === "earliest" ? list[0] : list[list.length - 1];
}

/**
 * Describe each signing session against a proposed visit date and letter window.
 */
export function sessionUsability(schedule, letter, visitDate, windowDays, lang) {
  const sessions = sessionsFor(schedule, letter, visitDate);
  return sessions.map(session => {
    const daysBefore = daysBetween(session.date, visitDate);
    return {
      session,
      daysBefore,
      usable: daysBefore >= 0 && daysBefore <= windowDays,
      tooOld: daysBefore > windowDays,
    };
  }).concat((schedule.sessions || [])
    .filter(session => session.services.includes(letter) && visitDate && session.date > visitDate)
    .map(session => ({ session, daysBefore: daysBetween(session.date, visitDate), usable: false, after: true })));
}

export function validateDeskPublic(data) {
  if (!data || typeof data !== "object") return false;
  if (!Array.isArray(data.sessions) || !Array.isArray(data.services)) return false;
  if (typeof data.version !== "number" || !isIsoDate(data.reviewed)) return false;
  return data.sessions.every(session => session && typeof session.id === "string" && isIsoDate(session.date) && Array.isArray(session.services));
}

/**
 * Fetch the desk's public fictional schedule. Call only after the visitor agrees
 * on the consent card.
 */
export async function fetchDeskPublic(deskBase) {
  const url = new URL("desk-public.json", deskBase).href;
  const response = await fetch(url, { cache: "no-store", credentials: "omit", mode: "cors" });
  if (!response.ok) throw new Error(`Desk answered ${response.status}`);
  const data = await response.json();
  if (!validateDeskPublic(data)) throw new Error("Desk schedule had an unexpected shape");
  return { data, source: url };
}

/**
 * Open the Community Desk's own confirmation window (an iframe on the desk's
 * origin). Only the fixed request is sent; the result returns to this page.
 * Resolves to {ok, schedule?, reason?} or {cancelled: true}.
 */
export function openDeskChangeWindow({ deskBase, request, lang, mount, onDone }) {
  const url = new URL("confirm-change.html", deskBase).href;
  const deskOrigin = new URL(deskBase).origin;
  const frame = document.createElement("iframe");
  frame.className = "desk-frame";
  frame.title = pick(lang, { en: "Community Desk confirmation", es: "Confirmación de la Mesa Comunitaria" });
  frame.src = url;

  const close = () => {
    window.removeEventListener("message", onMessage);
    frame.remove();
    overlay.remove();
    if (document.activeElement && overlay.contains(document.activeElement)) return;
  };

  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  const box = document.createElement("div");
  box.className = "modal-box";
  const bar = document.createElement("div");
  bar.className = "modal-bar";
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.textContent = pick(lang, { en: "Close", es: "Cerrar" });
  closeBtn.addEventListener("click", () => {
    close();
    onDone({ cancelled: true });
  });
  bar.append(closeBtn);
  box.append(bar, frame);
  overlay.append(box);
  mount.append(overlay);
  closeBtn.focus();

  function onMessage(event) {
    if (event.origin !== deskOrigin && event.origin !== window.location.origin) return;
    const data = event.data || {};
    if (data.type === "first_step.desk_ready/v1") {
      frame.contentWindow.postMessage({ type: "first_step.change_request/v1", request }, deskOrigin);
      return;
    }
    if (data.type === "first_step.change_result/v1") {
      close();
      onDone(data.result);
    }
  }
  window.addEventListener("message", onMessage);
}
