// Small helpers for dates, language and labels. No dependencies.

export function pick(lang, value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  return value[lang] ?? value.en ?? "";
}

export function isIsoDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parseIso(value));
}

export function parseIso(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
  if (!match) return NaN;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  const date = new Date(ms);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return NaN;
  return ms;
}

export function toIso(ms) {
  const date = new Date(ms);
  const pad = n => String(n).padStart(2, "0");
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function addDays(iso, days) {
  const ms = parseIso(iso);
  if (Number.isNaN(ms)) return null;
  return toIso(ms + days * 86400000);
}

export function addYears(iso, years) {
  const ms = parseIso(iso);
  if (Number.isNaN(ms)) return null;
  const date = new Date(ms);
  const year = date.getUTCFullYear() + years;
  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  const candidate = Date.UTC(year, month, day);
  // Feb 29 becomes Mar 1 in a non-leap year, matching common registry practice.
  return toIso(candidate);
}

export function daysBetween(fromIso, toIsoValue) {
  const from = parseIso(fromIso);
  const to = parseIso(toIsoValue);
  if (Number.isNaN(from) || Number.isNaN(to)) return NaN;
  return Math.round((to - from) / 86400000);
}

export function weekday(iso) {
  const ms = parseIso(iso);
  if (Number.isNaN(ms)) return null;
  return new Date(ms).getUTCDay();
}

export function formatDate(lang, iso, style = "medium") {
  const ms = parseIso(iso);
  if (Number.isNaN(ms)) return "";
  const options = style === "long"
    ? { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }
    : style === "short"
      ? { year: "2-digit", month: "short", day: "numeric", timeZone: "UTC" }
      : { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" };
  return new Intl.DateTimeFormat(lang === "es" ? "es-US" : "en-US", options).format(new Date(ms));
}

export function formatMoney(lang, amount, currency) {
  try {
    return new Intl.NumberFormat(lang === "es" ? "es-US" : "en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === "class") el.className = value;
    else if (key === "text") el.textContent = value;
    else if (key.startsWith("on") && typeof value === "function") el.addEventListener(key.slice(2), value);
    else if (key === "dataset") Object.assign(el.dataset, value);
    else if (value === true) el.setAttribute(key, "");
    else el.setAttribute(key, value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return el;
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

export function uid(prefix = "id") {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}
