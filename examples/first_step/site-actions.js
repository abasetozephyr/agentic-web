// Read-only tools for the Planner assistant. Every tool returns published rule
// data only: no form selections, no visit dates, no personal details.

import { PLANNER_PACK, DOCUMENTS, ALTERNATIVES, ADDRESS_ROUTES, ENROLLMENT_CENTERS, BIRTH_CERT, REVIEWED, SOURCES } from "./js/rules.js";
import { ISSUANCE, ISSUANCE_REVIEWED, ISSUANCE_VERSION } from "./js/issuance.js";
import { SITES, DESK_FIXED_REQUEST, RECORDS_FIXED_REQUEST } from "./js/sites.js";

const READ = { type: "object", properties: {}, additionalProperties: false };

class PlannerActions {
  static registerActions(actions) {
    actions.register(PlannerActions.idnycRules());
    actions.register(PlannerActions.issuanceRules());
    actions.register(PlannerActions.visitLocations());
    actions.register(PlannerActions.guideLinks());
  }

  static idnycRules() {
    return {
      name: "get_idnyc_rules",
      description: "Read the published IDNYC document rules: the point requirements, every reviewed document with its points, photo and date-of-birth flags, the expiry and 60-day validity rules, the reviewed alternatives, the IDNYC-8 and IDNYC-9 address-letter rules, and the review date and sources. Changes nothing. Call it before answering any question about IDNYC documents, points or eligibility.",
      effect: "read",
      inputSchema: READ,
      execute: PlannerActions.getIdnycRules,
    };
  }

  static getIdnycRules() {
    return {
      pack: PLANNER_PACK,
      reviewed: REVIEWED,
      documents: DOCUMENTS.map(doc => ({
        id: doc.id,
        name: doc.name.en,
        detail: doc.detail.en,
        identity: doc.identity,
        residency: doc.residency,
        photo: doc.photo,
        dob: doc.dob,
        validity: doc.validity,
        variants: doc.variants ? doc.variants.map(variant => ({ id: variant.id, label: variant.label.en, accepted: variant.accepted !== false })) : undefined,
        date: doc.date ? doc.date.label.en : undefined,
        source: doc.source.url,
      })),
      alternatives: ALTERNATIVES.map(item => ({
        id: item.id,
        title: item.title.en,
        visits: item.visits,
        fee: item.fee,
        prerequisites: item.prerequisites.en,
        outputs: item.outputs.en,
        validity: item.validity.en,
        why: item.why.en,
        source: item.source.url,
      })),
      addressRoutes: Object.values(ADDRESS_ROUTES).filter(route => route.id !== "none").map(route => ({
        id: route.id,
        title: route.title.en,
        windowDays: route.windowDays,
        minDaysInCity: route.minDaysInCity,
        minServiceDays: route.minServiceDays,
        limitations: route.limitations.en,
        noIdentity: route.noIdentity.en,
        source: route.source.url,
      })),
      sources: Object.fromEntries(Object.entries(SOURCES).map(([key, source]) => [key, source.url])),
    };
  }

  static issuanceRules() {
    return {
      name: "get_issuance_rules",
      description: "Read the published certificate issuance data: NYC Health fees and payment rules, NYC birth certificate eligibility and Category 1 and Category 2 document rules, and the Ireland, England and Wales, Scotland and Northern Ireland issuance fees in their own currencies with dispatch and delivery notes. Changes nothing. Call it before answering any question about birth certificate costs, fees or issuance.",
      effect: "read",
      inputSchema: READ,
      execute: PlannerActions.getIssuanceRules,
    };
  }

  static getIssuanceRules() {
    return {
      version: ISSUANCE_VERSION,
      reviewed: ISSUANCE_REVIEWED,
      regions: ISSUANCE.regions.map(region => ({
        id: region.id,
        name: region.name.en,
        issuer: region.issuer.en,
        certified: region.certified,
        fees: (region.fees || []).map(fee => ({ id: fee.id, label: fee.label.en, amount: fee.amount, currency: fee.currency, dispatch: fee.dispatch ? fee.dispatch.en : undefined, note: fee.note ? fee.note.en : undefined })),
        postage: region.postage ? (typeof region.postage === "string" ? region.postage : region.postage.en) : (region.postage === "" ? "" : undefined),
        standardRoute: region.standardRoute ? { label: region.standardRoute.label.en, amount: region.standardRoute.amount, currency: region.standardRoute.currency, breakdown: region.standardRoute.breakdown.en, note: region.standardRoute.note.en } : undefined,
        dispatch: region.dispatch ? region.dispatch.en : undefined,
        delivery: region.delivery ? region.delivery.en : undefined,
        acceptance: region.acceptance ? region.acceptance.note.en : undefined,
        official: region.official.url,
      })),
      birthCertificate: {
        fees: BIRTH_CERT.fees,
        eligibility: BIRTH_CERT.eligibility.en,
        category1: BIRTH_CERT.category1.detail.en,
        category2: BIRTH_CERT.category2.detail.en,
        lookup: BIRTH_CERT.lookup.detail.en,
        inPerson: BIRTH_CERT.inPerson,
        mail: BIRTH_CERT.mailRoute,
        online: BIRTH_CERT.onlineRoute,
      },
    };
  }

  static visitLocations() {
    return {
      name: "get_visit_locations",
      description: "Read the published IDNYC enrollment center list: borough, address, hours, published walk-in day and known closures, the appointment release note, and the separate NYC Health Vital Records office facts. Changes nothing. Call it before answering any question about IDNYC locations, hours, walk-in days or closures.",
      effect: "read",
      inputSchema: READ,
      execute: PlannerActions.getVisitLocations,
    };
  }

  static getVisitLocations() {
    return {
      reviewed: REVIEWED,
      centers: ENROLLMENT_CENTERS.map(center => ({
        name: center.name,
        borough: center.borough,
        address: center.address,
        hours: center.hours,
        walkInWeekday: center.walkIn,
        closures: center.closures,
      })),
      appointmentNote: "New IDNYC appointments are released each Friday for the following Monday to Friday. Walk-ins are first come, first served at the listed centers on the listed days. A proposed date is never a booking.",
      allCenterClosures: [
        { date: "2026-12-25", label: "Christmas Day" },
        { date: "2027-01-01", label: "New Year's Day" },
      ],
      nycHealthOffice: "Office of Vital Records, 125 Worth Street (use the 45 Lafayette Street entrance), Monday to Friday 9:00am to 3:30pm. In-person orders need their own appointment, separate from IDNYC.",
      sources: { locations: SOURCES.locations.url, appointment: SOURCES.appointment.url, dohAppointment: SOURCES.dohAppointment.url },
    };
  }

  static guideLinks() {
    return {
      name: "get_guide_links",
      description: "Read the links to the official sources and the companion First Step sites: the standalone Records Guide and the fictional Community Desk. Changes nothing. Call it when the visitor asks where to read more or which site to open.",
      effect: "read",
      inputSchema: READ,
      execute: PlannerActions.getGuideLinks,
    };
  }

  static getGuideLinks() {
    return {
      official: Object.fromEntries(Object.entries(SOURCES).map(([key, source]) => [key, { url: source.url, label: source.label.en }])),
      recordsGuide: { url: SITES.records, note: "Standalone Records Guide site and assistant. Issuance only." },
      communityDesk: { url: SITES.desk, note: "Fictional Community Desk sample site with signing sessions." },
      fixedRequests: { records: RECORDS_FIXED_REQUEST, desk: DESK_FIXED_REQUEST },
    };
  }
}

export const registerActions = PlannerActions.registerActions;
