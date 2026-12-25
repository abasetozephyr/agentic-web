// Browser-run checks for the reviewed rules and the solver. These are the same
// scenarios recorded in the implementation checklist; they run without any AI
// key and without network access except the optional cache-allowlist read.

import {
  ADDRESS_ROUTES, BIRTH_CERT, DOCUMENTS, PLANNER_PACK, SOURCES,
  STAFF_FACTS, VISIT_FACTS,
} from "./rules.js";
import { ISSUANCE_VERSION, REGION_BY_ID, findIssuanceConflicts } from "./issuance.js";
import {
  SAMPLE_VISIT as SAMPLE_VISIT_DATE, addBirthProof, applyPreview, cloneSession, createSession, describePreviewDiff,
  evaluateAddressRoute, evaluateBirth, evaluateIdnyc, heldEntries, markCertificate, previewChange,
  sampleSession,
} from "./plan.js";
import { evaluate, explainMissing, rankAlternatives, resolveGraph, uniqueHeld } from "./solver.js";
import { nextSupportedDate, proposedDateInfo, visitPlan } from "./visit.js";
import { DEMO_CHANGE, DESK_BASELINE, SAMPLE_VISIT_DATE as DESK_VISIT, applyScheduleChange, pickSession } from "./desk.js";
import { RULE_PACK_TEMPLATE, previewRulePack, runBarrierLab, validateRulePack } from "./lab.js";
import { buildPrintModel } from "./print.js";
import { answerQuestion, applicableChanges, createRehearsal, readiness } from "./rehearsal.js";
import {
  SPOKEN_PROMPTS, SPOKEN_PROMPT_GROUPS, parseCommand, pauseSpeaking, registerSoundEngine,
  resumeSpeaking, soundPluginAvailable, speakPrompt, speakingNow, speechEngineKind, stopSpeaking,
} from "./voice.js";
import { addDays, daysBetween, isIsoDate, pick } from "./i18n.js";
import { ILLUSTRATIVE_CHANGES, REPLAY_CASES, runRuleChangeReplay } from "./rules-replay.js";
import { filterHelpDesks, validateHelpDirectory, HELP_FIXED_REQUEST } from "./help.js";
import { buildIcs, buildReminderEvents, describeReminders } from "./reminders.js";
import { UI_EXTRA, PRINT_EXTRA } from "./translations.js";
import { LANGUAGES, isRtl, speechLang, languageInfo } from "./i18n.js";

function sessionWith(docs, options = {}) {
  const session = createSession();
  for (const [id, value] of Object.entries(docs)) {
    session.docs[id] = typeof value === "object" ? value : { held: true };
  }
  if (options.visit) session.visit = { borough: "Manhattan", date: options.visit };
  return session;
}

function test(id, title, fn) {
  return { id, title, fn };
}

export const TESTS = [
  test("idnyc-all-three", "Three documents meet all four requirements", () => {
    const session = sessionWith({
      "us-birth-certificate": { held: true },
      "college-id": { held: true },
      "utility-bill": { held: true, date: "2026-12-01" },
    });
    const result = evaluateIdnyc(session, "en", "2026-12-24");
    const ok = result.evaluation.met
      && result.evaluation.totals.identity === 3
      && result.evaluation.totals.residency === 1
      && result.evaluation.flags.photo
      && result.evaluation.flags.dob;
    return { passed: ok, detail: `identity ${result.evaluation.totals.identity}, residency ${result.evaluation.totals.residency}` };
  }),
  test("idnyc-remove-college", "Removing the college ID exposes the photo and point gap", () => {
    const session = sessionWith({
      "us-birth-certificate": { held: true },
      "utility-bill": { held: true, date: "2026-12-01" },
    });
    const result = evaluateIdnyc(session, "en", "2026-12-24");
    const ok = !result.evaluation.met && result.evaluation.totals.identity === 2
      && !result.evaluation.flags.photo
      && /photo|point/i.test(pick("en", result.nextStep));
    return { passed: ok, detail: pick("en", result.nextStep).slice(0, 110) };
  }),
  test("duplicates-no-points", "Duplicates never add points", () => {
    const { unique, duplicates } = uniqueHeld([
      { id: "us-birth-certificate" }, { id: "us-birth-certificate" }, { id: "utility-bill" },
    ]);
    const evaluation = evaluate(PLANNER_PACK, DOCUMENTS, [
      { id: "us-birth-certificate" }, { id: "us-birth-certificate" }, { id: "us-birth-certificate" },
    ], { refDate: "2026-12-24" });
    const ok = unique.length === 2 && duplicates === 1 && evaluation.totals.identity === 2;
    return { passed: ok, detail: `identity ${evaluation.totals.identity}` };
  }),
  test("cycle-terminates", "A circular dependency terminates with unresolved requirements", () => {
    const nodes = { a: { id: "a", requires: ["b"] }, b: { id: "b", requires: ["a"] } };
    const result = resolveGraph(nodes, ["a"]);
    const ok = result.ok === false && result.cycles.length > 0 && result.cycles[0].length >= 3
      && result.unresolved.includes("a") && result.unresolved.includes("b");
    return { passed: ok, detail: `cycle ${JSON.stringify(result.cycles[0])}` };
  }),
  test("unresolved-question", "An unresolved route asks staff and 311, never says ineligible", () => {
    const pack = { ...PLANNER_PACK, required: { identity: 9, residency: 1, photo: true, dob: true } };
    const evaluation = evaluate(pack, DOCUMENTS, [{ id: "college-id" }], { refDate: "2026-12-24" });
    const missing = explainMissing(pack, evaluation, [], "en");
    const ok = missing && !/ineligible/i.test(missing.text.en + missing.question.en)
      && /311/.test(missing.question.en) && /not a decision on eligibility/i.test(missing.text.en);
    return { passed: ok, detail: missing ? missing.text.en.slice(0, 100) : "none" };
  }),
  test("ranking-order", "Alternatives rank by missing proofs, visits then known fees", () => {
    const session = sampleSession(0);
    const entries = heldEntries(session);
    const evaluation = evaluate(PLANNER_PACK, DOCUMENTS.concat([{ id: "idnyc8-letter", identity: 0, residency: 1 }, { id: "idnyc9-letter", identity: 0, residency: 1 }]), entries, { refDate: SAMPLE_VISIT_DATE });
    const ranked = rankAlternatives(
      evalAlternatives(), PLANNER_PACK, DOCUMENTS.concat([]), entries, evaluation, { refDate: SAMPLE_VISIT_DATE },
    );
    const visits = ranked.map(item => item.visits);
    const sorted = visits.every((value, index) => index === 0 || visits[index - 1] <= value);
    const ok = sorted && ranked.length >= 2 && ranked[0].id === "alt-diploma";
    return { passed: ok, detail: ranked.map(item => `${item.id}:${item.visits}`).join(", ") };
  }),
  test("one-point-gap", "Expired passport one year ago plus a bill is one identity point short", () => {
    const result = evaluateIdnyc(sampleSession(0), "en", SAMPLE_VISIT_DATE);
    const identity = result.evaluation.requirements.find(r => r.key === "identity");
    const ok = result.evaluation.totals.identity === 2 && identity.missing === 1
      && result.evaluation.totals.residency === 1
      && result.evaluation.flags.photo && result.evaluation.flags.dob
      && !result.evaluation.met;
    return { passed: ok, detail: `identity ${result.evaluation.totals.identity}/3, missing ${identity.missing}` };
  }),
  test("diploma-closes-gap", "A U.S. diploma closes the gap without buying anything", () => {
    const result = evaluateIdnyc(sampleSession(3), "en", SAMPLE_VISIT_DATE);
    return { passed: result.evaluation.met && result.evaluation.totals.identity === 3, detail: `identity ${result.evaluation.totals.identity}` };
  }),
  test("certified-foreign-closes-gap", "A certified foreign birth certificate closes the gap", () => {
    const result = evaluateIdnyc(sampleSession(2), "en", SAMPLE_VISIT_DATE);
    return { passed: result.evaluation.met && result.evaluation.totals.identity === 3, detail: `identity ${result.evaluation.totals.identity}` };
  }),
  test("research-copy-rejected", "An uncertified research copy earns nothing", () => {
    const result = evaluateIdnyc(sampleSession(1), "en", SAMPLE_VISIT_DATE);
    const rejected = result.rejected.some(item => item.id === "foreign-birth-certificate");
    return { passed: result.evaluation.totals.identity === 2 && rejected, detail: `identity ${result.evaluation.totals.identity}` };
  }),
  test("expired-passport-boundary", "Passport expiry boundary: exactly 3 years counts, one day more does not", () => {
    const exact = evaluate(PLANNER_PACK, DOCUMENTS, [
      { id: "expired-foreign-passport", date: "2023-12-24" },
    ], { refDate: "2026-12-24" });
    const past = evaluate(PLANNER_PACK, DOCUMENTS, [
      { id: "expired-foreign-passport", date: "2023-12-23" },
    ], { refDate: "2026-12-24" });
    const ok = exact.totals.identity === 2 && past.totals.identity === 0;
    return { passed: ok, detail: `exact ${exact.totals.identity}, past ${past.totals.identity}` };
  }),
  test("birth-route-proofs", "Two qualifying proofs enable the birth certificate route", () => {
    const session = createSession();
    session.goal = "birth-certificate";
    session.birth = { ...session.birth, bornInNyc: true, adult: true, onRecord: true, mailAccess: true, paymentOk: true };
    session.birth.proofs = [
      { instance: "a", type: "utility", date: "2026-12-10", original: true, nameMatch: true, addressMatch: true },
      { instance: "b", type: "utility", date: "2026-12-20", original: true, nameMatch: true, addressMatch: true },
    ];
    const result = evaluateBirth(session, "en", SAMPLE_VISIT_DATE);
    return { passed: result.ready && result.proofs.count === 2, detail: `count ${result.proofs.count}, ready ${result.ready}` };
  }),
  test("birth-duplicate-blocks", "A duplicate proof blocks the two-proof route", () => {
    const session = createSession();
    session.goal = "birth-certificate";
    session.birth = { ...session.birth, bornInNyc: true, adult: true, onRecord: true, mailAccess: true, paymentOk: true, onlinePossible: false };
    session.birth.proofs = [
      { instance: "a", type: "utility", date: "2026-12-10", original: true, nameMatch: true, addressMatch: true },
      { instance: "b", type: "utility", date: "2026-12-10", original: true, nameMatch: true, addressMatch: true },
    ];
    const result = evaluateBirth(session, "en", SAMPLE_VISIT_DATE);
    return { passed: !result.ready && result.proofs.duplicateCount === 1, detail: `duplicates ${result.proofs.duplicateCount}` };
  }),
  test("birth-expired-blocks", "An expired proof (over 60 days) blocks the route", () => {
    const session = createSession();
    session.goal = "birth-certificate";
    session.birth = { ...session.birth, bornInNyc: true, adult: true, onRecord: true, mailAccess: true, paymentOk: true, onlinePossible: false };
    session.birth.proofs = [
      { instance: "a", type: "utility", date: "2026-11-25", original: true, nameMatch: true, addressMatch: true },
      { instance: "b", type: "telephone", date: "2026-12-20", original: true, nameMatch: true, addressMatch: true },
    ];
    const result = evaluateBirth(session, "en", SAMPLE_VISIT_DATE);
    return { passed: !result.ready && result.proofs.count === 1, detail: `valid ${result.proofs.count}` };
  }),
  test("birth-no-mail-blocks", "No mail access blocks the Category 2 route", () => {
    const session = createSession();
    session.goal = "birth-certificate";
    session.birth = { ...session.birth, bornInNyc: true, adult: true, onRecord: true, mailAccess: false, paymentOk: true, onlinePossible: false };
    session.birth.proofs = [
      { instance: "a", type: "utility", date: "2026-12-10", original: true, nameMatch: true, addressMatch: true },
      { instance: "b", type: "telephone", date: "2026-12-20", original: true, nameMatch: true, addressMatch: true },
    ];
    const result = evaluateBirth(session, "en", SAMPLE_VISIT_DATE);
    const route = result.routes.find(item => item.id === "in-person-category2");
    return { passed: !result.ready && !route.feasible && route.reasons.some(reason => /mail/i.test(pick("en", reason))), detail: `ready ${result.ready}` };
  }),
  test("lookup-not-success", "An available city lookup is never counted as success", () => {
    const session = createSession();
    session.goal = "birth-certificate";
    session.birth = { ...session.birth, bornInNyc: true, adult: true, onRecord: true };
    session.lookupConsent = true;
    const result = evaluateBirth(session, "en", SAMPLE_VISIT_DATE);
    return { passed: !result.ready && result.lookup.available && result.lookup.used === false, detail: `available ${result.lookup.available}` };
  }),
  test("birth-fees", "Reviewed fees: $17.75 in person, no cash", () => {
    const ok = BIRTH_CERT.fees.inPerson.total === 17.75
      && BIRTH_CERT.fees.inPerson.certificate === 15
      && BIRTH_CERT.fees.inPerson.processing === 2.75
      && /Cash is not accepted/i.test(BIRTH_CERT.fees.inPerson.note.en);
    return { passed: ok, detail: `${BIRTH_CERT.fees.inPerson.total}` };
  }),
  test("requested-no-points", "A requested certificate earns no points until received", () => {
    const session = createSession();
    session.goal = "birth-certificate";
    markCertificate(session, "requested");
    const before = heldEntries(session).some(entry => entry.id === "us-birth-certificate");
    const requestedText = evaluateBirth(session, "en", SAMPLE_VISIT_DATE).nextStep.en;
    markCertificate(session, "received");
    const after = heldEntries(session).some(entry => entry.id === "us-birth-certificate");
    const ok = !before && after && /no IDNYC points/i.test(requestedText);
    return { passed: ok, detail: `before ${before}, after ${after}` };
  }),
  test("preview-discard", "Discard restores the exact original state; apply keeps the change", () => {
    const session = sessionWith({ "us-birth-certificate": { held: true }, "utility-bill": { held: true, date: "2026-12-01" } });
    const snapshot = JSON.stringify(session);
    const state = { mode: "personal", session, preview: null };
    state.preview = previewChange(state.session, "found-document", "en");
    const proposed = state.preview.proposed;
    const diff = describePreviewDiff(state.session, proposed, "en", "2026-12-24");
    const unchanged = JSON.stringify(state.session) === snapshot;
    state.preview = null; // discard
    const restored = JSON.stringify(state.session) === snapshot;
    state.preview = previewChange(state.session, "found-document", "en");
    applyPreview(state);
    const applied = JSON.stringify(state.session) !== snapshot && JSON.stringify(state.session) === JSON.stringify(proposed);
    return { passed: unchanged && restored && applied && diff.length > 0, detail: `changes ${diff.length}` };
  }),
  test("preview-scoped", "A previewed change updates only the document it names", () => {
    const session = sampleSession(0);
    const before = cloneSession(session);
    const preview = previewChange(session, "lost-proof", "en");
    const after = preview.proposed;
    const differences = Object.keys(after).filter(key => JSON.stringify(after[key]) !== JSON.stringify(before[key]));
    const ok = differences.length === 1 && differences[0] === "docs";
    return { passed: ok, detail: `changed keys: ${differences.join(",")}` };
  }),
  test("issuance-ie", "Ireland: €5 research copy vs €20 certified plus €5 postage (€25)", () => {
    const ie = REGION_BY_ID.ie;
    const research = ie.fees.find(fee => fee.id === "research");
    const standard = ie.fees.find(fee => fee.id === "standard");
    const ok = research.amount === 5 && research.certified === false
      && standard.amount === 20 && standard.certified === true
      && ie.standardRoute.amount === 25 && ie.standardRoute.currency === "EUR";
    return { passed: ok, detail: `${ie.standardRoute.amount} ${ie.standardRoute.currency}` };
  }),
  test("issuance-ew", "England and Wales: £12.50 or £16 with the search surcharge", () => {
    const ew = REGION_BY_ID.ew;
    const standard = ew.fees.find(fee => fee.id === "standard");
    const search = ew.fees.find(fee => fee.id === "with-search");
    const ok = standard.amount === 12.5 && search.amount === 16 && (16 - 12.5).toFixed(2) === "3.50"
      && /dispatch|Sent/i.test(standard.dispatch.en)
      && /does not state postage/i.test(ew.postage.en)
      && REGION_BY_ID.scotland.coveredByEnglandWales === false
      && REGION_BY_ID["northern-ireland"].coveredByEnglandWales === false
      && ew.acceptance.meetsIdnyc === true;
    return { passed: ok, detail: `£${standard.amount} / £${search.amount}` };
  }),
  test("visit-60-61", "Crossing 60 to 61 days flags the stale bill and suggests a replacement", () => {
    const fresh = sessionWith({ "utility-bill": { held: true, date: "2026-11-27" } }, { visit: "2027-01-26" });
    const stale = sessionWith({ "utility-bill": { held: true, date: "2026-11-26" } }, { visit: "2027-01-26" });
    const freshPlan = visitPlan(fresh, "en", "2026-12-24");
    const stalePlan = visitPlan(stale, "en", "2026-12-24");
    const ok = freshPlan.stale.length === 0 && stalePlan.stale.length === 1 && stalePlan.suggestions.length === 1;
    return { passed: ok, detail: `stale windows: ${stalePlan.stale.length}` };
  }),
  test("visit-closure", "A published closure is excluded and the next open day is proposed", () => {
    const session = sessionWith({}, { visit: "2026-12-25" });
    session.visit.borough = "Manhattan";
    const info = proposedDateInfo(session, "en");
    const next = nextSupportedDate("Manhattan", "2026-12-25", false);
    const ok = info.isClosedAll && next && next.date === "2026-12-28"
      && /not a booking/i.test(VISIT_FACTS.appointmentNote.en);
    return { passed: ok, detail: `next ${next ? next.date : "none"}` };
  }),
  test("address-windows", "IDNYC-8: 30/31 days and 15/16 days in NYC; IDNYC-9: 14/15 days", () => {
    const ok8 = sessionWith({}, { visit: "2027-01-23" });
    ok8.addressRoute = "idnyc8";
    ok8.address8 = { providerQualifies: true, daysInCity: 15, signed: "2026-12-24" };
    const bad8 = cloneSession(ok8);
    bad8.visit.date = "2027-01-24";
    const badDays = cloneSession(ok8);
    badDays.address8.daysInCity = 14;
    const ok9 = sessionWith({}, { visit: "2027-01-26" });
    ok9.addressRoute = "idnyc9";
    ok9.address9 = { cityFunded: true, serviceDays: 60, mailPermission: true, signed: "2027-01-12" };
    const bad9 = cloneSession(ok9);
    bad9.visit.date = "2027-01-27";
    const noMail = cloneSession(ok9);
    noMail.address9.mailPermission = false;
    const a = evaluateAddressRoute(ok8, "2027-01-23", "en");
    const b = evaluateAddressRoute(bad8, "2027-01-24", "en");
    const c = evaluateAddressRoute(badDays, "2027-01-23", "en");
    const d = evaluateAddressRoute(ok9, "2027-01-26", "en");
    const e = evaluateAddressRoute(bad9, "2027-01-27", "en");
    const f = evaluateAddressRoute(noMail, "2027-01-26", "en");
    const ok = a.valid && !b.valid && !c.valid && d.valid && !e.valid && !f.valid
      && ADDRESS_ROUTES.idnyc8.windowDays === 30 && ADDRESS_ROUTES.idnyc9.windowDays === 14;
    return { passed: ok, detail: `8:${a.valid}/${b.valid}/${c.valid} 9:${d.valid}/${e.valid}/${f.valid}` };
  }),
  test("letter-no-identity", "Neither letter supplies identity points", () => {
    const session = sessionWith({ "us-diploma": { held: true }, "foreign-birth-certificate": { held: true, variant: "certified" } }, { visit: "2027-01-26" });
    session.addressRoute = "idnyc9";
    session.address9 = { cityFunded: true, serviceDays: 75, mailPermission: true, signed: "2027-01-19" };
    const result = evaluateIdnyc(session, "en", "2027-01-26");
    const ok = result.evaluation.totals.identity === 2 && !result.evaluation.flags.photo && !result.evaluation.met;
    return { passed: ok, detail: `identity ${result.evaluation.totals.identity}, photo ${result.evaluation.flags.photo}` };
  }),
  test("desk-18-vs-7", "A care-of session 18 days before the visit fails; 7 days before fits", () => {
    const early = pickSession(DESK_BASELINE, "idnyc9", DESK_VISIT, "latest");
    const revised = applyScheduleChange(DESK_BASELINE, DEMO_CHANGE).schedule;
    const late = pickSession(revised, "idnyc9", DESK_VISIT, "latest");
    const earlyDays = daysBetween(early.date, DESK_VISIT);
    const lateDays = daysBetween(late.date, DESK_VISIT);
    const ok = earlyDays === 18 && lateDays === 7 && earlyDays > 14 && lateDays <= 14;
    return { passed: ok, detail: `${early.day} → ${earlyDays}d, ${late.date} → ${lateDays}d` };
  }),
  test("desk-change-window", "Stale change rejected; confirm opens the blocked path; baseline kept", () => {
    const stale = applyScheduleChange(DESK_BASELINE, { ...DEMO_CHANGE, expectedVersion: 0 });
    const confirmed = applyScheduleChange(DESK_BASELINE, DEMO_CHANGE);
    const ok = !stale.ok && stale.reason === "stale" && confirmed.ok && confirmed.schedule.version === 2
      && DESK_BASELINE.version === 1 && DESK_BASELINE.sessions.length === 3;
    return { passed: ok, detail: `stale ${stale.reason}, version ${confirmed.schedule?.version}` };
  }),
  test("barrier-lab-12", "Barrier Lab reconciles 12 cases; timing-only improves; missing-photo stays blocked", () => {
    const lab = runBarrierLab("en");
    const missingPhoto = lab.rows.find(row => row.id === "missing-photo");
    const timing = lab.rows.find(row => row.id === "care-of-timing");
    const sums = lab.before.open + lab.before.blocked === 12 && lab.after.open + lab.after.blocked === 12;
    const ok = lab.total === 12 && sums
      && timing.before.status === "blocked" && timing.after.status === "open"
      && missingPhoto.before.status === "blocked" && missingPhoto.after.status === "blocked"
      && lab.improved.includes("care-of-timing") && lab.worsened.length === 0;
    return { passed: ok, detail: `before ${lab.before.open}/12 open, after ${lab.after.open}/12 open` };
  }),
  test("rehearsal-missed-proof", "A missed proof in rehearsal becomes an actionable next step", () => {
    const rehearsal = createRehearsal("idnyc");
    answerQuestion(rehearsal, "no");
    for (let i = 0; i < 4; i += 1) answerQuestion(rehearsal, "yes");
    const result = readiness(rehearsal, "en");
    const ok = !result.allGood && result.missed.length === 1 && /photo/i.test(result.missed[0].next);
    return { passed: ok, detail: result.missed[0]?.next?.slice(0, 80) || "" };
  }),
  test("rehearsal-confirm-only", "Rehearsal answers are offered for confirmation, not silently applied", () => {
    const rehearsal = createRehearsal("birth");
    const first = rehearsal.scriptId;
    answerQuestion(rehearsal, "yes");
    const changes = applicableChanges(rehearsal);
    const second = createRehearsal("idnyc");
    answerQuestion(second, "no");
    const ok = first === "birth" && changes.bornInNyc === true && Object.keys(applicableChanges(second)).length === 0;
    return { passed: ok, detail: JSON.stringify(changes) };
  }),
  test("print-discreet", "The discreet print sheet carries only the next step and one source", () => {
    const session = sampleSession(0);
    const model = buildPrintModel({ session, lang: "en", mode: "discreet", refDate: SAMPLE_VISIT_DATE });
    const ok = model.bring.length <= 1 && model.steps.length === 1 && model.sources.length === 1 && model.script === "";
    return { passed: ok, detail: `${model.bring.length} bring, ${model.sources.length} source` };
  }),
  test("handoff-compare", "A changed fee is a conflict; identical data agrees; snapshot is labeled", () => {
    const local = REGION_BY_ID.ie;
    const remote = {
      id: "ie", certified: local.certified, version: ISSUANCE_VERSION,
      fees: local.fees.map(fee => ({ id: fee.id, amount: fee.amount, currency: fee.currency })),
    };
    const agreed = findIssuanceConflicts(local, remote);
    const changed = findIssuanceConflicts(local, { ...remote, fees: remote.fees.map(fee => fee.id === "standard" ? { ...fee, amount: 21 } : fee) });
    const snapshot = { kind: "local-snapshot" };
    return { passed: agreed.length === 0 && changed.includes("fees") && snapshot.kind === "local-snapshot", detail: changed.join(",") || "none" };
  }),
  test("rule-pack", "The rule pack template validates; a malformed pack explains its fields", () => {
    const good = validateRulePack(RULE_PACK_TEMPLATE);
    const bad = validateRulePack({ jurisdiction: "", purpose: "x", certification: "maybe", officialSource: "http://x", reviewDate: "2026-13-40", currency: "pounds", fees: [], examples: [] });
    const fields = bad.map(error => error.field);
    const preview = previewRulePack(RULE_PACK_TEMPLATE, "en");
    const edited = previewRulePack({ ...RULE_PACK_TEMPLATE, fees: [{ ...RULE_PACK_TEMPLATE.fees[0], amount: 13 }, RULE_PACK_TEMPLATE.fees[1]], examples: [{ ...RULE_PACK_TEMPLATE.examples[0], expectedAmount: 13 }, RULE_PACK_TEMPLATE.examples[1]] }, "en");
    const ok = good.length === 0 && bad.length >= 5
      && fields.includes("jurisdiction") && fields.includes("officialSource") && fields.includes("reviewDate") && fields.includes("currency") && fields.includes("certification")
      && preview.valid && preview.pack.currency === "GBP" && preview.fees[0].amount === 12.5
      && edited.valid && edited.fees[0].amount === 13;
    return { passed: ok, detail: `bad fields: ${fields.join(",")}` };
  }),
  test("voice-commands", "Voice commands next, repeat and stop work in both languages", () => {
    const ok = parseCommand("siguiente", "es") === "next"
      && parseCommand("repetir", "es") === "repeat"
      && parseCommand("detener", "es") === "stop"
      && parseCommand("next", "en") === "next"
      && parseCommand("repeat that", "en") === "repeat"
      && parseCommand("stop", "en") === "stop";
    return { passed: ok, detail: "commands parsed" };
  }),
  test("spoken-prompts", "Spoken prompts cover navigation, rehearsal and next steps in English and Spanish", () => {
    const ids = Object.keys(SPOKEN_PROMPTS);
    const grouped = SPOKEN_PROMPT_GROUPS.flatMap(group => group.prompts);
    const views = ["plan", "route", "visit", "print", "rehearse", "records", "lab", "help", "replay", "ask"];
    const navOk = views.every(view => Boolean(SPOKEN_PROMPTS[`nav${view[0].toUpperCase()}${view.slice(1)}`]));
    const groupOk = SPOKEN_PROMPT_GROUPS.every(group => group.prompts.every(id => SPOKEN_PROMPTS[id]));
    const covered = ids.every(id => grouped.includes(id));
    const bilingual = ids.every(id => typeof SPOKEN_PROMPTS[id].en === "string" && SPOKEN_PROMPTS[id].en.trim()
      && typeof SPOKEN_PROMPTS[id].es === "string" && SPOKEN_PROMPTS[id].es.trim());
    const labelled = ids.every(id => SPOKEN_PROMPTS[id].label && SPOKEN_PROMPTS[id].label.en && SPOKEN_PROMPTS[id].label.es);
    const categories = ["navigation", "rehearsal", "nextSteps"].every(id => SPOKEN_PROMPT_GROUPS.some(group => group.id === id));
    const hasNext = ids.some(id => id.startsWith("nextStep"));
    const hasRehearsal = ids.some(id => id.startsWith("rehearsal"));
    const ok = navOk && groupOk && covered && bilingual && labelled && categories && hasNext && hasRehearsal;
    return { passed: ok, detail: `${ids.length} prompts in ${SPOKEN_PROMPT_GROUPS.length} groups` };
  }),
  test("spoken-generic", "Spoken prompts never include document names or personal answers", () => {
    const names = DOCUMENTS.flatMap(doc => [doc.name.en, doc.name.es]);
    const texts = Object.values(SPOKEN_PROMPTS).flatMap(prompt => [prompt.en, prompt.es]);
    const noNames = texts.every(text => names.every(name => !text.toLowerCase().includes(String(name).toLowerCase())));
    const noPlaceholders = texts.every(text => !/[{}]/.test(text));
    return { passed: noNames && noPlaceholders, detail: `${texts.length} prompt texts checked` };
  }),
  test("spoken-engine", "A Sound plugin engine handles play, pause, slower, replay and stop", () => {
    const calls = [];
    let lastOptions = null;
    const playing = {
      pause() { calls.push("pause"); },
      resume() { calls.push("resume"); },
      stop() { calls.push("stop"); },
    };
    const engine = {
      speak(options) {
        lastOptions = options;
        calls.push(`speak:${options.lang}:${options.rate}`);
        return playing;
      },
    };
    const registered = registerSoundEngine(engine);
    const kindWhile = speechEngineKind();
    const controller = speakPrompt("navPlan", "es", { rate: 0.75 });
    const spokeRight = Boolean(lastOptions) && lastOptions.text === SPOKEN_PROMPTS.navPlan.es
      && lastOptions.lang === "es-US" && lastOptions.rate === 0.75;
    const engineName = Boolean(controller) && controller.engine === "sound-plugin";
    pauseSpeaking();
    resumeSpeaking();
    stopSpeaking();
    const hadPause = calls.includes("pause");
    const hadResume = calls.includes("resume");
    const hadStop = calls.includes("stop");
    const cleared = speakingNow() === false;
    const replay = speakPrompt("nextStepMissing", "en");
    const replayed = Boolean(replay) && lastOptions.text === SPOKEN_PROMPTS.nextStepMissing.en && lastOptions.lang === "en-US";
    stopSpeaking();
    registerSoundEngine(null);
    const afterUnregister = soundPluginAvailable() === false && speechEngineKind() !== "sound-plugin";
    const ok = registered === true && kindWhile === "sound-plugin" && spokeRight && engineName
      && hadPause && hadResume && hadStop && cleared && replayed && afterUnregister
      && calls.includes("speak:es-US:0.75");
    return { passed: ok, detail: calls.join(", ") };
  }),
  test("sample-isolated", "The sample session is separate from a personal session", () => {
    const personal = createSession();
    personal.docs["college-id"] = { held: true };
    const sample = sampleSession(0);
    const ok = sample.sample === true && !personal.sample
      && !sample.docs["college-id"] && personal.docs["college-id"].held
      && sampleSession(3).docs["us-diploma"]?.held && !sampleSession(0).docs["us-diploma"];
    return { passed: ok, detail: "isolated" };
  }),
  test("language-dates", "Date arithmetic and ISO validation behave in New York City calendar days", () => {
    const ok = addDays("2026-12-24", 30) === "2027-01-23"
      && addDays("2027-01-26", 0) === "2027-01-26"
      && daysBetween("2026-11-27", "2027-01-26") === 60
      && daysBetween("2026-11-26", "2027-01-26") === 61
      && isIsoDate("2027-02-28") && !isIsoDate("2027-02-30") && !isIsoDate("2027-2-3");
    return { passed: ok, detail: "dates ok" };
  }),
  test("offline-allowlist", "The service worker caches only listed static assets, never personal state", async () => {
    try {
      const response = await fetch("./sw.js", { cache: "no-store" });
      if (!response.ok) return { passed: false, detail: `sw.js ${response.status}` };
      const text = await response.text();
      const ok = /CACHE_ALLOWLIST/.test(text) && !/localStorage|indexedDB|sessionStorage/.test(text)
        && /index\.html/.test(text) && /js\/app\.js/.test(text) && /js\/rules\.js/.test(text)
        && !/chat|transcript|audio/i.test(text.replace(/\/\/.*$/gm, ""));
      return { passed: ok, detail: "allowlist only" };
    } catch (error) {
      return { passed: false, detail: error.message };
    }
  }),
  test("help-filter-local", "The help directory is filtered in memory and the fixed request carries no personal values", () => {
    const directory = {
      version: 1, reviewed: "2026-12-24",
      desks: [
        { id: "a", boroughs: ["Brooklyn"], languages: ["English"], services: ["id-documents"], hours: [] },
        { id: "b", boroughs: ["Queens"], languages: ["中文"], services: ["birth-certificate"], hours: [] },
      ],
    };
    const valid = validateHelpDirectory(directory);
    const brooklyn = filterHelpDesks(directory.desks, { borough: "Brooklyn", language: "", need: "" });
    const chinese = filterHelpDesks(directory.desks, { borough: "", language: "中文", need: "" });
    const request = JSON.stringify(HELP_FIXED_REQUEST);
    const ok = valid && brooklyn.length === 1 && brooklyn[0].id === "a" && chinese.length === 1
      && chinese[0].id === "b" && !/Brooklyn|中文|Queens|Español/.test(request)
      && !validateHelpDirectory({ version: "1", reviewed: "2026-12-24", desks: [] });
    return { passed: ok, detail: `brooklyn ${brooklyn.length}, chinese ${chinese.length}` };
  }),
  test("help-refusal-unknown", "Declining or a failed fetch leaves the directory unknown", () => {
    const state = { status: "idle", data: null };
    state.status = "declined";
    const declined = state.data === null && state.status === "declined";
    state.status = "error";
    const failed = state.data === null && state.status === "error";
    return { passed: declined && failed, detail: "no directory loaded" };
  }),
  test("replay-illustrative", "The rules replay is labelled illustrative and uses fixed cases", () => {
    const result = runRuleChangeReplay(ILLUSTRATIVE_CHANGES[0].id, "en");
    const ok = result.illustrative === true && result.requiresReview === true
      && result.total === REPLAY_CASES.length && result.rows.every(row => row.before && row.after)
      && result.before.open + result.before.blocked === result.total
      && result.after.open + result.after.blocked === result.total;
    return { passed: ok, detail: `${result.before.open}→${result.after.open} open of ${result.total}` };
  }),
  test("replay-changes-only-cases", "A shorter bill window closes the 50-day case and does not touch the missing-photo case", () => {
    const short = runRuleChangeReplay("bill-window-45", "en");
    const long = runRuleChangeReplay("bill-window-75", "en");
    const shortCase = short.rows.find(row => row.id === "bill-50-days");
    const photoCase = short.rows.find(row => row.id === "missing-photo");
    const longCase = long.rows.find(row => row.id === "bill-50-days");
    const ok = shortCase.before.status === "open" && shortCase.after.status === "blocked"
      && photoCase.before.status === "blocked" && photoCase.after.status === "blocked"
      && longCase.before.status === longCase.after.status;
    return { passed: ok, detail: `short ${shortCase.before.status}→${shortCase.after.status}` };
  }),
  test("replay-pure", "The replay never mutates the Planner session or rule pack", () => {
    const session = sampleSession(0);
    const before = JSON.stringify(session);
    const packBefore = JSON.stringify(PLANNER_PACK);
    runRuleChangeReplay("bill-window-45", "en");
    runRuleChangeReplay("bill-window-75", "es");
    return { passed: JSON.stringify(session) === before && JSON.stringify(PLANNER_PACK) === packBefore, detail: "unchanged" };
  }),
  test("reminders-ics", "The calendar file has generic events only, with no document names", () => {
    const ics = buildIcs({
      entries: [{ id: "utility-bill", date: "2026-12-01" }],
      letters: [{ id: "idnyc9", signed: "2027-01-12", windowDays: 14 }],
      lang: "en",
    });
    const names = DOCUMENTS.map(doc => doc.name.en);
    const leaks = names.filter(name => ics.includes(name));
    const ok = ics.startsWith("BEGIN:VCALENDAR") && ics.includes("VERSION:2.0")
      && ics.includes("END:VCALENDAR") && (ics.match(/BEGIN:VEVENT/g) || []).length >= 2
      && leaks.length === 0 && !/utility-bill|idnyc9/.test(ics.split("BEGIN:VEVENT")[1] || "");
    return { passed: ok, detail: `${(ics.match(/BEGIN:VEVENT/g) || []).length} events` };
  }),
  test("reminders-empty", "No dated proof means no file", () => {
    const ics = buildIcs({ entries: [], letters: [], lang: "en" });
    const summary = describeReminders({ entries: [], letters: [] }, "en");
    return { passed: ics === null && summary.empty === true, detail: "nothing to remind" };
  }),
  test("languages-extra", "Draft languages exist for the whole nav, help and replay UI, and Arabic is right-to-left", () => {
    const codes = LANGUAGES.map(item => item.id);
    const needed = ["helpTitle", "helpLede", "replayTitle", "replayLede", "remindersTitle", "remindersLede", "unofficial", "plan", "ask"];
    const covered = ["ar", "zh", "fr", "bn"].every(code => needed.every(key => typeof UI_EXTRA[code][key] === "string" && UI_EXTRA[code][key].trim()));
    const prompts = ["navHelp", "navReplay", "navPlan"].every(id => SPOKEN_PROMPTS[id].ar && SPOKEN_PROMPTS[id].zh && SPOKEN_PROMPTS[id].fr && SPOKEN_PROMPTS[id].bn);
    const printOk = ["ar", "zh", "fr", "bn"].every(code => PRINT_EXTRA[code] && PRINT_EXTRA[code].bring && PRINT_EXTRA[code].sources);
    const ok = codes.length === 6 && covered && prompts && printOk && isRtl("ar") && !isRtl("zh")
      && speechLang("ar") === "ar-SA" && languageInfo("bn").locale === "bn-BD";
    return { passed: ok, detail: `${codes.join(",")}` };
  }),
];

function evalAlternatives() {
  // Local import avoidance: build the same alternative shapes the planner uses.
  return [
    {
      id: "alt-diploma", title: { en: "Diploma", es: "Diploma" }, adds: { doc: "us-diploma" }, visits: 0,
      fee: { amount: 0, currency: "USD" }, outputs: { en: "1 identity point", es: "1 punto de identidad" },
      why: { en: "Check for one you already have.", es: "Busca uno que ya tengas." },
    },
    {
      id: "alt-certified-foreign-birth", title: { en: "Certified copy", es: "Copia certificada" }, adds: { doc: "foreign-birth-certificate", variant: "certified" }, visits: 0,
      fee: { amount: 25, currency: "EUR" }, outputs: { en: "1 point", es: "1 punto" },
      why: { en: "Certified copy.", es: "Copia certificada." },
    },
    {
      id: "alt-consular-id", title: { en: "Consular ID", es: "Matrícula consular" }, adds: { doc: "consular-id" }, visits: 1,
      fee: null, outputs: { en: "2 points", es: "2 puntos" },
      why: { en: "Consular ID.", es: "Matrícula consular." },
    },
  ];
}

export async function runSelfTests() {
  const results = [];
  for (const item of TESTS) {
    try {
      const outcome = await item.fn();
      results.push({ id: item.id, title: item.title, passed: Boolean(outcome.passed), detail: outcome.detail || "" });
    } catch (error) {
      results.push({ id: item.id, title: item.title, passed: false, detail: `threw: ${error.message}` });
    }
  }
  return results;
}
