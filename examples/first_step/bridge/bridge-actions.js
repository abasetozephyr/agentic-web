// The Planner shares only its public links read with other agent sites. It
// never shares visitor selections, visit dates or any personal data.

class PlannerBridgeActions {
  static CALLERS = ["*"];

  static registerActions(actions) {
    actions.register(PlannerBridgeActions.guideLinksAction());
  }

  static guideLinksAction() {
    return {
      name: "get_guide_links",
      description: "Read links to official First Step sources and the companion Records Guide and Community Desk sites. Public information only. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: PlannerBridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: PlannerBridgeActions.guideLinks,
    };
  }

  static async guideLinks() {
    return {
      sources: {
        idnycCalculator: "https://www.nyc.gov/site/idnyc/card/documentation.page",
        nyc311Idnyc: "https://portal.311.nyc.gov/article/?kanumber=KA-03110",
        idnycLocations: "https://www.nyc.gov/site/idnyc/card/locations.page",
        nycHealthOrdering: "https://www.nyc.gov/site/doh/services/birth-death-records-ordering.page",
        nycHealthFees: "https://www.nyc.gov/site/doh/services/birth-death-records-fees.page",
        hseIreland: "https://www2.hse.ie/services/births-deaths-and-marriages/order/birth-certificate/",
        groEnglandWales: "https://www.gov.uk/order-copy-birth-death-marriage-certificate",
      },
      recordsGuide: "../first_step_records/",
      communityDesk: "../first_step_desk/",
      reviewed: "2026-12-24",
    };
  }
}

export const registerActions = PlannerBridgeActions.registerActions;
