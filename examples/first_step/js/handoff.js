// Cross-site check with the standalone Records Guide. The visitor sees the
// destination and the full fixed public request before any contact. Nothing
// personal is ever fetched or sent.

import {
  ISSUANCE_REVIEWED, ISSUANCE_VERSION, REGION_BY_ID, findIssuanceConflicts,
} from "./issuance.js";
import { SITES } from "./sites.js";

export function localSnapshot(regionId) {
  const region = REGION_BY_ID[regionId];
  return {
    kind: "local-snapshot",
    region,
    version: ISSUANCE_VERSION,
    reviewed: ISSUANCE_REVIEWED,
    source: "local reviewed pack",
    sourceUrl: region?.official?.url || "",
  };
}

export function recordsPublicUrl() {
  return new URL("records-public.json", SITES.records).href;
}

/**
 * Fetch the Records Guide's published issuance data after consent and compare
 * it with the reviewed local pack. Never throws: failures become a labeled
 * local snapshot, conflicts direct the visitor to staff.
 */
export async function checkRecordsGuide(regionId = "ie") {
  const url = recordsPublicUrl();
  let data = null;
  try {
    const response = await fetch(url, { cache: "no-store", credentials: "omit", mode: "cors" });
    if (!response.ok) {
      return { decision: "snapshot", reason: `HTTP ${response.status}`, url, snapshot: localSnapshot(regionId) };
    }
    data = await response.json();
  } catch (error) {
    return { decision: "snapshot", reason: error?.message || "fetch failed", url, snapshot: localSnapshot(regionId) };
  }
  if (!data || typeof data !== "object" || !Array.isArray(data.regions) || !data.version) {
    return { decision: "snapshot", reason: "unexpected shape", url, snapshot: localSnapshot(regionId) };
  }
  const remote = data.regions.find(region => region.id === regionId);
  if (!remote) {
    return { decision: "snapshot", reason: "region not published", url, snapshot: localSnapshot(regionId) };
  }
  const local = REGION_BY_ID[regionId];
  const conflicts = findIssuanceConflicts(local, { ...remote, version: data.version });
  return {
    decision: conflicts.length ? "conflict" : "agreed",
    conflicts,
    url,
    source: url,
    remote,
    reviewed: data.reviewed,
    version: data.version,
    snapshot: localSnapshot(regionId),
  };
}
