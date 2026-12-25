// Reads the fictional Community Desk shares with other agent sites. Everything
// returned is the public fictional sample; no applicant data exists here.

import { DESK_BASELINE, LETTER_SERVICES } from "../desk-data.js";

class DeskBridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(DeskBridgeActions.scheduleAction());
    actions.register(DeskBridgeActions.lettersAction());
  }

  static scheduleAction() {
    return {
      name: "get_desk_schedule",
      description: "Read the fictional Community Desk sample schedule and its version. Public fictional data only. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: DeskBridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: DeskBridgeActions.schedule,
    };
  }

  static async schedule() {
    return {
      fictional: true,
      version: DESK_BASELINE.version,
      reviewed: DESK_BASELINE.reviewed,
      services: DESK_BASELINE.services,
      sessions: DESK_BASELINE.sessions.map(session => ({ ...session })),
    };
  }

  static lettersAction() {
    return {
      name: "get_letter_services",
      description: "Read the fictional Community Desk letter services and their submission windows. Public fictional data only. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: DeskBridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: DeskBridgeActions.letters,
    };
  }

  static async letters() {
    return { fictional: true, letters: LETTER_SERVICES.map(letter => ({ ...letter })) };
  }
}

export const registerActions = DeskBridgeActions.registerActions;
