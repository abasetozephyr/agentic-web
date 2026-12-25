// Help directory: the Planner's side of the consent-gated read from the
// fictional Community Desk. The directory is public sample data. Filtering by
// borough, language and need happens in this browser; those choices are never
// sent to the desk or any partner.

import { isIsoDate } from "./i18n.js";

export const HELP_FIXED_REQUEST = {
  type: "first_step.help_directory_read/v1",
  asks: ["published sample help desks", "hours", "services", "languages", "boroughs"],
  note: "No borough, language, need, name or document list is sent.",
};

export function helpPublicUrl(deskBase) {
  return new URL("help-directory.json", deskBase).href;
}

export function validateHelpDirectory(data) {
  if (!data || typeof data !== "object") return false;
  if (typeof data.version !== "number") return false;
  if (!isIsoDate(data.reviewed)) return false;
  if (!Array.isArray(data.desks)) return false;
  return data.desks.every(desk => desk
    && typeof desk.id === "string"
    && Array.isArray(desk.boroughs)
    && Array.isArray(desk.languages)
    && Array.isArray(desk.services)
    && Array.isArray(desk.hours));
}

/**
 * Filter public sample entries in memory. No value from the visitor's own plan
 * is ever part of the result or the request.
 */
export function filterHelpDesks(desks, { borough, language, need }) {
  return (desks || []).filter(desk => {
    if (borough && !desk.boroughs.includes(borough)) return false;
    if (language && !desk.languages.includes(language)) return false;
    if (need && !desk.services.includes(need)) return false;
    return true;
  });
}

/**
 * Fetch the desk's published help directory after the visitor agreed on the
 * consent card. Failure is returned, never thrown, and nothing is stored.
 */
export async function fetchHelpDirectory(deskBase) {
  const url = helpPublicUrl(deskBase);
  try {
    const response = await fetch(url, { cache: "no-store", credentials: "same-origin", mode: "cors" });
    if (!response.ok) return { ok: false, reason: `HTTP ${response.status}`, url };
    const data = await response.json();
    if (!validateHelpDirectory(data)) return { ok: false, reason: "unexpected shape", url };
    return { ok: true, url, data };
  } catch (error) {
    return { ok: false, reason: error?.message || "fetch failed", url };
  }
}
