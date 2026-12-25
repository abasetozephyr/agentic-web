// Reads the Records Guide shares with other agent sites. Issuance data is
// public reviewed data, so every site may read it.

import { ISSUANCE, ISSUANCE_REVIEWED, ISSUANCE_VERSION } from "../issuance.js";

class RecordsBridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(RecordsBridgeActions.issuanceRulesAction());
    actions.register(RecordsBridgeActions.guideLinksAction());
  }

  static issuanceRulesAction() {
    return {
      name: "get_issuance_rules",
      description: "Read the published certificate issuance data for NYC, Ireland, England and Wales, Scotland and Northern Ireland: fees in the issuer's own currency, certification, postage, dispatch and delivery notes, version and review date. Public information only. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: RecordsBridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: RecordsBridgeActions.issuanceRules,
    };
  }

  static async issuanceRules() {
    return {
      version: ISSUANCE_VERSION,
      reviewed: ISSUANCE_REVIEWED,
      regions: ISSUANCE.regions.map(region => ({
        id: region.id,
        name: region.name.en,
        issuer: region.issuer.en,
        certified: region.certified,
        coveredByEnglandWales: region.coveredByEnglandWales,
        fees: (region.fees || []).map(fee => ({ id: fee.id, label: fee.label.en, amount: fee.amount, currency: fee.currency, certified: fee.certified, optional: fee.optional === true })),
        standardRoute: region.standardRoute ? { amount: region.standardRoute.amount, currency: region.standardRoute.currency, label: region.standardRoute.label.en } : undefined,
        official: region.official.url,
      })),
      note: "Issuance only. No applicant data is stored here.",
    };
  }

  static guideLinksAction() {
    return {
      name: "get_guide_links",
      description: "Read links to the official issuance services and the companion First Step Planner. Public information only. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: RecordsBridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: RecordsBridgeActions.guideLinks,
    };
  }

  static async guideLinks() {
    return {
      official: Object.fromEntries(ISSUANCE.regions.map(region => [region.id, region.official.url])),
      planner: "../first_step/",
      reviewed: ISSUANCE_REVIEWED,
      version: ISSUANCE_VERSION,
    };
  }
}

export const registerActions = RecordsBridgeActions.registerActions;
