// Records Guide: standalone issuance comparison. Issuance only; it never orders
// a certificate and never marks one received. No personal data is handled.

import { ISSUANCE, ISSUANCE_REVIEWED, ISSUANCE_VERSION, REGION_BY_ID } from "./issuance.js";
import { clear, formatDate, formatMoney, h, pick } from "./i18n.js";

const $ = id => document.getElementById(id);

const state = {
  lang: "en",
  region: "ie",
};

const TEXT = {
  en: {
    title: "Birth certificate issuance guide",
    lede: "Compare who issues a certified birth certificate and what it costs, in each issuer's own currency. Issuance is kept separate from IDNYC acceptance points.",
    regions: "Issuing region",
    issuer: "Issuer",
    certified: "Certified copy available",
    yes: "Yes", no: "No",
    fees: "Fees in the issuer's own currency",
    fee: "Fee", breakdown: "What it covers", dispatch: "Dispatch", note: "Note",
    postage: "Postage", dispatchNote: "Dispatch", deliveryNote: "Delivery",
    standardRoute: "Standard route to New York City",
    acceptance: "Meets IDNYC's certified-copy rule", official: "Official service page",
    reviewed: "Reviewed", noCurrency: "No currency conversion is applied here. Amounts stay in the issuer's currency.",
    trapTitle: "The €5 trap", trapBody: "The Republic of Ireland HSE offers two kinds of birth certificate copy. The uncertified research copy costs €5; the certified full standard copy costs €20.",
    trapWhy: "IDNYC accepts only originals or copies certified by the issuing agency. The €5 research copy is uncertified, so the Planner rejects it for IDNYC points: it earns no identity points and does not prove date of birth.",
    trapRoute: "Certified copy posted to New York City: €20 + €5 rest-of-world postage = €25 at the reviewed rates.",
    trapNote: "The Planner shows this €25 standard route and keeps the certificate marked missing until you say it arrived. This Records Guide never marks anything received and never orders anything.",
    related: "The Records Guide is its own site and its own assistant. The Planner keeps acceptance rules; this guide keeps issuance rules.",
    planner: "Open the First Step Planner",
    desk: "Open the fictional Community Desk",
    footer: "An unofficial hackathon guide. Issuance data was checked against the official pages named on this page. The issuing office makes the final decision.",
    view: "View this region",
    switchNote: "Switching the issuing region never changes IDNYC acceptance points: the Planner's rules decide those.",
    copy: "Copies and certification",
  },
  es: {
    title: "Guía de emisión de actas de nacimiento",
    lede: "Compara quién emite un acta de nacimiento certificada y cuánto cuesta, en la moneda de cada emisor. La emisión se mantiene aparte de los puntos de IDNYC.",
    regions: "Región emisora",
    issuer: "Emisor",
    certified: "Copia certificada disponible",
    yes: "Sí", no: "No",
    fees: "Tarifas en la moneda del emisor",
    fee: "Tarifa", breakdown: "Qué cubre", dispatch: "Emisión", note: "Nota",
    postage: "Franqueo", dispatchNote: "Emisión", deliveryNote: "Entrega",
    standardRoute: "Ruta estándar a la ciudad de Nueva York",
    acceptance: "Cumple la regla de copia certificada de IDNYC", official: "Página oficial del servicio",
    reviewed: "Revisado", noCurrency: "Aquí no se convierte moneda. Los montos quedan en la moneda del emisor.",
    trapTitle: "La trampa de €5", trapBody: "El HSE de la República de Irlanda ofrece dos tipos de copia del acta. La copia de investigación sin certificar cuesta €5; la copia estándar completa certificada cuesta €20.",
    trapWhy: "IDNYC acepta solo originales o copias certificadas por la agencia emisora. La copia de investigación de €5 no está certificada, así que el Planificador la rechaza para puntos de IDNYC: no da puntos de identidad ni prueba la fecha de nacimiento.",
    trapRoute: "Copia certificada enviada a la ciudad de Nueva York: €20 + €5 de franqueo al resto del mundo = €25 con las tarifas revisadas.",
    trapNote: "El Planificador muestra esta ruta estándar de €25 y mantiene el acta como faltante hasta que indiques que llegó. Esta Guía de registros nunca marca nada como recibido ni pide nada.",
    related: "La Guía de registros es su propio sitio con su propio asistente. El Planificador guarda las reglas de aceptación; esta guía guarda las de emisión.",
    planner: "Abrir el Planificador de First Step",
    desk: "Abrir la Mesa Comunitaria ficticia",
    footer: "Guía no oficial para un hackatón. Los datos de emisión se revisaron con las páginas oficiales nombradas aquí. La oficina emisora decide.",
    view: "Ver esta región",
    switchNote: "Cambiar la región emisora nunca cambia los puntos de IDNYC: las reglas del Planificador los deciden.",
    copy: "Copias y certificación",
  },
};
const t = key => TEXT[state.lang][key] ?? TEXT.en[key] ?? key;

function renderChrome() {
  for (const lang of ["en", "es"]) $(`lang-${lang}`).setAttribute("aria-pressed", String(state.lang === lang));
  document.documentElement.lang = state.lang;
  $("title").textContent = t("title");
  $("lede").textContent = t("lede");
  $("regions-heading").textContent = t("regions");
  $("trap-heading").textContent = t("trapTitle");
  $("related-note").textContent = t("related");
  $("planner-link").textContent = t("planner");
  $("desk-link").textContent = t("desk");
  $("footer-note").textContent = t("footer");
  const sources = $("footer-sources");
  clear(sources);
  for (const region of ISSUANCE.regions) {
    sources.append(h("a", { href: region.official.url, target: "_blank", rel: "noreferrer" }, pick(state.lang, region.official.label)));
  }
  sources.append(h("span", { class: "muted" }, `${t("reviewed")} ${formatDate(state.lang, ISSUANCE_REVIEWED)} · ${ISSUANCE_VERSION}`));
}

function renderTabs() {
  const tabs = $("region-tabs");
  clear(tabs);
  for (const region of ISSUANCE.regions) {
    tabs.append(h("button", {
      type: "button", "aria-pressed": String(state.region === region.id), "data-region": region.id,
    }, pick(state.lang, region.name)));
  }
}

function renderRegion() {
  const box = $("region-card");
  clear(box);
  const region = REGION_BY_ID[state.region];
  box.append(h("h2", {}, pick(state.lang, region.name)));
  const kv = h("dl", { class: "kv" });
  kv.append(h("dt", {}, t("issuer")), h("dd", {}, pick(state.lang, region.issuer)));
  kv.append(h("dt", {}, t("certified")), h("dd", {}, region.certified ? t("yes") : t("no")));
  if (region.coverage) kv.append(h("dt", {}, state.lang === "es" ? "Cobertura" : "Coverage"), h("dd", {}, pick(state.lang, region.coverage)));
  box.append(kv);

  if (region.note) box.append(h("p", { class: "small muted" }, pick(state.lang, region.note)));

  if (region.fees && region.fees.length) {
    box.append(h("h3", {}, t("fees")));
    const wrap = h("div", { class: "table-wrap" });
    const table = h("table");
    table.append(h("thead", {}, h("tr", {},
      h("th", {}, t("fee")), h("th", {}, t("breakdown")), h("th", {}, t("dispatch")), h("th", {}, t("note")),
    )));
    const body = h("tbody");
    for (const fee of region.fees) {
      const pill = h("span", { class: `pill ${fee.certified === false ? "warn" : fee.optional ? "" : "ok"}` },
        fee.certified === false ? (state.lang === "es" ? "Sin certificar" : "Uncertified") : fee.optional ? (state.lang === "es" ? "Opcional" : "Optional") : (state.lang === "es" ? "Certificada" : "Certified"));
      body.append(h("tr", {},
        h("td", {}, pick(state.lang, fee.label), " ", pill),
        h("td", {}, `${pick(state.lang, fee.breakdown)} — ${formatMoney(state.lang, fee.amount, fee.currency)}`),
        h("td", {}, fee.dispatch ? pick(state.lang, fee.dispatch) : "—"),
        h("td", {}, fee.note ? pick(state.lang, fee.note) : "—"),
      ));
    }
    table.append(body);
    wrap.append(table);
    box.append(wrap);
  } else {
    box.append(h("p", { class: "small muted" }, state.lang === "es"
      ? "Esta guía no codifica tarifas para esta región; usa la página oficial."
      : "This guide has no reviewed fee table for this region; use the official page."));
  }

  if (region.postage) {
    box.append(h("h3", {}, t("postage")));
    if (Array.isArray(region.postage)) {
      const list = h("ul", { class: "list" });
      for (const item of region.postage) {
        list.append(h("li", {}, `${pick(state.lang, item.destination)} — ${formatMoney(state.lang, item.amount, item.currency)}`));
      }
      box.append(list);
    } else {
      box.append(h("p", { class: "small" }, pick(state.lang, region.postage)));
    }
  }
  if (region.standardRoute) {
    box.append(h("h3", {}, t("standardRoute")));
    box.append(h("p", {}, `${pick(state.lang, region.standardRoute.label)} — ${formatMoney(state.lang, region.standardRoute.amount, region.standardRoute.currency)}`));
    box.append(h("p", { class: "small muted" }, `${pick(state.lang, region.standardRoute.breakdown)}. ${pick(state.lang, region.standardRoute.note)}`));
  }
  if (region.dispatch) box.append(h("h3", {}, t("dispatchNote")), h("p", { class: "small" }, pick(state.lang, region.dispatch)));
  if (region.delivery) box.append(h("h3", {}, t("deliveryNote")), h("p", { class: "small" }, pick(state.lang, region.delivery)));
  if (region.acceptance) {
    box.append(h("h3", {}, t("acceptance")));
    box.append(h("p", { class: "small" }, pick(state.lang, region.acceptance.note)));
  }
  box.append(h("p", { class: "small muted" }, t("noCurrency")));
  box.append(h("p", { class: "small muted" }, t("switchNote")));
  box.append(h("p", {}, h("a", { href: region.official.url, target: "_blank", rel: "noreferrer" }, `${pick(state.lang, region.official.label)} ↗`)));
  box.append(h("p", { class: "small muted" }, `${t("reviewed")} ${formatDate(state.lang, ISSUANCE_REVIEWED)} · ${ISSUANCE_VERSION}`));
}

function renderTrap() {
  const box = $("trap");
  clear(box);
  box.append(h("p", {}, t("trapBody")));
  box.append(h("div", { class: "callout warn" }, h("strong", {}, t("copy")), h("p", {}, t("trapWhy"))));
  box.append(h("div", { class: "callout ok" }, h("strong", {}, t("standardRoute")), h("p", {}, t("trapRoute"))));
  box.append(h("p", { class: "small muted" }, t("trapNote")));
  const ie = REGION_BY_ID.ie;
  box.append(h("p", {}, h("a", { href: ie.official.url, target: "_blank", rel: "noreferrer" }, `${pick(state.lang, ie.official.label)} ↗`)));
}

function render() {
  renderChrome();
  renderTabs();
  renderRegion();
  renderTrap();
}

$("region-tabs").addEventListener("click", event => {
  const button = event.target.closest("[data-region]");
  if (!button) return;
  state.region = button.dataset.region;
  render();
});
for (const lang of ["en", "es"]) {
  $(`lang-${lang}`).addEventListener("click", () => {
    state.lang = lang;
    render();
  });
}
render();
