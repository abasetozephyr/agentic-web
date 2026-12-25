// Read-only tools for the Records Guide assistant. Published issuance data only.

import { ISSUANCE, ISSUANCE_REVIEWED, ISSUANCE_VERSION } from "./issuance.js";

const READ = { type: "object", properties: {}, additionalProperties: false };

class RecordsActions {
  static registerActions(actions) {
    actions.register(RecordsActions.issuanceRules());
    actions.register(RecordsActions.guideLinks());
  }

  static issuanceRules() {
    return {
      name: "get_issuance_rules",
      description: "Read the published certificate issuance data for New York City, the Republic of Ireland, England and Wales, Scotland and Northern Ireland: fees in each issuer's own currency, what is certified, postage, dispatch and delivery notes, the €5 uncertified research copy warning, and the review date and version. Changes nothing. Call it before answering any question about issuance costs or certification.",
      effect: "read",
      inputSchema: READ,
      execute: RecordsActions.getIssuanceRules,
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
        coveredByEnglandWales: region.coveredByEnglandWales,
        fees: (region.fees || []).map(fee => ({
          id: fee.id, label: fee.label.en, amount: fee.amount, currency: fee.currency,
          certified: fee.certified, optional: fee.optional === true,
          breakdown: fee.breakdown.en, dispatch: fee.dispatch ? fee.dispatch.en : undefined, note: fee.note ? fee.note.en : undefined,
        })),
        postage: Array.isArray(region.postage)
          ? region.postage.map(item => ({ destination: item.destination.en, amount: item.amount, currency: item.currency }))
          : (region.postage ? region.postage.en : undefined),
        standardRoute: region.standardRoute ? {
          label: region.standardRoute.label.en, amount: region.standardRoute.amount, currency: region.standardRoute.currency,
          breakdown: region.standardRoute.breakdown.en, note: region.standardRoute.note.en,
        } : undefined,
        dispatch: region.dispatch ? region.dispatch.en : undefined,
        delivery: region.delivery ? region.delivery.en : undefined,
        acceptance: region.acceptance ? region.acceptance.note.en : undefined,
        official: region.official.url,
      })),
    };
  }

  static guideLinks() {
    return {
      name: "get_guide_links",
      description: "Read the links to the official issuance services and the companion First Step Planner and Community Desk sites. Changes nothing. Call it when the visitor asks where to read more or which site to open.",
      effect: "read",
      inputSchema: READ,
      execute: RecordsActions.getGuideLinks,
    };
  }

  static getGuideLinks() {
    return {
      official: Object.fromEntries(ISSUANCE.regions.map(region => [region.id, { url: region.official.url, label: region.official.label.en }])),
      planner: "../first_step/",
      communityDesk: "../first_step_desk/",
      note: "Issuance only. The Planner keeps IDNYC acceptance rules. This site orders nothing and marks nothing received.",
    };
  }
}

export const registerActions = RecordsActions.registerActions;
