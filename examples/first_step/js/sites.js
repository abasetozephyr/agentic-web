// Where the companion sites live. In the preview the three sites share one
// origin under /examples/; when hosted separately, set absolute URLs here.
// No personal data ever appears in these constants.

function sibling(name) {
  if (typeof document === "undefined") return `../${name}/`;
  return new URL(`../${name}/`, document.baseURI).href;
}

export const SITES = {
  records: sibling("first_step_records"),
  desk: sibling("first_step_desk"),
  recordsNetwork: "records_guide",
  deskNetwork: "community_desk",
};

// Public fixed requests shown before any contact with another site.
export const DESK_FIXED_REQUEST = {
  type: "first_step.desk_schedule_read/v1",
  asks: ["signing sessions", "letter services", "schedule version", "review date"],
  note: "No name, document list or visit date is sent.",
};

export const RECORDS_FIXED_REQUEST = {
  type: "first_step.issuance_check/v1",
  asks: ["certification", "fees in issuer currency", "review date", "version"],
  note: "No name, document list or visit date is sent.",
};

export function originOf(url) {
  try {
    return new URL(url).origin;
  } catch {
    return url;
  }
}

export function displayUrl(url) {
  try {
    const parsed = new URL(url);
    return `${parsed.host}${parsed.pathname}`;
  } catch {
    return url;
  }
}
