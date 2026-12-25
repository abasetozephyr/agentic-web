// Reviewed public rules for First Step Global. No personal data lives here.
// Values were checked against the official pages named in each source entry on
// the review date below. This is an unofficial guide: the agency makes the
// final decision.

export const REVIEWED = "2026-12-24";

export const SOURCES = {
  calculator: {
    url: "https://www.nyc.gov/site/idnyc/card/documentation.page",
    label: { en: "IDNYC Document Calculator", es: "Calculadora de documentos de IDNYC" },
  },
  guide: {
    url: "https://www.nyc.gov/assets/idnyc/downloads/pdf/idnyc_document_guide.pdf",
    label: { en: "IDNYC Applicant Document Guide (Rev. 07/2025)", es: "Guía de documentos de IDNYC (Rev. 07/2025)" },
  },
  k311: {
    url: "https://portal.311.nyc.gov/article/?kanumber=KA-03110",
    label: { en: "NYC311: IDNYC documents", es: "NYC311: documentos para IDNYC" },
  },
  locations: {
    url: "https://www.nyc.gov/site/idnyc/card/locations.page",
    label: { en: "IDNYC Enrollment Center locations", es: "Ubicaciones de los centros de IDNYC" },
  },
  materials: {
    url: "https://www.nyc.gov/site/idnyc/card/application-materials.page",
    label: { en: "IDNYC application materials (IDNYC-8, IDNYC-9)", es: "Materiales de solicitud de IDNYC (IDNYC-8, IDNYC-9)" },
  },
  appointment: {
    url: "https://a069-idnyconlineportal.nyc.gov/IOPWeb/#/appointment",
    label: { en: "IDNYC appointment portal", es: "Portal de citas de IDNYC" },
  },
  dohOrdering: {
    url: "https://www.nyc.gov/site/doh/services/birth-death-records-ordering.page",
    label: { en: "NYC Health: How to order birth records", es: "NYC Health: cómo pedir actas de nacimiento" },
  },
  dohFees: {
    url: "https://www.nyc.gov/site/doh/services/birth-death-records-fees.page",
    label: { en: "NYC Health: birth record fees and payment", es: "NYC Health: tarifas y pagos de actas de nacimiento" },
  },
  doh311: {
    url: "https://portal.311.nyc.gov/article/?kanumber=KA-01012",
    label: { en: "NYC311: Birth certificate order", es: "NYC311: pedido de acta de nacimiento" },
  },
  dohAppointment: {
    url: "https://wb-nycdohmh.qmatic.cloud/qmaticwebbooking/#/",
    label: { en: "NYC Health appointment booking", es: "Cita de NYC Health" },
  },
  vitalchek: {
    url: "https://www.vitalchek.com/birth-certificates/new-york/new-york-city-dept-of-health-and-mental-hygiene",
    label: { en: "VitalChek (only authorized online vendor)", es: "VitalChek (único proveedor en línea autorizado)" },
  },
};

export const PLANNER_PACK = {
  id: "idnyc",
  version: "idnyc-2026.12.24",
  jurisdiction: "New York City",
  purpose: "First IDNYC card, adult applying on their own",
  reviewed: REVIEWED,
  source: SOURCES.calculator.url,
  format: {
    en: "Bring originals or copies certified by the issuing agency. Expired documents count only where the guide says so.",
    es: "Lleva originales o copias certificadas por la agencia emisora. Los documentos vencidos cuentan solo donde la guía lo indica.",
  },
  required: { identity: 3, residency: 1, total: 4, photo: true, dob: true },
  requirements: [
    {
      key: "identity",
      unit: { en: "identity points", es: "puntos de identidad" },
      why: {
        en: "IDNYC needs at least 3 identity points. One document can carry 1 to 3 points, and points are added only once per document.",
        es: "IDNYC necesita al menos 3 puntos de identidad. Un documento puede valer de 1 a 3 puntos y cada documento suma una sola vez.",
      },
      source: SOURCES.k311,
    },
    {
      key: "residency",
      unit: { en: "residency points", es: "puntos de residencia" },
      why: {
        en: "IDNYC needs at least 1 point proving you live in New York City.",
        es: "IDNYC necesita al menos 1 punto que demuestre que vives en la ciudad de Nueva York.",
      },
      source: SOURCES.calculator,
    },
    {
      key: "photo",
      unit: { en: "photo", es: "foto" },
      why: {
        en: "At least one document must include your photo unless a caretaker applies with you.",
        es: "Al menos un documento debe incluir tu foto, salvo que un cuidador solicite contigo.",
      },
      source: SOURCES.guide,
    },
    {
      key: "dob",
      unit: { en: "date of birth", es: "fecha de nacimiento" },
      why: {
        en: "At least one document must include your date of birth.",
        es: "Al menos un documento debe incluir tu fecha de nacimiento.",
      },
      source: SOURCES.guide,
    },
  ],
};

// Each document describes the exact version named, not every document of the
// same type. `date` tells the page which date field to ask for.
export const DOCUMENTS = [
  {
    id: "nys-dmv",
    group: "both",
    name: { en: "NYS DMV license or non-driver ID", es: "Licencia o identificación del DMV de NYS" },
    detail: { en: "Current NYC address. Four-point document: identity and residency.", es: "Con dirección actual en NYC. Documento de 4 puntos: identidad y residencia." },
    identity: 3, residency: 1, photo: true, dob: true,
    validity: { type: "current" },
    source: SOURCES.guide,
  },
  {
    id: "us-passport",
    group: "identity",
    name: { en: "U.S. passport or passport card", es: "Pasaporte o tarjeta de pasaporte de EE. UU." },
    detail: { en: "Current and unexpired.", es: "Vigente y sin vencer." },
    identity: 3, residency: 0, photo: true, dob: true,
    validity: { type: "current" },
    source: SOURCES.guide,
  },
  {
    id: "foreign-passport",
    group: "identity",
    name: { en: "Foreign passport (machine readable)", es: "Pasaporte extranjero (legible por máquina)" },
    detail: { en: "Current and unexpired.", es: "Vigente y sin vencer." },
    identity: 3, residency: 0, photo: true, dob: true,
    validity: { type: "current" },
    source: SOURCES.guide,
  },
  {
    id: "expired-foreign-passport",
    group: "identity",
    name: { en: "Expired foreign passport (machine readable, up to 3 years expired)", es: "Pasaporte extranjero vencido (legible por máquina, hasta 3 años vencido)" },
    detail: { en: "Two identity points and it satisfies the photo requirement. Enter the expiry date.", es: "Dos puntos de identidad y cumple el requisito de foto. Escribe la fecha de vencimiento." },
    identity: 2, residency: 0, photo: true, dob: true,
    date: { key: "expiry", kind: "expiry", label: { en: "Expiry date", es: "Fecha de vencimiento" } },
    validity: { type: "expired-within-years", years: 3 },
    source: SOURCES.k311,
  },
  {
    id: "expired-us-passport",
    group: "identity",
    name: { en: "Expired U.S. passport or passport card (up to 3 years expired)", es: "Pasaporte o tarjeta de pasaporte de EE. UU. vencido (hasta 3 años)" },
    detail: { en: "Must be machine readable. Enter the expiry date.", es: "Debe ser legible por máquina. Escribe la fecha de vencimiento." },
    identity: 2, residency: 0, photo: true, dob: true,
    date: { key: "expiry", kind: "expiry", label: { en: "Expiry date", es: "Fecha de vencimiento" } },
    validity: { type: "expired-within-years", years: 3 },
    source: SOURCES.guide,
  },
  {
    id: "us-birth-certificate",
    group: "identity",
    name: { en: "U.S. birth certificate", es: "Acta de nacimiento de EE. UU." },
    detail: { en: "Certified copy issued by a U.S. vital records office.", es: "Copia certificada emitida por una oficina de registros vitales de EE. UU." },
    identity: 2, residency: 0, photo: false, dob: true,
    validity: { type: "current" },
    source: SOURCES.guide,
  },
  {
    id: "foreign-birth-certificate",
    group: "identity",
    name: { en: "Foreign birth certificate", es: "Acta de nacimiento extranjera" },
    detail: { en: "Original or certified copy. An uncertified research copy does not meet IDNYC's certified-copy rule.", es: "Original o copia certificada. Una copia de investigación sin certificar no cumple la regla de copia certificada de IDNYC." },
    identity: 1, residency: 0, photo: false, dob: true,
    variants: [
      { id: "certified", label: { en: "Certified copy", es: "Copia certificada" }, identity: 1, dob: true, accepted: true },
      { id: "research", label: { en: "Uncertified research copy", es: "Copia de investigación sin certificar" }, identity: 0, dob: false, accepted: false,
        why: {
          en: "IDNYC accepts only originals or copies certified by the issuing agency. The research copy is uncertified, so it earns no points and does not prove date of birth.",
          es: "IDNYC acepta solo originales o copias certificadas por la agencia emisora. La copia de investigación no está certificada, así que no suma puntos ni prueba la fecha de nacimiento.",
        } },
    ],
    validity: { type: "current" },
    source: SOURCES.guide,
  },
  {
    id: "college-id",
    group: "identity",
    name: { en: "College photo ID (no date of birth)", es: "Identificación universitaria con foto (sin fecha de nacimiento)" },
    detail: { en: "Current student ID from a college or university, without a date of birth.", es: "Identificación estudiantil vigente de una universidad o colegio, sin fecha de nacimiento." },
    identity: 1, residency: 0, photo: true, dob: false,
    validity: { type: "current" },
    source: SOURCES.guide,
  },
  {
    id: "college-id-dob",
    group: "identity",
    name: { en: "College photo ID with date of birth", es: "Identificación universitaria con foto y fecha de nacimiento" },
    detail: { en: "Educational institution ID card that shows your date of birth.", es: "Identificación de una institución educativa que muestra tu fecha de nacimiento." },
    identity: 1, residency: 0, photo: true, dob: true,
    validity: { type: "current" },
    source: SOURCES.guide,
  },
  {
    id: "us-diploma",
    group: "identity",
    name: { en: "U.S. diploma or high school equivalency", es: "Diploma de EE. UU. o equivalencia de secundaria" },
    detail: { en: "Diploma from a U.S. high school, high school equivalency program, or U.S. college or university. Check for one you already have before paying for another document.", es: "Diploma de secundaria de EE. UU., programa de equivalencia o universidad de EE. UU. Busca uno que ya tengas antes de pagar por otro documento." },
    identity: 1, residency: 0, photo: false, dob: false,
    validity: { type: "current" },
    source: SOURCES.guide,
  },
  {
    id: "us-transcript",
    group: "identity",
    name: { en: "U.S. school transcript", es: "Expediente escolar de EE. UU." },
    detail: { en: "Transcript from a U.S. high school or post-secondary school.", es: "Expediente de secundaria o de educación superior de EE. UU." },
    identity: 1, residency: 0, photo: false, dob: false,
    validity: { type: "current" },
    source: SOURCES.guide,
  },
  {
    id: "consular-id",
    group: "identity",
    name: { en: "Consular ID card", es: "Matrícula consular" },
    detail: { en: "Two identity points.", es: "Dos puntos de identidad." },
    identity: 2, residency: 0, photo: true, dob: true,
    validity: { type: "current" },
    source: SOURCES.guide,
  },
  {
    id: "foreign-drivers-license",
    group: "identity",
    name: { en: "Foreign driver license (machine readable)", es: "Licencia de conducir extranjera (legible por máquina)" },
    detail: { en: "Two identity points.", es: "Dos puntos de identidad." },
    identity: 2, residency: 0, photo: true, dob: true,
    validity: { type: "current" },
    source: SOURCES.guide,
  },
  {
    id: "utility-bill",
    group: "residency",
    name: { en: "Utility, phone or cable bill", es: "Factura de servicios, teléfono o cable" },
    detail: { en: "Shows your name and current NYC address. Must be dated within 60 days of your visit.", es: "Muestra tu nombre y dirección actual en NYC. Debe estar fechada dentro de 60 días de tu visita." },
    identity: 0, residency: 1, photo: false, dob: false,
    date: { key: "statement", kind: "statement", label: { en: "Statement date", es: "Fecha de la factura" } },
    validity: { type: "statement-days", days: 60 },
    source: SOURCES.guide,
  },
  {
    id: "bank-statement",
    group: "residency",
    name: { en: "Bank or credit card statement", es: "Estado de cuenta bancario o de tarjeta" },
    detail: { en: "Must include an account or customer ID number, dated within 60 days.", es: "Debe incluir un número de cuenta o de cliente, fechado dentro de 60 días." },
    identity: 0, residency: 1, photo: false, dob: false,
    date: { key: "statement", kind: "statement", label: { en: "Statement date", es: "Fecha del estado de cuenta" } },
    validity: { type: "statement-days", days: 60 },
    source: SOURCES.guide,
  },
  {
    id: "pay-stub",
    group: "residency",
    name: { en: "Employment pay stub", es: "Talón de pago de empleo" },
    detail: { en: "Dated within 60 days.", es: "Fechado dentro de 60 días." },
    identity: 0, residency: 1, photo: false, dob: false,
    date: { key: "statement", kind: "statement", label: { en: "Pay date", es: "Fecha de pago" } },
    validity: { type: "statement-days", days: 60 },
    source: SOURCES.guide,
  },
  {
    id: "lease",
    group: "residency",
    name: { en: "Current residential lease or sublease", es: "Contrato de alquiler o subalquiler vigente" },
    detail: { en: "Must be current for your NYC home.", es: "Debe estar vigente para tu vivienda en NYC." },
    identity: 0, residency: 1, photo: false, dob: false,
    validity: { type: "current" },
    source: SOURCES.guide,
  },
];

export const DOC_BY_ID = Object.fromEntries(DOCUMENTS.map(doc => [doc.id, doc]));

// Ways to close one missing identity point without assuming the visitor can buy
// anything. `visits` counts trips to a government office; `fee` is null when
// no fixed known fee applies (never treated as zero).
export const ALTERNATIVES = [
  {
    id: "alt-diploma",
    title: { en: "Check for a U.S. diploma you already have", es: "Busca un diploma de EE. UU. que ya tengas" },
    adds: { doc: "us-diploma" },
    visits: 0,
    fee: { amount: 0, currency: "USD" },
    prerequisites: { en: "Diploma from a U.S. high school, high school equivalency program, or U.S. college or university.", es: "Diploma de secundaria de EE. UU., programa de equivalencia o universidad de EE. UU." },
    outputs: { en: "1 identity point", es: "1 punto de identidad" },
    validity: { en: "No expiry in the reviewed guide.", es: "Sin vencimiento en la guía revisada." },
    source: SOURCES.guide,
    why: { en: "A diploma counts 1 identity point. Look for one before paying for another certificate.", es: "Un diploma vale 1 punto de identidad. Búscalo antes de pagar por otro certificado." },
  },
  {
    id: "alt-certified-foreign-birth",
    title: { en: "Certified foreign birth certificate", es: "Acta de nacimiento extranjera certificada" },
    adds: { doc: "foreign-birth-certificate" },
    visits: 0,
    fee: { amount: 25, currency: "EUR", issuer: "IE" },
    prerequisites: { en: "Original or certified copy from the issuing registry. Uncertified research copies earn no points.", es: "Original o copia certificada del registro emisor. Las copias de investigación sin certificar no suman puntos." },
    outputs: { en: "1 identity point and date of birth", es: "1 punto de identidad y fecha de nacimiento" },
    validity: { en: "Reviewed guide accepts certified copies; no expiry is stated for this purpose.", es: "La guía revisada acepta copias certificadas; no indica vencimiento para este uso." },
    source: SOURCES.guide,
    why: { en: "The Irish HSE certified copy costs €20 plus €5 postage to New York (€25). The €5 research copy is uncertified and fails IDNYC's rule.", es: "La copia certificada del HSE de Irlanda cuesta €20 más €5 de envío a Nueva York (€25). La copia de investigación de €5 no está certificada y no cumple la regla de IDNYC." },
  },
  {
    id: "alt-consular-id",
    title: { en: "Consular ID card (matrícula consular)", es: "Matrícula consular" },
    adds: { doc: "consular-id" },
    visits: 1,
    fee: null,
    prerequisites: { en: "Issued by your country's consulate. Check its current fee and appointment rules.", es: "Emitida por el consulado de tu país. Consulta su tarifa y cita actuales." },
    outputs: { en: "2 identity points", es: "2 puntos de identidad" },
    validity: { en: "Reviewed guide lists consular ID cards; check the card's own validity.", es: "La guía revisada incluye la matrícula consular; revisa la vigencia de la tarjeta." },
    source: SOURCES.guide,
    why: { en: "A consular ID card carries 2 identity points.", es: "La matrícula consular vale 2 puntos de identidad." },
  },
  {
    id: "alt-expired-passport",
    title: { en: "Machine-readable passport expired within 3 years", es: "Pasaporte legible por máquina vencido hace menos de 3 años" },
    adds: { doc: "expired-foreign-passport" },
    visits: 0,
    fee: { amount: 0, currency: "USD" },
    prerequisites: { en: "Must be machine readable and expired by no more than 3 years at your visit.", es: "Debe ser legible por máquina y llevar vencido 3 años o menos en tu visita." },
    outputs: { en: "2 identity points, photo and date of birth", es: "2 puntos de identidad, foto y fecha de nacimiento" },
    validity: { en: "Expired within the last 3 years.", es: "Vencido dentro de los últimos 3 años." },
    source: SOURCES.k311,
    why: { en: "A machine-readable passport that expired within 3 years is worth 2 identity points and satisfies the photo requirement.", es: "Un pasaporte legible por máquina vencido hace menos de 3 años vale 2 puntos de identidad y cumple el requisito de foto." },
  },
];

export const ADDRESS_ROUTES = {
  none: {
    id: "none",
    title: { en: "I have a standard residency document", es: "Tengo un documento de residencia estándar" },
    summary: {
      en: "Use the residency documents above. Select the address letters below only if you lack a standard residency proof.",
      es: "Usa los documentos de residencia de arriba. Elige las cartas de domicilio de abajo solo si no tienes un comprobante estándar de residencia.",
    },
  },
  idnyc8: {
    id: "idnyc8",
    title: { en: "IDNYC-8: letter to omit the address", es: "IDNYC-8: carta para omitir la dirección" },
    summary: {
      en: "A letter from a New York City agency, nonprofit organization or religious institution that serves people without a stable residence. It confirms you have lived in NYC for at least 15 days. No address appears on the card.",
      es: "Una carta de una agencia, organización sin fines de lucro o institución religiosa de la ciudad de Nueva York que atiende a personas sin residencia estable. Confirma que viviste en NYC al menos 15 días. La tarjeta no muestra dirección.",
    },
    residency: 1,
    identity: 0,
    windowDays: 30,
    minDaysInCity: 15,
    limitations: {
      en: "No street address on the card. The card may not be accepted as ID by the NYPD or financial institutions.",
      es: "La tarjeta no muestra dirección postal. Puede que la policía de NYC o instituciones financieras no la acepten como identificación.",
    },
    questions: [
      { key: "providerQualifies", label: { en: "The letter is from a NYC agency, nonprofit or religious institution serving people without stable housing.", es: "La carta es de una agencia, organización sin fines de lucro o institución religiosa de NYC que atiende a personas sin vivienda estable." }, required: true },
      { key: "daysInCity", label: { en: "Days you have lived in New York City", es: "Días que has vivido en la ciudad de Nueva York" }, kind: "number", min: 0, max: 3650 },
      { key: "signed", label: { en: "Date the executive-level official or designee signed the letter", es: "Fecha en que firmó la carta el funcionario ejecutivo o su designado" }, kind: "date" },
    ],
    signedField: "signed",
    signatureNote: { en: "Signed by an executive-level official or designee, with the organization's details and a contact who can confirm it. Signing agrees to a City investigation.", es: "Firmada por un funcionario ejecutivo o su designado, con los datos de la organización y un contacto que pueda confirmarla. Al firmar se acepta una investigación de la Ciudad." },
    noIdentity: { en: "This letter is residency proof only. It earns no identity points and does not prove you can receive mail.", es: "Esta carta solo prueba residencia. No da puntos de identidad ni prueba que puedas recibir correo." },
    source: SOURCES.materials,
    guideSource: SOURCES.guide,
  },
  idnyc9: {
    id: "idnyc9",
    title: { en: "IDNYC-9: care-of letter for mail", es: "IDNYC-9: carta de cuidado de dirección para correo" },
    summary: {
      en: "A letter from a City-funded nonprofit or religious institution in NYC serving homeless individuals. It states you received services for the past 60 days and may receive mail in care of the organization. The card shows the organization's care-of address.",
      es: "Una carta de una organización sin fines de lucro o institución religiosa financiada por la Ciudad en NYC que atiende a personas sin hogar. Indica que recibiste servicios los últimos 60 días y que puedes recibir correo a nombre de la organización. La tarjeta muestra esa dirección.",
    },
    residency: 1,
    identity: 0,
    windowDays: 14,
    minServiceDays: 60,
    limitations: {
      en: "The card shows the organization's care-of address. It may not be accepted as ID by the NYPD or financial institutions. This is not proof that a birth certificate can be mailed to you.",
      es: "La tarjeta muestra la dirección de la organización. Puede que la policía de NYC o instituciones financieras no la acepten como identificación. No prueba que puedas recibir un acta de nacimiento por correo.",
    },
    questions: [
      { key: "cityFunded", label: { en: "The organization receives funding from the City of New York and serves homeless individuals.", es: "La organización recibe fondos de la ciudad de Nueva York y atiende a personas sin hogar." }, required: true },
      { key: "serviceDays", label: { en: "Days you have received services from the organization", es: "Días que has recibido servicios de la organización" }, kind: "number", min: 0, max: 3650 },
      { key: "mailPermission", label: { en: "The organization agreed that you may receive mail in its care.", es: "La organización aceptó que puedas recibir correo en su nombre." }, kind: "checkbox" },
      { key: "signed", label: { en: "Date the executive-level official or designee signed the letter", es: "Fecha en que firmó la carta el funcionario ejecutivo o su designado" }, kind: "date" },
    ],
    signedField: "signed",
    signatureNote: { en: "Signed by an executive-level official or designee, with the organization's details and a contact who can confirm it.", es: "Firmada por un funcionario ejecutivo o su designado, con los datos de la organización y un contacto que pueda confirmarla." },
    noIdentity: { en: "This letter is residency proof only. It earns no identity points, and its care-of address does not prove you can receive a birth certificate.", es: "Esta carta solo prueba residencia. No da puntos de identidad y su dirección no prueba que puedas recibir un acta de nacimiento." },
    source: SOURCES.materials,
    guideSource: SOURCES.guide,
  },
};

// Enrollment centers and published hours from the IDNYC locations page, read on
// the review date. Proposed visit dates are never bookings.
export const ENROLLMENT_CENTERS = [
  { id: "bronx-dof", name: "Bronx Business Center - DOF", borough: "Bronx", address: "3030 Third Avenue, 2nd Floor, Bronx, NY 10455", hours: "Mon-Fri 8:30am - 4:30pm", walkIn: null, closures: [] },
  { id: "bronx-monterey", name: "IDNYC Bronx Monterey Center", borough: "Bronx", address: "1910 Monterey Ave, 3rd Floor, Bronx, NY 10457", hours: "Mon-Fri 9:00am - 5:00pm", walkIn: 3, closures: [] },
  { id: "brooklyn-central", name: "Brooklyn Public Library Central", borough: "Brooklyn", address: "10 Grand Army Plaza (entrance at Flatbush Ave), Brooklyn, NY 11238", hours: "Mon-Fri 9:00am - 5:00pm; closed 1:00pm - 2:00pm daily for lunch", walkIn: null, closures: ["2026-12-24", "2026-12-25", "2027-01-01"] },
  { id: "brooklyn-eny", name: "IDNYC East New York", borough: "Brooklyn", address: "2400 Fulton Street, 5th Floor, Brooklyn, NY 11233", hours: "Mon-Fri 8:30am - 5:00pm", walkIn: 2, closures: [] },
  { id: "brooklyn-coney", name: "Coney Island Benefit Access Center", borough: "Brooklyn", address: "1912 Mermaid Avenue, 1st Floor, Brooklyn, NY 11224", hours: "Mon-Fri 9:00am - 5:00pm; closed 1:00pm - 2:00pm daily for lunch", walkIn: null, closures: [] },
  { id: "manhattan-dof", name: "Manhattan Business Center - DOF", borough: "Manhattan", address: "66 John Street, 2nd Floor, New York, NY 10038", hours: "Mon-Fri 8:30am - 4:30pm; closed 1:00pm - 2:00pm daily for lunch", walkIn: null, closures: [] },
  { id: "manhattan-union", name: "IDNYC Union Square", borough: "Manhattan", address: "109 East 16th Street, 1st Floor, New York, NY 10003", hours: "Mon-Fri 8:30am - 5:00pm", walkIn: 4, closures: [] },
  { id: "manhattan-harlem", name: "East Harlem Health Center", borough: "Manhattan", address: "158 East 115th Street, Room 108, New York, NY 10029", hours: "Mon-Fri 9:00am - 5:00pm; closed 1:00pm - 2:00pm daily for lunch", walkIn: null, closures: [] },
  { id: "queens-central", name: "Queens Public Library at Central", borough: "Queens", address: "89-11 Merrick Boulevard, 1st Floor, Jamaica, NY 11432", hours: "Mon-Fri 10:00am - 6:00pm", walkIn: 5, closures: ["2026-12-24", "2026-12-25", "2027-01-01"] },
  { id: "queens-dof", name: "Queens Business Center - DOF", borough: "Queens", address: "144-06 94th Avenue, 1st Floor, Jamaica, NY 11435", hours: "Mon-Fri 8:30am - 4:30pm; closed 1:00pm - 2:00pm daily for lunch", walkIn: null, closures: [] },
  { id: "staten-island", name: "IDNYC Staten Island", borough: "Staten Island", address: "201 Bay Street, 2nd Floor, Staten Island, NY 10301", hours: "Mon-Fri 9:00am - 5:00pm; closed 1:00pm - 2:00pm daily for lunch", walkIn: 1, closures: [] },
];

export const BOROUGHS = [
  { id: "Bronx", label: { en: "Bronx", es: "Bronx" } },
  { id: "Brooklyn", label: { en: "Brooklyn", es: "Brooklyn" } },
  { id: "Manhattan", label: { en: "Manhattan", es: "Manhattan" } },
  { id: "Queens", label: { en: "Queens", es: "Queens" } },
  { id: "Staten Island", label: { en: "Staten Island", es: "Staten Island" } },
];

// All Enrollment Centers were closed on these published dates.
export const ALL_CENTER_CLOSURES = [
  { date: "2026-12-25", label: { en: "Christmas Day", es: "Día de Navidad" } },
  { date: "2027-01-01", label: { en: "New Year's Day", es: "Año Nuevo" } },
];

export const VISIT_FACTS = {
  appointmentNote: {
    en: "New IDNYC appointments are released each Friday for the following Monday to Friday. Walk-ins are first come, first served at the listed centers on the listed days. A date you choose here is a proposal, not a booking.",
    es: "Las citas nuevas de IDNYC se publican cada viernes para el lunes a viernes siguiente. Las visitas sin cita son por orden de llegada en los centros y días indicados. La fecha que elijas aquí es una propuesta, no una reserva.",
  },
  nycHealthNote: {
    en: "NYC Health birth records are a separate office: Office of Vital Records, 125 Worth Street (use the 45 Lafayette Street entrance), open Monday to Friday, 9:00am to 3:30pm. In-person orders need their own appointment. This is not an IDNYC visit.",
    es: "Los registros de nacimiento de NYC Health son otra oficina: Office of Vital Records, 125 Worth Street (entrada por 45 Lafayette Street), de lunes a viernes, 9:00am a 3:30pm. Los pedidos en persona necesitan su propia cita. No es una visita de IDNYC.",
  },
  windowNote: {
    en: "Validity is counted in New York City calendar days from the document's own date to your proposed visit.",
    es: "La vigencia se cuenta en días calendario de la ciudad de Nueva York desde la fecha del documento hasta tu visita propuesta.",
  },
};

export const BIRTH_CERT = {
  id: "nyc-birth-certificate",
  version: "doh-2026.12.24",
  reviewed: REVIEWED,
  fees: {
    inPerson: { certificate: 15, processing: 2.75, total: 17.75, currency: "USD",
      note: { en: "$15 per certificate plus a $2.75 in-person processing fee. Pay by credit or debit card, or check or money order in the exact amount. Cash is not accepted.", es: "$15 por acta más $2.75 de procesamiento en persona. Paga con tarjeta de crédito o débito, cheque o giro postal por el monto exacto. No se acepta efectivo." } },
    mail: { certificate: 15, processing: 7.5, total: 22.5, currency: "USD",
      note: { en: "$15 per certificate plus a $7.50 processing fee. Pay by check or money order to the NYC Department of Health and Mental Hygiene. Cash is not accepted.", es: "$15 por acta más $7.50 de procesamiento. Paga con cheque o giro postal a nombre del Departamento de Salud. No se acepta efectivo." } },
    online: { certificate: 15, processing: 9.3, total: 24.3, currency: "USD",
      note: { en: "$15 per certificate plus a $9.30 processing fee through VitalChek, the only authorized online vendor. Express delivery is extra.", es: "$15 por acta más $9.30 de procesamiento por VitalChek, el único proveedor en línea autorizado. El envío exprés cuesta aparte." } },
  },
  eligibility: {
    en: "You can order your own NYC birth certificate if you were born in New York City (the five boroughs), you are 18 or older, and your name is on the record. NYC Health does not issue records for Nassau, Suffolk or other New York counties.",
    es: "Puedes pedir tu propia acta de nacimiento de NYC si naciste en la ciudad de Nueva York (los cinco condados), tienes 18 años o más y tu nombre aparece en el registro. NYC Health no emite actas de Nassau, Suffolk ni otros condados de Nueva York.",
  },
  category1: {
    label: { en: "Category 1: proof of identity (photo and signature, unexpired)", es: "Categoría 1: prueba de identidad (foto y firma, vigente)" },
    detail: { en: "Examples: a driver license or non-driver ID from any U.S. state, IDNYC, U.S. or foreign passport, military ID, or student ID with a current transcript. Submit a photocopy or the original; a Category 1 document can allow same-day pickup in person.", es: "Ejemplos: licencia o identificación de cualquier estado de EE. UU., IDNYC, pasaporte de EE. UU. o extranjero, identificación militar o identificación estudiantil con expediente vigente. Presenta una fotocopia o el original; un documento de Categoría 1 puede permitir entrega el mismo día en persona." },
    source: SOURCES.doh311,
  },
  category2: {
    label: { en: "Category 2: two proofs of current address", es: "Categoría 2: dos comprobantes de dirección actual" },
    detail: { en: "Each must be an original, not a copy; show your name and current address; be dated within the past 60 days. NYC Health's page says they must be a different type. Examples: utility or telephone bills, a letter from a government agency. The certificate is mailed to the address on these documents.", es: "Cada uno debe ser original, no copia; mostrar tu nombre y dirección actual; estar fechado dentro de los últimos 60 días. La página de NYC Health dice que deben ser de tipo diferente. Ejemplos: facturas de servicios o teléfono, carta de una agencia gubernamental. El acta se envía por correo a la dirección de estos documentos." },
    source: SOURCES.doh311,
  },
  lookup: {
    label: { en: "Ask IDNYC to look up records (optional, consent required)", es: "Pedir a IDNYC que consulte registros (opcional, requiere consentimiento)" },
    detail: { en: "If you lack enough points using documents and you receive Cash Assistance, live in NYCHA housing, are the primary recipient of SCRIE, receive Department of Homeless Services services, or were born in the five boroughs, IDNYC can look up City records with your explicit consent. It cannot guarantee that points are awarded.", es: "Si te faltan puntos con documentos y recibes asistencia en efectivo, vives en vivienda de NYCHA, eres el beneficiario principal de SCRIE, recibes servicios del Departamento de Servicios para Personas sin Hogar o naciste en los cinco condados, IDNYC puede consultar registros de la Ciudad con tu consentimiento explícito. No garantiza que otorguen puntos." },
    source: SOURCES.k311,
  },
  inPerson: {
    en: "In person: appointment required; Office of Vital Records, 125 Worth Street (45 Lafayette Street entrance), Monday to Friday 9:00am to 3:30pm. In-person orders are limited to births from 1920 to present when you are named on the record. Same-day pickup is possible with a Category 1 document; otherwise the certificate is mailed.",
    es: "En persona: se requiere cita; Office of Vital Records, 125 Worth Street (entrada por 45 Lafayette Street), lunes a viernes de 9:00am a 3:30pm. Los pedidos en persona se limitan a nacimientos desde 1920 hasta hoy si apareces en el registro. La entrega el mismo día es posible con un documento de Categoría 1; si no, el acta se envía por correo.",
  },
  mailRoute: {
    en: "By mail: send the notarized application, originals of the required documents, payment and a self-addressed stamped envelope. Processing takes 6 to 8 weeks and delivery can add 2 weeks.",
    es: "Por correo: envía la solicitud notariada, los originales de los documentos requeridos, el pago y un sobre con tu dirección y estampilla. El procesamiento tarda de 6 a 8 semanas y la entrega puede sumar 2 semanas.",
  },
  onlineRoute: {
    en: "Online through VitalChek: only if your name is on the record. You answer identity verification questions. Processing takes 2 to 3 weeks and regular mail delivery can add 2 weeks. Express delivery is extra.",
    es: "En línea por VitalChek: solo si tu nombre aparece en el registro. Respondes preguntas de verificación de identidad. El procesamiento tarda de 2 a 3 semanas y el envío regular puede sumar 2 semanas. El envío exprés cuesta aparte.",
  },
};

// Shared contact facts shown to staff.
export const STAFF_FACTS = {
  idnycPhone: "311 (212-NEW-YORK / 212-639-9675)",
  idnycWeb: "https://www.nyc.gov/site/idnyc/index.page",
  dohPhone: "311 (212-NEW-YORK / 212-639-9675)",
  dohEmail: "nycdohvr@health.nyc.gov",
  languageLine: {
    en: "If a document is in a language other than English or Spanish, ask IDNYC to arrange a translator for your appointment: put your language in the “Special Instructions” field when you book. Translation is free.",
    es: "Si un documento está en un idioma distinto del inglés o el español, pide a IDNYC que consiga un traductor para tu cita: escribe tu idioma en el campo “Special Instructions” al reservar. La traducción es gratuita.",
  },
  freeTranslation: {
    en: "Free language assistance: NYC311 can help in many languages, and IDNYC arranges free interpreters for appointments when you ask in advance.",
    es: "Ayuda gratis con idiomas: NYC311 atiende en muchos idiomas e IDNYC consigue intérpretes gratis para citas si lo pides con anticipación.",
  },
};
