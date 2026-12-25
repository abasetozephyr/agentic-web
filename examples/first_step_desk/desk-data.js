// Fictional Community Desk sample data. Every session, room and letter service
// here is fictional and lives only in memory. No applicant data is handled.

export const DESK_BASELINE = {
  fictional: true,
  version: 1,
  reviewed: "2026-12-24",
  name: "Sample Community Desk",
  note: "Fictional sample. This desk, its rooms and its signing sessions do not exist. Dates are for the demo only.",
  services: ["idnyc8", "idnyc9"],
  sessions: [
    { id: "sess-2026-12-24", date: "2026-12-24", start: "10:00", end: "12:00", room: "Room A", services: ["idnyc8", "idnyc9"], slots: 6 },
    { id: "sess-2027-01-08", date: "2027-01-08", start: "10:00", end: "12:00", room: "Room A", services: ["idnyc8", "idnyc9"], slots: 5 },
    { id: "sess-2027-02-09", date: "2027-02-09", start: "14:00", end: "16:00", room: "Room A", services: ["idnyc8", "idnyc9"], slots: 8 },
  ],
};

export const DEMO_CHANGE = {
  type: "first_step.change_request/v1",
  changeId: "add-2027-01-19",
  expectedVersion: 1,
  change: {
    kind: "add-session",
    session: {
      id: "sess-2027-01-19",
      date: "2027-01-19",
      start: "10:00",
      end: "12:00",
      room: "Room B",
      services: ["idnyc8", "idnyc9"],
      slots: 4,
    },
  },
};

export function cloneSchedule(schedule) {
  return JSON.parse(JSON.stringify(schedule));
}

export function applyScheduleChange(schedule, request) {
  if (!request || request.type !== "first_step.change_request/v1") {
    return { ok: false, reason: "bad-request" };
  }
  if (request.expectedVersion !== schedule.version) {
    return { ok: false, reason: "stale", currentVersion: schedule.version, expectedVersion: request.expectedVersion };
  }
  const change = request.change || {};
  if (change.kind !== "add-session" || !change.session || typeof change.session.date !== "string") {
    return { ok: false, reason: "bad-change" };
  }
  if (schedule.sessions.some(item => item.id === change.session.id || item.date === change.session.date)) {
    return { ok: false, reason: "already-exists" };
  }
  const next = cloneSchedule(schedule);
  next.version = schedule.version + 1;
  next.sessions.push(JSON.parse(JSON.stringify(change.session)));
  next.sessions.sort((a, b) => a.date.localeCompare(b.date));
  next.changedBy = request.changeId;
  return { ok: true, schedule: next };
}

export const LETTER_SERVICES = [
  {
    id: "idnyc8",
    title: "IDNYC-8: letter to omit the address",
    body: "For people without a stable residence. The letter confirms at least 15 days living in New York City. It must be submitted at an IDNYC Enrollment Center within 30 days of the signature date. No address appears on the card.",
    windowDays: 30,
  },
  {
    id: "idnyc9",
    title: "IDNYC-9: care-of letter for mail",
    body: "For organizations that receive City funding and serve homeless individuals. It affirms 60 days of services and permission to receive mail in care of the organization. It must be submitted within 14 days of the signature date. The card shows the care-of address.",
    windowDays: 14,
  },
];


// Fictional public help directory shared with the Planner after its consent
// card. Every entry is fictional; no organization, address or phone is real.
export const HELP_DIRECTORY = {
  fictional: true,
  version: 1,
  reviewed: "2026-12-24",
  note: "Fictional sample help directory. None of these are real organizations, addresses, phone numbers or referrals.",
  desks: [
    {
      id: "sample-harborview-aid",
      name: "Harborview Aid Desk (sample)",
      boroughs: ["Brooklyn"],
      languages: ["English", "Español"],
      services: ["id-documents", "birth-certificate", "appointment-help"],
      hours: [
        { day: "Tuesday", from: "10:00", to: "14:00" },
        { day: "Thursday", from: "16:00", to: "19:00" },
      ],
      note: "Fictional sample entry.",
    },
    {
      id: "sample-lantern-clinic",
      name: "Lantern Clinic Support Desk (sample)",
      boroughs: ["Manhattan"],
      languages: ["English", "Español", "Français"],
      services: ["id-documents", "language-support"],
      hours: [
        { day: "Monday", from: "09:00", to: "12:00" },
        { day: "Wednesday", from: "13:00", to: "17:00" },
      ],
      note: "Fictional sample entry.",
    },
    {
      id: "sample-southbank-library",
      name: "Southbank Library Help Point (sample)",
      boroughs: ["Queens"],
      languages: ["English", "Español", "中文", "বাংলা"],
      services: ["birth-certificate", "appointment-help", "language-support"],
      hours: [
        { day: "Friday", from: "11:00", to: "15:00" },
        { day: "Saturday", from: "10:00", to: "13:00" },
      ],
      note: "Fictional sample entry.",
    },
    {
      id: "sample-northline",
      name: "Northline Community Desk (sample)",
      boroughs: ["Bronx"],
      languages: ["English", "العربية"],
      services: ["id-documents", "birth-certificate"],
      hours: [
        { day: "Wednesday", from: "09:00", to: "12:00" },
      ],
      note: "Fictional sample entry.",
    },
    {
      id: "sample-bay-street",
      name: "Bay Street Help Desk (sample)",
      boroughs: ["Staten Island"],
      languages: ["English", "Italiano"],
      services: ["appointment-help"],
      hours: [
        { day: "Thursday", from: "10:00", to: "13:00" },
      ],
      note: "Fictional sample entry.",
    },
  ],
};
