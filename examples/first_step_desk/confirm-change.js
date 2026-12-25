// The Community Desk's own confirmation window. The Planner can only ask; this
// window shows the prior and proposed fictional schedules, the expected version
// and Cancel, and returns a new schedule only to the open Planner session.

import { DEMO_CHANGE, DESK_BASELINE, applyScheduleChange, cloneSchedule } from "./desk-data.js";

const $ = id => document.getElementById(id);
let request = null;
let language = "en";
let current = cloneSchedule(DESK_BASELINE);

const TEXT = {
  en: {
    heading: "Community Desk: confirm a fictional schedule change",
    originNote: "This window belongs to the Community Desk sample. Only the Planner can open it, and it sends only this fixed schedule request. No applicant data is shown or returned.",
    current: "Current schedule",
    proposed: "Proposed schedule",
    none: "No sessions",
    expected: "Expected version",
    change: "Change",
    confirm: "Confirm schedule change",
    cancel: "Cancel, keep current schedule",
    wait: "Waiting for the Planner's fixed request…",
    confirmed: "Confirmed. The revised schedule was returned to the Planner session only (version {version}). Nothing is persisted.",
    cancelled: "Cancelled. The current schedule is unchanged and the Planner keeps the blocked path.",
    stale: "Stale edit: the request expected version {expected}, but the current schedule is version {current}. Nothing changed.",
    bad: "This request could not be applied.",
  },
  es: {
    heading: "Mesa Comunitaria: confirmar un cambio ficticio de horario",
    originNote: "Esta ventana pertenece a la muestra de la Mesa Comunitaria. Solo el Planificador puede abrirla y envía solo esta solicitud fija de horario. No se muestra ni se devuelve ningún dato de solicitantes.",
    current: "Horario actual",
    proposed: "Horario propuesto",
    none: "Sin sesiones",
    expected: "Versión esperada",
    change: "Cambio",
    confirm: "Confirmar cambio de horario",
    cancel: "Cancelar, mantener el horario actual",
    wait: "Esperando la solicitud fija del Planificador…",
    confirmed: "Confirmado. El horario revisado se devolvió solo a la sesión del Planificador (versión {version}). Nada se guarda.",
    cancelled: "Cancelado. El horario actual no cambia y el Planificador mantiene la ruta bloqueada.",
    stale: "Edición obsoleta: la solicitud esperaba la versión {expected}, pero el horario actual es la versión {current}. Nada cambió.",
    bad: "No se pudo aplicar esta solicitud.",
  },
};
const t = key => TEXT[language][key] ?? TEXT.en[key] ?? key;

function renderList(target, sessions, extra) {
  const list = $(target);
  list.replaceChildren();
  const all = sessions.slice();
  if (extra) all.push(extra);
  if (!all.length) {
    const li = document.createElement("li");
    li.textContent = t("none");
    list.append(li);
    return;
  }
  all.sort((a, b) => a.date.localeCompare(b.date));
  for (const session of all) {
    const li = document.createElement("li");
    li.textContent = `${session.date} · ${session.start}–${session.end} · ${session.room} · ${session.services.map(s => s.toUpperCase()).join(", ")}`;
    list.append(li);
  }
}

function renderWaiting() {
  $("heading").textContent = t("heading");
  $("origin-note").textContent = t("originNote");
  $("status").textContent = t("wait");
  $("current-heading").textContent = t("current");
  $("proposed-heading").textContent = t("proposed");
  renderList("current-list", current.sessions);
  $("proposed-list").replaceChildren();
  $("request-meta").textContent = "";
  $("confirm").textContent = t("confirm");
  $("cancel").textContent = t("cancel");
  $("confirm").disabled = true;
  $("cancel").disabled = true;
}

function renderRequest() {
  language = request.lang === "es" ? "es" : "en";
  $("heading").textContent = t("heading");
  $("origin-note").textContent = t("originNote");
  $("current-heading").textContent = t("current");
  $("proposed-heading").textContent = t("proposed");
  renderList("current-list", current.sessions);
  const extra = request.change?.session;
  renderList("proposed-list", current.sessions, extra);
  $("request-meta").textContent = `${t("change")}: ${request.changeId || "—"} · ${t("expected")}: ${request.expectedVersion}`;
  const stale = request.expectedVersion !== current.version;
  $("status").textContent = stale
    ? t("stale").replace("{expected}", String(request.expectedVersion)).replace("{current}", String(current.version))
    : "";
  $("confirm").textContent = t("confirm");
  $("cancel").textContent = t("cancel");
  $("confirm").disabled = false;
  $("cancel").disabled = false;
}

function finish(result, messageKey, version) {
  $("status").textContent = t(messageKey).replace("{version}", String(version ?? ""));
  $("confirm").disabled = true;
  $("cancel").disabled = true;
  if (window.parent && window.parent !== window) {
    window.parent.postMessage({ type: "first_step.change_result/v1", result }, "*");
  }
}

$("confirm").addEventListener("click", () => {
  if (!request) return;
  const result = applyScheduleChange(current, request);
  if (result.ok) {
    current = result.schedule;
    finish({ ok: true, schedule: result.schedule, changeId: request.changeId }, "confirmed", result.schedule.version);
  } else if (result.reason === "stale") {
    finish({ ok: false, reason: "stale", currentVersion: result.currentVersion, expectedVersion: result.expectedVersion }, "stale", result.currentVersion);
  } else {
    finish({ ok: false, reason: result.reason }, "bad");
  }
});

$("cancel").addEventListener("click", () => {
  finish({ cancelled: true }, "cancelled");
});

window.addEventListener("message", event => {
  const data = event.data || {};
  if (data.type !== "first_step.change_request/v1") return;
  request = data.request || {};
  renderRequest();
});

renderWaiting();
if (window.parent && window.parent !== window) {
  window.parent.postMessage({ type: "first_step.desk_ready/v1" }, "*");
}
