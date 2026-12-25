// Reviewed issuance data for the Records Guide. Issuance is kept separate from
// IDNYC acceptance rules: an office can issue a document that IDNYC does not
// accept for points. Prices are in the issuer's own currency; nothing here
// converts currencies or orders certificates.

export const ISSUANCE_REVIEWED = "2026-12-24";
export const ISSUANCE_VERSION = "issuance-2026.12.24";

export const ISSUANCE = {
  reviewed: ISSUANCE_REVIEWED,
  version: ISSUANCE_VERSION,
  regions: [
    {
      id: "nyc",
      name: { en: "New York City (five boroughs)", es: "Ciudad de Nueva York (cinco condados)" },
      issuer: {
        en: "NYC Department of Health and Mental Hygiene, Office of Vital Records",
        es: "Departamento de Salud e Higiene Mental de NYC, Office of Vital Records",
      },
      certified: true,
      fees: [
        {
          id: "in-person",
          label: { en: "In person: $15 certificate + $2.75 processing", es: "En persona: $15 del acta + $2.75 de procesamiento" },
          amount: 17.75,
          currency: "USD",
          breakdown: { en: "$15 per certificate and $2.75 in-person processing fee", es: "$15 por acta y $2.75 de procesamiento en persona" },
          note: { en: "Appointment required. Credit or debit card, check or money order in the exact amount. Cash is not accepted. Same-day pickup only with a Category 1 photo ID.", es: "Requiere cita. Tarjeta de crédito o débito, cheque o giro postal por el monto exacto. No se acepta efectivo. Entrega el mismo día solo con identificación con foto de Categoría 1." },
        },
        {
          id: "mail",
          label: { en: "By mail: $15 certificate + $7.50 processing", es: "Por correo: $15 del acta + $7.50 de procesamiento" },
          amount: 22.5,
          currency: "USD",
          breakdown: { en: "$15 per certificate and $7.50 processing fee", es: "$15 por acta y $7.50 de procesamiento" },
          note: { en: "Notarized application, original documents and a self-addressed stamped envelope. Check or money order only; cash is not accepted. 6 to 8 weeks processing, plus delivery time.", es: "Solicitud notariada, documentos originales y sobre con estampilla. Solo cheque o giro postal; no se acepta efectivo. 6 a 8 semanas de procesamiento más el envío." },
        },
        {
          id: "online",
          label: { en: "Online (VitalChek): $15 certificate + $9.30 processing", es: "En línea (VitalChek): $15 del acta + $9.30 de procesamiento" },
          amount: 24.3,
          currency: "USD",
          breakdown: { en: "$15 per certificate and $9.30 processing fee", es: "$15 por acta y $9.30 de procesamiento" },
          note: { en: "VitalChek is the only authorized online vendor. Identity questions; 2 to 3 weeks processing. Express delivery is an extra charge you see at checkout.", es: "VitalChek es el único proveedor en línea autorizado. Preguntas de identidad; 2 a 3 semanas de procesamiento. El envío exprés es un cargo extra que se ve al pagar." },
        },
      ],
      postage: { en: "Regular U.S. mail is included; express delivery is extra.", es: "El correo regular de EE. UU. está incluido; el envío exprés cuesta aparte." },
      dispatch: { en: "In-person orders can be issued the same day with a Category 1 ID.", es: "Los pedidos en persona pueden emitirse el mismo día con una identificación de Categoría 1." },
      delivery: { en: "Mail orders take 6 to 8 weeks to process, then delivery. Online orders take 2 to 3 weeks to process, then regular mail.", es: "Los pedidos por correo tardan de 6 a 8 semanas en procesarse y luego el envío. Los pedidos en línea tardan de 2 a 3 semanas y luego el correo regular." },
      official: {
        url: "https://www.nyc.gov/site/doh/services/birth-death-records-ordering.page",
        label: { en: "NYC Health: How to order birth records", es: "NYC Health: cómo pedir actas de nacimiento" },
      },
      acceptance: {
        meetsIdnyc: true,
        note: { en: "An NYC birth certificate is a certified document issued by the vital records office, so it meets IDNYC's certified-copy rule.", es: "El acta de nacimiento de NYC es un documento certificado emitido por la oficina de registros vitales, así que cumple la regla de copia certificada de IDNYC." },
      },
      note: { en: "NYC Health issues records only for births in the five boroughs. This is an issuance guide, not an order form.", es: "NYC Health emite actas solo para nacimientos en los cinco condados. Esta es una guía de emisión, no un formulario de pedido." },
    },
    {
      id: "ie",
      name: { en: "Republic of Ireland", es: "República de Irlanda" },
      issuer: {
        en: "Health Service Executive (HSE) civil registration; printed by the General Register Office",
        es: "Registro civil del Health Service Executive (HSE); impreso por la General Register Office",
      },
      certified: true,
      fees: [
        {
          id: "standard",
          label: { en: "Full standard (certified) birth certificate: €20", es: "Acta de nacimiento estándar completa (certificada): €20" },
          amount: 20,
          currency: "EUR",
          breakdown: { en: "€20 for a full standard birth certificate", es: "€20 por un acta de nacimiento estándar completa" },
          certified: true,
          note: { en: "This is a certified copy of an entry in the register. It can be used for legal and administrative purposes.", es: "Es una copia certificada de una inscripción del registro. Sirve para fines legales y administrativos." },
        },
        {
          id: "research",
          label: { en: "Uncertified research copy: €5", es: "Copia de investigación sin certificar: €5" },
          amount: 5,
          currency: "EUR",
          breakdown: { en: "€5 for an uncertified copy", es: "€5 por una copia sin certificar" },
          certified: false,
          note: { en: "Uncertified copies for research are only available to order over the phone or at a civil registration service. Because it is uncertified, it fails IDNYC's requirement for originals or copies certified by the issuing agency.", es: "Las copias sin certificar para investigación solo se piden por teléfono o en un servicio de registro civil. Como no está certificada, no cumple el requisito de IDNYC de originales o copias certificadas por la agencia emisora." },
        },
        {
          id: "authentication",
          label: { en: "Authentication (optional): €10", es: "Autenticación (opcional): €10" },
          amount: 10,
          currency: "EUR",
          breakdown: { en: "€10 to have a certificate authenticated, from the General Register Office", es: "€10 para autenticar un acta, por la General Register Office" },
          optional: true,
          note: { en: "Optional extra listed by the HSE. IDNYC does not ask for it in the reviewed guide; treat it as an extra you may not need.", es: "Extra opcional que indica el HSE. La guía revisada de IDNYC no lo pide; trátalo como un extra que quizá no necesites." },
        },
      ],
      postage: [
        { destination: { en: "Ireland", es: "Irlanda" }, amount: 3, currency: "EUR" },
        { destination: { en: "Great Britain (including Northern Ireland)", es: "Gran Bretaña (incluida Irlanda del Norte)" }, amount: 5, currency: "EUR" },
        { destination: { en: "Europe", es: "Europa" }, amount: 5, currency: "EUR" },
        { destination: { en: "Rest of the world (including the United States)", es: "Resto del mundo (incluidos EE. UU.)" }, amount: 5, currency: "EUR" },
      ],
      standardRoute: {
        id: "ie-certified-to-nyc",
        label: { en: "Certified copy posted to New York City: €25", es: "Copia certificada enviada a Nueva York: €25" },
        amount: 25,
        currency: "EUR",
        breakdown: { en: "€20 certified certificate + €5 rest-of-world postage", es: "€20 del acta certificada + €5 de envío al resto del mundo" },
        meetsIdnyc: true,
        note: { en: "Standard route at the reviewed rates. Delivery time is not stated on the HSE page; ask the service when ordering.", es: "Ruta estándar con las tarifas revisadas. La página del HSE no indica el tiempo de entrega; pregúntalo al pedir." },
      },
      dispatch: { en: "Online orders are posted. Phone orders take around 5 working days to process. Uncertified copies are only by phone or at a civil registration service.", es: "Los pedidos en línea se envían por correo. Los pedidos telefónicos tardan unos 5 días hábiles en procesarse. Las copias sin certificar solo se piden por teléfono o en un servicio de registro civil." },
      delivery: { en: "The HSE page lists postage prices but not delivery times; treat delivery time as unknown until the service confirms it.", es: "La página del HSE indica precios de envío pero no plazos de entrega; considera el plazo desconocido hasta que el servicio lo confirme." },
      official: {
        url: "https://www2.hse.ie/services/births-deaths-and-marriages/order/birth-certificate/",
        label: { en: "HSE: Order an Irish birth certificate", es: "HSE: pedir un acta de nacimiento irlandesa" },
      },
      acceptance: {
        meetsIdnyc: true,
        note: { en: "Only the certified copy meets IDNYC's certified-copy rule. The €5 research copy earns no IDNYC identity points and does not prove date of birth.", es: "Solo la copia certificada cumple la regla de copia certificada de IDNYC. La copia de investigación de €5 no da puntos de identidad ni prueba la fecha de nacimiento." },
      },
      note: { en: "The HSE page covers births registered in the Republic of Ireland from 1 January 1864 to present, and Northern Ireland from 1 January 1864 to 31 December 1921.", es: "La página del HSE cubre nacimientos registrados en la República de Irlanda desde el 1 de enero de 1864 hasta hoy, e Irlanda del Norte del 1 de enero de 1864 al 31 de diciembre de 1921." },
    },
    {
      id: "ew",
      name: { en: "England and Wales", es: "Inglaterra y Gales" },
      issuer: {
        en: "General Register Office (GRO), HM Passport Office",
        es: "General Register Office (GRO), HM Passport Office",
      },
      certified: true,
      fees: [
        {
          id: "standard",
          label: { en: "Standard certificate: £12.50", es: "Acta estándar: £12.50" },
          amount: 12.5,
          currency: "GBP",
          breakdown: { en: "£12.50 per certificate with a GRO index reference", es: "£12.50 por acta con referencia del índice GRO" },
          dispatch: { en: "Sent 4 days after you apply", es: "Se envía 4 días después de solicitar" },
          note: { en: "Extra copies are the same price.", es: "Las copias adicionales cuestan lo mismo." },
        },
        {
          id: "with-search",
          label: { en: "Certificates without an index reference: £16", es: "Acta sin referencia del índice: £16" },
          amount: 16,
          currency: "GBP",
          breakdown: { en: "£12.50 certificate + £3.50 extra for each search", es: "£12.50 del acta + £3.50 extra por cada búsqueda" },
          dispatch: { en: "Sent 15 working days after you apply", es: "Se envía 15 días hábiles después de solicitar" },
          note: { en: "You pay the search fee when you do not have a GRO index reference number.", es: "Pagas la búsqueda cuando no tienes un número de referencia del índice GRO." },
        },
        {
          id: "priority",
          label: { en: "Priority service: £38.50", es: "Servicio prioritario: £38.50" },
          amount: 38.5,
          currency: "GBP",
          breakdown: { en: "£38.50 for the priority service", es: "£38.50 por el servicio prioritario" },
          optional: true,
          dispatch: { en: "Sent the next working day if you order by 4pm", es: "Se envía el siguiente día hábil si pides antes de las 4pm" },
          note: { en: "Optional speed-up listed by GOV.UK.", es: "Aceleración opcional que indica GOV.UK." },
        },
      ],
      postage: { en: "GOV.UK's reviewed guidance states dispatch times and certificate fees but does not state postage prices or international delivery times. Treat postage and delivery to the United States as unknown extras: check them at checkout.", es: "La guía revisada de GOV.UK indica plazos de envío y tarifas del acta, pero no precios de franqueo ni plazos internacionales. Considera el franqueo y la entrega a EE. UU. extras desconocidos: confírmalos al pagar." },
      dispatch: { en: "Standard: sent 4 days after you apply. Without an index reference: sent 15 working days after you apply. Priority: sent the next working day if you order by 4pm.", es: "Estándar: se envía 4 días después de solicitar. Sin referencia del índice: se envía 15 días hábiles después. Prioritario: se envía el siguiente día hábil si pides antes de las 4pm." },
      delivery: { en: "Delivery time after dispatch is not stated in the reviewed guidance; ask the GRO or check the order page.", es: "La guía revisada no indica el tiempo de entrega tras el envío; pregunta al GRO o revisa la página del pedido." },
      official: {
        url: "https://www.gov.uk/order-copy-birth-death-marriage-certificate",
        label: { en: "GOV.UK: Order a birth certificate", es: "GOV.UK: pedir un acta de nacimiento" },
      },
      coverage: { en: "England and Wales registrations only.", es: "Solo inscripciones de Inglaterra y Gales." },
      acceptance: {
        meetsIdnyc: true,
        note: { en: "A GRO certificate is a certified copy, so it meets IDNYC's certified-copy rule. Changing the issuing country never changes the IDNYC points.", es: "El acta del GRO es una copia certificada, así que cumple la regla de copia certificada de IDNYC. Cambiar el país emisor nunca cambia los puntos de IDNYC." },
      },
      note: { en: "The GRO service is for certificates from England and Wales. Births registered abroad with the FCDO Overseas Registration Unit cannot be copied by the GRO until the November of the following year; that process is a separate one.", es: "El servicio del GRO es para actas de Inglaterra y Gales. Los nacimientos registrados en el extranjero con la unidad de registro del FCDO no pueden pedirse al GRO hasta noviembre del año siguiente; ese proceso es aparte." },
    },
    {
      id: "scotland",
      name: { en: "Scotland", es: "Escocia" },
      issuer: { en: "National Records of Scotland", es: "National Records of Scotland" },
      coveredByEnglandWales: false,
      fees: [],
      note: { en: "Scotland has its own process through National Records of Scotland. The England and Wales GRO route and its £12.50/£16/£38.50 fees do not apply here.", es: "Escocia tiene su propio proceso por National Records of Scotland. La ruta del GRO de Inglaterra y Gales y sus tarifas de £12.50/£16/£38.50 no se aplican aquí." },
      official: {
        url: "https://www.nrscotland.gov.uk/registration/how-to-order-an-official-extract-from-the-registers",
        label: { en: "National Records of Scotland: order an official extract", es: "National Records of Scotland: pedir un extracto oficial" },
      },
      acceptance: {
        meetsIdnyc: true,
        note: { en: "A certified extract from the register meets IDNYC's certified-copy rule.", es: "Un extracto certificado del registro cumple la regla de copia certificada de IDNYC." },
      },
    },
    {
      id: "northern-ireland",
      name: { en: "Northern Ireland", es: "Irlanda del Norte" },
      issuer: { en: "nidirect (General Register Office for Northern Ireland)", es: "nidirect (General Register Office for Northern Ireland)" },
      coveredByEnglandWales: false,
      fees: [],
      note: { en: "Northern Ireland has its own process through nidirect. The England and Wales GRO route does not apply. Births registered in Northern Ireland from 1 January 1864 to 31 December 1921 are also covered by the HSE order page.", es: "Irlanda del Norte tiene su propio proceso por nidirect. La ruta del GRO de Inglaterra y Gales no aplica. Los nacimientos registrados en Irlanda del Norte del 1 de enero de 1864 al 31 de diciembre de 1921 también aparecen en la página de pedidos del HSE." },
      official: {
        url: "https://www.nidirect.gov.uk/services/order-birth-adoption-death-marriage-or-civil-partnership-certificate",
        label: { en: "nidirect: order a certificate", es: "nidirect: pedir un acta" },
      },
      acceptance: {
        meetsIdnyc: true,
        note: { en: "A certified copy from the Northern Ireland register meets IDNYC's certified-copy rule.", es: "Una copia certificada del registro de Irlanda del Norte cumple la regla de copia certificada de IDNYC." },
      },
    },
  ],
};

export const REGION_BY_ID = Object.fromEntries(ISSUANCE.regions.map(region => [region.id, region]));

// The fixed public request the Planner shows before any Records Guide contact.
export const FIXED_HANDOFF_REQUEST = {
  intent: "compare_issuance",
  question: "Which reviewed issuance option gives a certified birth certificate, and what does it cost in its own currency?",
  fields: ["region", "certification", "issuerCurrency", "reviewDate", "version"],
};

export function handoffRequestFor(regionId) {
  return {
    type: "first_step.issuance_check/v1",
    intent: "issuance_options",
    region: regionId,
    asks: ["certification", "fees", "currency", "reviewDate", "version"],
    note: "No name, address, document inventory or visit date is sent.",
  };
}

export function findIssuanceConflicts(localRegion, remoteRegion) {
  const conflicts = [];
  if (!remoteRegion) {
    return conflicts;
  }
  if (remoteRegion.version && remoteRegion.version !== ISSUANCE_VERSION) {
    conflicts.push("version");
  }
  if (localRegion.certified !== remoteRegion.certified) {
    conflicts.push("certification");
  }
  const localFees = (localRegion.fees || []).map(fee => `${fee.id}:${fee.amount}:${fee.currency}`).sort().join("|");
  const remoteFees = (remoteRegion.fees || []).map(fee => `${fee.id}:${fee.amount}:${fee.currency}`).sort().join("|");
  if (localFees !== remoteFees) {
    conflicts.push("fees");
  }
  return conflicts;
}
