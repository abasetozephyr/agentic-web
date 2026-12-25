// Read-only tools for the Community Desk assistant. Fictional public data only.

import { DESK_BASELINE, LETTER_SERVICES } from "./desk-data.js";

const READ = { type: "object", properties: {}, additionalProperties: false };

class DeskActions {
  static registerActions(actions) {
    actions.register(DeskActions.schedule());
    actions.register(DeskActions.letters());
    actions.register(DeskActions.links());
  }

  static schedule() {
    return {
      name: "get_desk_schedule",
      description: "Read the fictional Community Desk sample schedule: each signing session's date, time, room, services and sample slots, plus the schedule version and the clear fictional label. Changes nothing. Call it before answering any question about signing sessions or dates.",
      effect: "read",
      inputSchema: READ,
      execute: DeskActions.getSchedule,
    };
  }

  static getSchedule() {
    return {
      fictional: true,
      version: DESK_BASELINE.version,
      reviewed: DESK_BASELINE.reviewed,
      name: DESK_BASELINE.name,
      note: DESK_BASELINE.note,
      services: DESK_BASELINE.services,
      sessions: DESK_BASELINE.sessions.map(session => ({ ...session })),
      changeNote: "A demo schedule change can only be made by the Planner opening this Desk's own confirmation window. This assistant cannot change the schedule.",
    };
  }

  static letters() {
    return {
      name: "get_letter_services",
      description: "Read the fictional Community Desk letter services: the IDNYC-8 omit-address letter with its 30-day submission window and the IDNYC-9 care-of letter with its 14-day window and care-of address. Changes nothing. Call it before answering any question about the letters.",
      effect: "read",
      inputSchema: READ,
      execute: DeskActions.getLetters,
    };
  }

  static getLetters() {
    return {
      fictional: true,
      letters: LETTER_SERVICES.map(letter => ({ ...letter })),
      note: "These are fictional sample services. The desk issues nothing and books nothing.",
    };
  }

  static links() {
    return {
      name: "get_guide_links",
      description: "Read links to the companion First Step Planner, the Records Guide and the official IDNYC pages. Changes nothing. Call it when the visitor asks where to read more.",
      effect: "read",
      inputSchema: READ,
      execute: DeskActions.getLinks,
    };
  }

  static getLinks() {
    return {
      planner: "../first_step/",
      recordsGuide: "../first_step_records/",
      idnycMaterials: "https://www.nyc.gov/site/idnyc/card/application-materials.page",
      reviewed: DESK_BASELINE.reviewed,
    };
  }
}

export const registerActions = DeskActions.registerActions;
