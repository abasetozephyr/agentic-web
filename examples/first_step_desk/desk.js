// Fictional Community Desk page. Everything shown is fictional sample data.

import { DESK_BASELINE, LETTER_SERVICES } from "./desk-data.js";

const state = { lang: "en" };

const TEXT = {
  en: {
    title: "Letter services and signing sessions",
    lede: "A fictional Community Desk sample for the First Step Global demo. The desk, its rooms and its signing sessions do not exist. Dates are fictional.",
    letters: "Letter services",
    sessions: "Published signing sessions",
    version: "Version",
    session: "Date", time: "Time", room: "Room", services: "Services", slots: "Sample slots",
    note: "All schedules are fictional. The Planner reads this public sample only after the visitor agrees, and a demo schedule change is returned only to the open Planner session.",
    change: "No demo change has been applied on this page. The Planner opens the desk's own confirmation window for that.",
    links: "Related sites",
    planner: "Open the First Step Planner",
    records: "Open the Records Guide",
    footer: "Fictional sample for a hackathon demo. No real organization, service, issuance or booking is represented.",
    lang: "Español",
    scheduleNote: "Each session lists fictional signing slots for the IDNYC-8 omit-address letter and the IDNYC-9 care-of letter.",
  },
  es: {
    title: "Servicios de cartas y sesiones de firma",
    lede: "Muestra ficticia de una Mesa Comunitaria para la demostración de First Step Global. La mesa, sus salas y sus sesiones no existen. Las fechas son ficticias.",
    letters: "Servicios de cartas",
    sessions: "Sesiones de firma publicadas",
    version: "Versión",
    session: "Fecha", time: "Hora", room: "Sala", services: "Servicios", slots: "Cupos de ejemplo",
    note: "Todos los horarios son ficticios. El Planificador lee esta muestra pública solo después de que la persona acepta, y un cambio de demostración se devuelve solo a la sesión abierta del Planificador.",
    change: "En esta página no se aplicó ningún cambio de demostración. El Planificador abre la ventana de confirmación de la propia mesa para eso.",
    links: "Sitios relacionados",
    planner: "Abrir el Planificador de First Step",
    records: "Abrir la Guía de registros",
    footer: "Muestra ficticia para una demostración de hackatón. No representa a ninguna organización, servicio, emisión ni reserva real.",
    lang: "English",
    scheduleNote: "Cada sesión muestra cupos ficticios de firma para la carta IDNYC-8 de omitir dirección y la carta IDNYC-9 de cuidado de dirección.",
  },
};
const t = key => TEXT[state.lang][key] ?? TEXT.en[key] ?? key;
const $ = id => document.getElementById(id);

function render() {
  document.documentElement.lang = state.lang;
  $("title").textContent = t("title");
  $("lede").textContent = t("lede");
  $("letters-heading").textContent = t("letters");
  $("sessions-heading").textContent = t("sessions");
  $("sessions-note").textContent = t("note");
  $("change-status").textContent = t("change");
  $("links-heading").textContent = t("links");
  $("planner-link").textContent = t("planner");
  $("records-link").textContent = t("records");
  $("footer-note").textContent = t("footer");
  $("version-pill").textContent = `${t("version")} ${DESK_BASELINE.version}`;

  const letters = $("letters");
  letters.replaceChildren();
  for (const letter of LETTER_SERVICES) {
    const card = document.createElement("div");
    card.className = "card";
    const heading = document.createElement("h3");
    heading.textContent = letter.title;
    const body = document.createElement("p");
    body.textContent = letter.body;
    card.append(heading, body);
    letters.append(card);
  }

  const table = $("sessions");
  table.replaceChildren();
  const head = document.createElement("thead");
  const headRow = document.createElement("tr");
  for (const key of ["session", "time", "room", "services", "slots"]) {
    const th = document.createElement("th");
    th.textContent = t(key);
    headRow.append(th);
  }
  head.append(headRow);
  const body = document.createElement("tbody");
  for (const session of DESK_BASELINE.sessions) {
    const row = document.createElement("tr");
    for (const value of [session.date, `${session.start}–${session.end}`, session.room, session.services.map(s => s.toUpperCase()).join(", "), String(session.slots)]) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    body.append(row);
  }
  table.append(head, body);

  let langRow = $("lang-row");
  if (!langRow) {
    langRow = document.createElement("div");
    langRow.id = "lang-row";
    langRow.className = "row";
    langRow.style.marginTop = "10px";
    const button = document.createElement("button");
    button.type = "button";
    button.id = "lang-toggle";
    button.textContent = t("lang");
    button.addEventListener("click", () => {
      state.lang = state.lang === "en" ? "es" : "en";
      render();
      $("lang-toggle").textContent = t("lang");
    });
    langRow.append(button);
    $("desk").insertBefore(langRow, $("desk").children[1]);
  }
}

render();
