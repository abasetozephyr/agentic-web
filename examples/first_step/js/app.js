// First Step Global Planner: UI wiring. All state lives in this tab's memory.
// No login, no uploads, no storage of selections.

import {
  ADDRESS_ROUTES, BIRTH_CERT, BOROUGHS, DOCUMENTS, ENROLLMENT_CENTERS, PLANNER_PACK, REVIEWED,
  SOURCES, STAFF_FACTS, VISIT_FACTS,
} from "./rules.js";
import { ISSUANCE, ISSUANCE_REVIEWED, ISSUANCE_VERSION, REGION_BY_ID } from "./issuance.js";
import {
  BIRTH_PROOF_TYPES, PREVIEWS, SAMPLE_STEPS, SAMPLE_TODAY, addBirthProof, applyPreview, cloneSession,
  createSession, describePreviewDiff, evaluateBirth, evaluateIdnyc, heldEntries, markCertificate, previewChange,
  removeBirthProof, sampleIssuanceRegion, sampleSession, updateBirthProof, updateDoc, visitReference,
} from "./plan.js";
import {
  clear, formatDate, formatMoney, h, isIsoDate, pick,
} from "./i18n.js";
import {
  centersForBorough, dayName, describeWindow, nextSupportedDate, proposedDateInfo, visitPlan,
} from "./visit.js";
import {
  DEMO_CHANGE, DESK_BASELINE, SAMPLE_VISIT_DATE, applyScheduleChange, cloneSchedule, fetchDeskPublic,
  openDeskChangeWindow, sessionUsability, validateDeskPublic,
} from "./desk.js";
import {
  DESK_FIXED_REQUEST, RECORDS_FIXED_REQUEST, SITES, displayUrl, originOf,
} from "./sites.js";
import { checkRecordsGuide, localSnapshot, recordsPublicUrl } from "./handoff.js";
import {
  RULE_PACK_TEMPLATE, parseRulePack, previewRulePack, runBarrierLab, validateRulePack,
} from "./lab.js";
import { buildPrintModel, renderPrintSheet } from "./print.js";
import {
  REHEARSALS, answerQuestion, applicableChanges, createRehearsal, currentQuestion, readiness,
  stopRehearsal,
} from "./rehearsal.js";
import {
  SPOKEN_PROMPTS, SPOKEN_PROMPT_GROUPS, createListener, onDeviceStatus, parseCommand, pauseSpeaking,
  registerSoundEngine, resumeSpeaking, soundPluginAvailable, speakPrompt, speakText as engineSpeakText,
  speechEngineKind, speechRecognitionSupport, stopSpeaking, synthesisSupport,
} from "./voice.js";
import { runSelfTests } from "./selftest.js";
import { UI_EXTRA } from "./translations.js";
import { ILLUSTRATIVE_CHANGES, REPLAY_SOURCE, runRuleChangeReplay } from "./rules-replay.js";
import { HELP_FIXED_REQUEST, fetchHelpDirectory, filterHelpDesks, helpPublicUrl } from "./help.js";
import { buildIcs, describeReminders, downloadIcs } from "./reminders.js";

const $ = id => document.getElementById(id);
const todayIso = () => new Date().toISOString().slice(0, 10);

const UI = {
  en: {
    unofficial: "Unofficial guide", plan: "Plan", route: "Route", visit: "Visit", print: "Print",
    rehearse: "Rehearse", records: "Records", lab: "Lab", help: "Help", replay: "Replay", ask: "Ask",
    planTitle: "Plan your documents", planLede: "Select what you have, or replay the fictional sample. Nothing here is saved.",
    personal: "Personal session", sample: "Fictional sample replay",
    goalIdnyc: "My first IDNYC card", goalBirth: "My NYC birth certificate",
    yourDocs: "Your documents", hintDocs: "Select the documents you have. No uploads needed.",
    identityDocs: "Identity documents", residencyDocs: "Residency documents", bothDocs: "Identity and residency",
    reset: "Reset session", resetSample: "Reset replay",
    summary: "Requirements", identity: "Identity", residency: "Residency", photo: "Photo ID", dob: "Date of birth",
    nextStep: "Next step", total: "Total points",
    address: "No fixed address? (IDNYC-8 / IDNYC-9)", addressHint: "Choose explicitly. Both routes are residency proof only.",
    noAddress: "I have a standard residency document",
    missingTitle: "What is missing", why: "Why it matters", source: "Source",
    options: "Reviewed options, ranked", visits: "Visits", fee: "Known fee", unknownFee: "Fee unknown",
    prerequisites: "Prerequisites", outputs: "Adds", validity: "Validity",
    questionStaff: "Question for staff or 311", rejectedTitle: "Held documents that do not count yet",
    sampleModeNote: "Fictional replay. It never mixes with your personal session.",
    step: "Step", prev: "Previous", next: "Next",
    routeTitle: "Recovery route", routeLede: "The same path as a map and as an ordered list. Requested certificates earn no points until received.",
    map: "Route map", list: "Route steps", previewTitle: "Preview a change",
    previewLede: "A preview never overwrites your current plan until you apply it.",
    apply: "Apply change", discard: "Discard preview",
    markRequested: "Mark certificate requested", markReceived: "Mark certificate received", clearCert: "Clear certificate status",
    held: "Held", missing: "Missing", requested: "Requested", received: "Received", planned: "Proposed",
    visitTitle: "Plan backward from a visit", visitLede: "Choose a borough and a proposed date. Proposed dates are never bookings.",
    borough: "Borough", visitDate: "Proposed visit date", allCenters: "All boroughs",
    walkInsToday: "Walk-ins with a published day on this date", openCenters: "Open on this date (proposed, not booked)",
    closedNote: "Every Enrollment Center is closed on this date (published closure or weekend).",
    nextOpen: "Next open day", nextWalkIn: "Next published walk-in day", appointmentLink: "Official IDNYC appointment portal",
    windows: "Validity against this visit", windowNone: "No dated documents selected yet.",
    staleTitle: "Stale or past its window", fragileTitle: "Expires within a week of the visit",
    suggestions: "Suggested replacements", noSuggestions: "Nothing to replace for this date.",
    birthVisitTitle: "NYC Health visit (separate from IDNYC)",
    deskTitle: "Community Desk signing sessions", deskFictional: "Fictional sample",
    deskAsk: "Ask Community Desk for signing sessions", deskConsentTitle: "Contact Community Desk?",
    deskConsentBody: "Only this fixed public request is sent. It contains no name, document list or visit date.",
    deskDeclined: "Contact declined. Live availability is unknown.",
    deskError: "The Community Desk could not be reached. Live availability is unknown.",
    deskSource: "Source", allow: "Allow once", decline: "Decline",
    deskChange: "Simulate adding a signing session", deskStale: "Simulate a stale edit (version 0)", deskReset: "Restore baseline schedule",
    deskWindowNote: "The Community Desk's own confirmation window opens. It is the only site that can make this fictional schedule change.",
    usable: "Usable", tooOld: "Too old", afterVisit: "After the visit", daysBefore: "days before visit",
    printTitle: "Printable handoff", printLede: "One page for you or for staff. No chat and no unselected circumstances are printed.",
    printFull: "Full checklist", printDiscreet: "Next step only (discreet)", doPrint: "Print this page",
    printHint: "The sheet is sized for one page on Letter and A4. Use your browser's print preview to confirm.",
    rehearseTitle: "Rehearse an appointment", rehearseLede: "A labeled simulation that asks one question at a time. No identifying details are requested.",
    start: "Start practice", restart: "Restart", simulated: "Simulated representative", you: "You",
    answerYes: "Yes", answerNo: "No", answerUnsure: "Not sure", skip: "Skip", stop: "Stop",
    readiness: "Readiness checklist", applyPractice: "Use these answers in my plan", practiceNote: "Practice changes nothing unless you confirm it.",
    voiceTitle: "Push-to-talk", voiceLede: "Opt in first. Explain microphone use, prefer on-device recognition, edit the transcript before applying.",
    voiceConsent: "Use the microphone for rehearsal and navigation (push-to-talk)", voiceRemote: "Allow remote speech processing if on-device recognition is not verified",
    voiceStart: "Press to talk", voiceStop: "Stop listening", voiceTranscript: "Transcript (editable)", useAnswer: "Use as answer", useCommand: "Run command",
    voiceUnsupported: "This browser has no speech recognition. Text practice works normally.",
    voiceRemoteNeeded: "This browser has not verified on-device recognition. Tick remote processing consent, or keep using text.",
    voicePermission: "Microphone permission was denied. Text practice works normally.",
    voiceChecking: "Checking speech support…", onDevice: "On-device recognition", remoteOnly: "Remote recognition only", voiceConfirm: "Transcript applied only after you confirm it below.",
    speechTitle: "Captioned spoken guidance", speechLede: "Reviewed generic prompts with captions. Text always works; nothing personal is spoken.",
    play: "Play", pause: "Pause", slower: "Slower (0.75×)", replay: "Replay", stopSpeech: "Stop speech", caption: "Caption",
    speechUnavailable: "This browser has no speech synthesis. Captions stay available.",
    speechEnginePlugin: "Sound plugin in use for spoken guidance.",
    speechEngineBrowser: "Sound plugin unavailable — text mode retained. Spoken guidance uses your browser's speech synthesis when available.",
    speechEngineNone: "Sound plugin unavailable and this browser has no speech synthesis. Captions stay visible and every flow works silently.",
    promptGroup: "Prompt",
    recordsTitle: "Records Guide and cross-site check", recordsLede: "Issuance rules are separate from IDNYC acceptance points. The Records Guide is its own site and assistant.",
    openGuide: "Open the Records Guide", issuanceLocal: "Reviewed issuance data in this Planner",
    handoffTitle: "Consent check with the Records Guide", handoffRegion: "Certificate issuing region",
    handoffDestination: "Destination", handoffRequest: "Full fixed public request", handoffAsk: "Ask the Records Guide",
    handoffConsentTitle: "Contact the Records Guide?", handoffConsentBody: "The full request above is sent to the destination above. Nothing personal is included.",
    handoffAgreed: "The Records Guide agrees with the reviewed rules.", handoffConflict: "Conflict found. Confirm with staff before acting.",
    handoffSnapshot: "Labeled local snapshot (no contact made or the peer failed).", handoffDeclined: "You declined contact. Showing the labeled local snapshot.",
    handoffMeta: "Source, review date and version", region: "Region",
    labTitle: "Barrier Lab and Rule Pack Lab", barrierIntro: "12 fixed fictional cases against the baseline and revised fictional desk schedules. Not a survey and no population-impact claim.",
    before: "Before", after: "After", open: "Open", blocked: "Blocked", changed: "Changed", unchanged: "Unchanged",
    barrierCounts: "Counts", improved: "Improved", worsened: "Worsened", whyBlocked: "Reason",
    rulePack: "Rule Pack Lab (isolated sandbox)", rulePackLede: "Edit data-only JSON. The preview uses only this text; leaving restores the Planner.",
    validatePreview: "Validate and preview", loadTemplate: "Load template", loadMalformed: "Load malformed sample", exitSandbox: "Exit sandbox",
    errors: "Validation errors", previewFees: "Fees in the pack's own currency", baselineFees: "Ireland baseline (EUR)", examples: "Example outcomes",
    installedTitle: "Install on your phone", installBody: "iOS Safari: Share, then Add to Home Screen. Android Chrome: menu, then Install app or Add to Home screen.",
    installBtn: "Install app",
    askTitle: "Ask the assistant", askLede: "The assistant answers from published rules with read-only tools. It cannot see your selections or act on your behalf.",
    askNote: "Typed chat goes to the model provider you pick in the AI model settings below. The page's form selections, chat history, and any partner request you approve never include your name or documents.",
    goChat: "Go to the assistant",
    testsTitle: "Run the browser checks", testsLede: "Checks the rules, solver, visits, desk demo, lab and rule pack without an AI key.",
    runChecks: "Run checks", passed: "passed", failed: "failed", checks: "checks",
    offlineBadge: "Offline — reviewed rules only", onlineBadge: "Online", updateReady: "A new version is ready.", updateNow: "Update now",
    sourcesFooter: "Sources and review dates", reviewedOn: "Rules reviewed",
    resetDone: "Session reset. Your selections are cleared.", practiceApplied: "Answers applied to your plan.", previewApplied: "Change applied.",
    yes: "Yes", no: "No", notAnswered: "Not answered", add: "Add", remove: "Remove", proofType: "Type", date: "Date",
    original: "Original (not a copy)", nameMatch: "Shows my name", addressMatch: "Shows my current address",
    birthEligible: "Eligibility (answer yes or no)", bornInNyc: "Born in New York City (the five boroughs)", adult: "18 or older, ordering my own record", onRecord: "My name is on the record",
    cat1: "I have an unexpired Category 1 photo ID with my signature", mailAccess: "I can receive mail at that address", paymentOk: "I can pay without cash (card, check or money order)",
    lookupConsent: "I consent to an IDNYC records lookup (optional; not guaranteed)", lookupDetail: "Records lookup",
    proofsTitle: "Two proofs of current address (Category 2)", proofHint: "Each must be an original, show your name and address, and be dated within 60 days. Distinct bills of the same type are allowed; a duplicate of the same document is not.",
    addProof: "Add proof", noProofs: "No proofs added yet.", validProofs: "valid proofs", duplicate: "Duplicate", expiredProof: "Expired or not valid",
    routes: "Routes", routeReady: "Ready", routeBlocked: "Blocked", feeIn: "Fee",
    birthFees: "Current NYC Health fees and payment", certTitle: "Certificate status", paymentNoCash: "Cash is not accepted.",
    online: "Online through VitalChek", steps: "Steps", staffFacts: "Official contacts and sources",
    sampleReplay: "Replay", sampleFocus: "This step shows", oneTap: "Use Next and Previous to walk the replay.",
  },
  es: {
    unofficial: "Guía no oficial", plan: "Plan", route: "Ruta", visit: "Visita", print: "Imprimir",
    rehearse: "Ensayar", records: "Registros", lab: "Laboratorio", help: "Ayuda", replay: "Repetición", ask: "Asistente",
    planTitle: "Planifica tus documentos", planLede: "Selecciona lo que tienes o repite la muestra ficticia. Nada se guarda.",
    personal: "Sesión personal", sample: "Repetición ficticia de ejemplo",
    goalIdnyc: "Mi primera tarjeta IDNYC", goalBirth: "Mi acta de nacimiento de NYC",
    yourDocs: "Tus documentos", hintDocs: "Selecciona los documentos que tienes. Sin subir archivos.",
    identityDocs: "Documentos de identidad", residencyDocs: "Documentos de residencia", bothDocs: "Identidad y residencia",
    reset: "Reiniciar sesión", resetSample: "Reiniciar repetición",
    summary: "Requisitos", identity: "Identidad", residency: "Residencia", photo: "Foto", dob: "Fecha de nacimiento",
    nextStep: "Próximo paso", total: "Puntos totales",
    address: "¿Sin dirección fija? (IDNYC-8 / IDNYC-9)", addressHint: "Elige explícitamente. Ambas rutas solo prueban residencia.",
    noAddress: "Tengo un documento de residencia estándar",
    missingTitle: "Qué falta", why: "Por qué importa", source: "Fuente",
    options: "Opciones revisadas, en orden", visits: "Visitas", fee: "Tarifa conocida", unknownFee: "Tarifa desconocida",
    prerequisites: "Requisitos previos", outputs: "Aporta", validity: "Vigencia",
    questionStaff: "Pregunta para el personal o el 311", rejectedTitle: "Documentos que aún no cuentan",
    sampleModeNote: "Repetición ficticia. Nunca se mezcla con tu sesión personal.",
    step: "Paso", prev: "Anterior", next: "Siguiente",
    routeTitle: "Ruta de recuperación", routeLede: "La misma ruta como mapa y como lista ordenada. Un acta pedida no da puntos hasta recibirla.",
    map: "Mapa de la ruta", list: "Pasos de la ruta", previewTitle: "Previsualizar un cambio",
    previewLede: "La vista previa no cambia tu plan hasta que la apliques.",
    apply: "Aplicar cambio", discard: "Descartar vista previa",
    markRequested: "Marcar acta pedida", markReceived: "Marcar acta recibida", clearCert: "Borrar estado del acta",
    held: "Tienes", missing: "Falta", requested: "Pedida", received: "Recibida", planned: "Propuesta",
    visitTitle: "Planifica desde la visita", visitLede: "Elige condado y fecha propuesta. Una fecha propuesta nunca es una reserva.",
    borough: "Condado", visitDate: "Fecha de visita propuesta", allCenters: "Todos los condados",
    walkInsToday: "Sin cita con día publicado en esta fecha", openCenters: "Abiertos en esta fecha (propuesta, sin reserva)",
    closedNote: "Todos los centros están cerrados en esta fecha (cierre publicado o fin de semana).",
    nextOpen: "Próximo día abierto", nextWalkIn: "Próximo día sin cita publicado", appointmentLink: "Portal oficial de citas de IDNYC",
    windows: "Vigencia frente a esta visita", windowNone: "Aún no hay documentos con fecha.",
    staleTitle: "Vencidos o fuera de ventana", fragileTitle: "Vence dentro de una semana de la visita",
    suggestions: "Reemplazos sugeridos", noSuggestions: "Nada que reemplazar para esta fecha.",
    birthVisitTitle: "Visita a NYC Health (aparte de IDNYC)",
    deskTitle: "Sesiones de firma de la Mesa Comunitaria", deskFictional: "Muestra ficticia",
    deskAsk: "Pedir sesiones de firma a la Mesa Comunitaria", deskConsentTitle: "¿Contactar a la Mesa Comunitaria?",
    deskConsentBody: "Solo se envía esta solicitud pública fija. No incluye nombre, lista de documentos ni fecha de visita.",
    deskDeclined: "Contacto rechazado. La disponibilidad en vivo es desconocida.",
    deskError: "No se pudo contactar a la Mesa Comunitaria. La disponibilidad en vivo es desconocida.",
    deskSource: "Origen", allow: "Permitir una vez", decline: "Rechazar",
    deskChange: "Simular agregar una sesión de firma", deskStale: "Simular una edición obsoleta (versión 0)", deskReset: "Restaurar horario base",
    deskWindowNote: "Se abre la ventana de confirmación de la propia Mesa Comunitaria. Es el único sitio que puede hacer este cambio ficticio de horario.",
    usable: "Sirve", tooOld: "Muy vieja", afterVisit: "Después de la visita", daysBefore: "días antes de la visita",
    printTitle: "Hoja imprimible", printLede: "Una página para ti o para el personal. No se imprime el chat ni circunstancias no seleccionadas.",
    printFull: "Lista completa", printDiscreet: "Solo el próximo paso (discreta)", doPrint: "Imprimir esta página",
    printHint: "La hoja está medida para una página en Carta y A4. Revisa la vista de impresión de tu navegador.",
    rehearseTitle: "Ensaya una cita", rehearseLede: "Una simulación etiquetada que hace una pregunta a la vez. No pide datos de identidad.",
    start: "Empezar práctica", restart: "Reiniciar", simulated: "Representante simulado", you: "Tú",
    answerYes: "Sí", answerNo: "No", answerUnsure: "No estoy seguro", skip: "Omitir", stop: "Parar",
    readiness: "Lista de preparación", applyPractice: "Usar estas respuestas en mi plan", practiceNote: "La práctica no cambia nada salvo que lo confirmes.",
    voiceTitle: "Pulsar para hablar", voiceLede: "Actívalo primero. Explica el uso del micrófono, prefiere el reconocimiento en el dispositivo y permite editar la transcripción.",
    voiceConsent: "Usar el micrófono para el ensayo y la navegación (pulsar para hablar)", voiceRemote: "Permitir procesamiento remoto si el reconocimiento en el dispositivo no está verificado",
    voiceStart: "Pulsa para hablar", voiceStop: "Dejar de escuchar", voiceTranscript: "Transcripción (editable)", useAnswer: "Usar como respuesta", useCommand: "Ejecutar comando",
    voiceUnsupported: "Este navegador no tiene reconocimiento de voz. La práctica por texto funciona normal.",
    voiceRemoteNeeded: "Este navegador no verificó el reconocimiento en el dispositivo. Marca el consentimiento remoto o sigue con texto.",
    voicePermission: "Se negó el permiso del micrófono. La práctica por texto funciona normal.",
    voiceChecking: "Revisando soporte de voz…", onDevice: "Reconocimiento en el dispositivo", remoteOnly: "Solo reconocimiento remoto", voiceConfirm: "La transcripción se aplica solo después de que la confirmes abajo.",
    speechTitle: "Guía hablada con subtítulos", speechLede: "Indicaciones genéricas revisadas con subtítulos. El texto siempre funciona; no se habla nada personal.",
    play: "Reproducir", pause: "Pausa", slower: "Más lento (0.75×)", replay: "Repetir", stopSpeech: "Detener voz", caption: "Subtítulo",
    speechUnavailable: "Este navegador no tiene síntesis de voz. Los subtítulos siguen disponibles.",
    speechEnginePlugin: "El complemento Sound está en uso para la guía hablada.",
    speechEngineBrowser: "El complemento Sound no está disponible: se mantiene el modo texto. La guía hablada usa la síntesis de voz del navegador cuando está disponible.",
    speechEngineNone: "El complemento Sound no está disponible y este navegador no tiene síntesis de voz. Los subtítulos siguen visibles y todo funciona en silencio.",
    promptGroup: "Indicación",
    recordsTitle: "Guía de registros y verificación entre sitios", recordsLede: "Las reglas de emisión son aparte de los puntos de IDNYC. La Guía de registros es su propio sitio y asistente.",
    openGuide: "Abrir la Guía de registros", issuanceLocal: "Datos de emisión revisados en este Planificador",
    handoffTitle: "Verificación con consentimiento de la Guía de registros", handoffRegion: "Región emisora del acta",
    handoffDestination: "Destino", handoffRequest: "Solicitud pública fija completa", handoffAsk: "Preguntar a la Guía de registros",
    handoffConsentTitle: "¿Contactar a la Guía de registros?", handoffConsentBody: "La solicitud completa de arriba se envía al destino indicado. No incluye nada personal.",
    handoffAgreed: "La Guía de registros coincide con las reglas revisadas.", handoffConflict: "Se encontró un conflicto. Confirma con el personal antes de actuar.",
    handoffSnapshot: "Copia local etiquetada (no se contactó o el sitio falló).", handoffDeclined: "Rechazaste el contacto. Se muestra la copia local etiquetada.",
    handoffMeta: "Origen, fecha de revisión y versión", region: "Región",
    labTitle: "Laboratorio de barreras y de paquetes de reglas", barrierIntro: "12 casos ficticios fijos contra el horario base y el horario ficticio revisado. No es una encuesta ni una afirmación de impacto poblacional.",
    before: "Antes", after: "Después", open: "Abierta", blocked: "Bloqueada", changed: "Cambió", unchanged: "Sin cambio",
    barrierCounts: "Conteos", improved: "Mejoró", worsened: "Empeoró", whyBlocked: "Motivo",
    rulePack: "Laboratorio de paquetes de reglas (aislado)", rulePackLede: "Edita JSON de solo datos. La vista previa usa solo este texto; al salir se restaura el Planificador.",
    validatePreview: "Validar y previsualizar", loadTemplate: "Cargar plantilla", loadMalformed: "Cargar muestra con errores", exitSandbox: "Salir del entorno",
    errors: "Errores de validación", previewFees: "Tarifas en la moneda del paquete", baselineFees: "Base de Irlanda (EUR)", examples: "Resultados de ejemplo",
    installedTitle: "Instalar en tu teléfono", installBody: "iOS Safari: Compartir y luego Agregar a pantalla de inicio. Android Chrome: menú y luego Instalar aplicación o Agregar a pantalla de inicio.",
    installBtn: "Instalar aplicación",
    askTitle: "Pregunta al asistente", askLede: "El asistente responde desde reglas publicadas con herramientas de solo lectura. No ve tus selecciones ni actúa por ti.",
    askNote: "El chat escrito va al proveedor de modelo que elijas abajo en los ajustes de IA. Las selecciones del formulario, el historial y las solicitudes a socios que apruebes nunca incluyen tu nombre ni tus documentos.",
    goChat: "Ir al asistente",
    testsTitle: "Ejecutar las comprobaciones del navegador", testsLede: "Comprueba reglas, solver, visitas, mesa ficticia, laboratorio y paquete de reglas sin clave de IA.",
    runChecks: "Ejecutar comprobaciones", passed: "aprobadas", failed: "fallidas", checks: "pruebas",
    offlineBadge: "Sin conexión — solo reglas revisadas", onlineBadge: "En línea", updateReady: "Hay una versión nueva lista.", updateNow: "Actualizar ahora",
    sourcesFooter: "Fuentes y fechas de revisión", reviewedOn: "Reglas revisadas",
    resetDone: "Sesión reiniciada. Tus selecciones se borraron.", practiceApplied: "Respuestas aplicadas a tu plan.", previewApplied: "Cambio aplicado.",
    yes: "Sí", no: "No", notAnswered: "Sin responder", add: "Agregar", remove: "Quitar", proofType: "Tipo", date: "Fecha",
    original: "Original (no copia)", nameMatch: "Muestra mi nombre", addressMatch: "Muestra mi dirección actual",
    birthEligible: "Elegibilidad (responde sí o no)", bornInNyc: "Nací en la ciudad de Nueva York (los cinco condados)", adult: "Tengo 18 años o más y pido mi propio registro", onRecord: "Mi nombre aparece en el registro",
    cat1: "Tengo una identificación vigente con foto y firma de Categoría 1", mailAccess: "Puedo recibir correo en esa dirección", paymentOk: "Puedo pagar sin efectivo (tarjeta, cheque o giro postal)",
    lookupConsent: "Doy consentimiento para una consulta de registros de IDNYC (opcional; no garantizada)", lookupDetail: "Consulta de registros",
    proofsTitle: "Dos comprobantes de dirección actual (Categoría 2)", proofHint: "Cada uno debe ser original, mostrar tu nombre y dirección, y estar fechado dentro de 60 días. Se permiten facturas distintas del mismo tipo; un duplicado del mismo documento no.",
    addProof: "Agregar comprobante", noProofs: "Aún no hay comprobantes.", validProofs: "comprobantes válidos", duplicate: "Duplicado", expiredProof: "Vencido o no válido",
    routes: "Rutas", routeReady: "Lista", routeBlocked: "Bloqueada", feeIn: "Tarifa",
    birthFees: "Tarifas y pagos actuales de NYC Health", certTitle: "Estado del acta", paymentNoCash: "No se acepta efectivo.",
    online: "En línea por VitalChek", steps: "Pasos", staffFacts: "Contactos y fuentes oficiales",
    sampleReplay: "Repetición", sampleFocus: "Este paso muestra", oneTap: "Usa Siguiente y Anterior para recorrer la repetición.",
  },
};

// Draft translations for the additional languages are merged over the reviewed
// English and Spanish strings. Detailed rule text keeps its own en/es values and
// falls back to English until a human reviewer approves a translation.
for (const [code, strings] of Object.entries(UI_EXTRA)) {
  UI[code] = { ...UI.en, ...(UI[code] || {}), ...strings };
}

const UI_LANGS = [
  { id: "en", label: "EN" },
  { id: "es", label: "ES" },
  { id: "ar", label: "العربية" },
  { id: "zh", label: "中文" },
  { id: "fr", label: "FR" },
  { id: "bn", label: "বাংলা" },
];
const RTL_LANGS = new Set(["ar", "he", "fa", "ur"]);
const SUPPORTED_LANGS = new Set(UI_LANGS.map(item => item.id));

export function normalizeLang(value) {
  const base = String(value || "").toLowerCase().split(/[-_]/)[0];
  return SUPPORTED_LANGS.has(base) ? base : "en";
}

export function dirFor(lang) {
  return RTL_LANGS.has(lang) ? "rtl" : "ltr";
}

const VIEWS = ["plan", "route", "visit", "print", "rehearse", "records", "lab", "help", "replay", "ask"];

const state = {
  lang: "en",
  mode: "personal",
  view: "plan",
  session: createSession(),
  sampleSession: sampleSession(0),
  sampleStep: 0,
  sampleIssuer: "ie",
  preview: null,
  today: todayIso(),
  printMode: "full",
  desk: {
    baseline: cloneSchedule(DESK_BASELINE),
    schedule: cloneSchedule(DESK_BASELINE),
    remote: null,
    remoteSource: null,
    status: "idle",
    consent: null,
    changeStatus: "none",
    changeMessage: null,
  },
  handoff: { region: "ie", consent: null, result: null, busy: false },
  issuanceRegion: "ie",
  rehearsal: createRehearsal("idnyc"),
  voice: {
    checked: false, supported: false, onDeviceApi: false, localStatus: "unknown",
    consent: false, remoteConsent: false, listening: false, controller: null,
    transcript: "", edit: "", error: null, message: null,
  },
  speech: { promptId: "navPlan", rate: 1, caption: "", captionLang: "", playing: false, paused: false, unavailable: false },
  pack: { text: JSON.stringify(RULE_PACK_TEMPLATE, null, 2), result: null, error: null },
  tests: { results: null, running: false },
  offline: { online: typeof navigator !== "undefined" ? navigator.onLine : true, updateReady: false },
  install: { prompt: null, installed: false },
  help: { borough: "", language: "", need: "", consent: false, status: "idle", message: null, data: null, source: null, query: HELP_FIXED_REQUEST },
  replay: { changeId: ILLUSTRATIVE_CHANGES[0].id },
  reminders: { downloaded: false, message: null },
};

const ui = key => UI[state.lang][key] ?? UI.en[key] ?? key;

function currentSession() {
  return state.mode === "sample" ? state.sampleSession : state.session;
}

function stopListening() {
  if (state.voice.controller) {
    try { state.voice.controller.stop(); } catch { /* no-op */ }
  }
  state.voice.controller = null;
  state.voice.listening = false;
}

// Resets and language switches stop any spoken guidance and its caption.
function stopSpeechPlayback() {
  stopSpeaking();
  state.speech.playing = false;
  state.speech.paused = false;
  state.speech.caption = "";
  state.speech.captionLang = "";
}

function resetCurrentSession() {
  stopListening();
  stopSpeechPlayback();
  state.preview = null;
  state.reminders = { downloaded: false, message: null };
  state.help = { ...state.help, borough: "", language: "", need: "", consent: false, status: "idle", message: null, data: null, source: null };
  if (state.mode === "sample") {
    state.sampleStep = 0;
    state.sampleIssuer = "ie";
    state.sampleSession = sampleSession(0);
  } else {
    state.session = createSession();
    state.rehearsal = createRehearsal(state.rehearsal.scriptId);
  }
  state.desk.schedule = cloneSchedule(state.desk.baseline);
  state.desk.changeStatus = "none";
  state.desk.changeMessage = null;
  toast(ui("resetDone"));
  render();
}

let toastTimer = null;
function toast(message) {
  const el = $("toast");
  if (!el) return;
  el.classList.add("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

// ---------------------------------------------------------------------------
// Small UI builders
// ---------------------------------------------------------------------------

function btn(label, action, opts = {}) {
  return h("button", {
    type: "button",
    class: opts.class || "",
    "data-action": action,
    "data-value": opts.value,
    id: opts.id,
    disabled: opts.disabled || null,
    "aria-pressed": opts.pressed === undefined ? null : String(opts.pressed),
  }, label);
}

function pill(text, cls = "") {
  return h("span", { class: `pill ${cls}` }, text);
}

function sourceLink(source) {
  if (!source) return null;
  return h("a", { class: "source-link", href: source.url, target: "_blank", rel: "noreferrer" }, `${pick(state.lang, source.label)} ↗`);
}

function callout(kind, title, ...body) {
  return h("div", { class: `callout ${kind}` }, title ? h("strong", {}, title) : null, ...body);
}

function field(labelText, control) {
  return h("label", { class: "field" }, labelText, control);
}

function yesNoSelect(value, changeName, dataAttrs = {}) {
  const select = h("select", { "data-change": changeName, ...dataAttrs }, 
    h("option", { value: "" }, ui("notAnswered")),
    h("option", { value: "yes" }, ui("yes")),
    h("option", { value: "no" }, ui("no")),
  );
  select.value = value === true ? "yes" : value === false ? "no" : "";
  return select;
}

function nextStepCard(text, source) {
  return h("div", { class: "next", role: "status", "aria-live": "polite" },
    h("svg", { class: "line", viewBox: "0 0 24 24", "aria-hidden": "true" },
      h("circle", { cx: "12", cy: "12", r: "9" }), h("path", { d: "M8 12h8m-4-4 4 4-4 4" })),
    h("div", {}, h("h3", {}, ui("nextStep")), h("p", {}, text), source ? sourceLink(source) : null),
  );
}

function meter(have, need) {
  const box = h("span", { class: "meter", "aria-hidden": "true" });
  for (let i = 0; i < need; i += 1) {
    box.append(h("span", { class: i < have ? "filled" : "" }));
  }
  return box;
}

function sourceFor(key) {
  return SOURCES[key];
}

function reviewStamp(version) {
  return h("p", { class: "small muted" }, `${ui("reviewedOn")} ${formatDate(state.lang, REVIEWED)} · ${version}`);
}

// ---------------------------------------------------------------------------
// Chrome: tabs, language, offline status, footer
// ---------------------------------------------------------------------------

function renderChrome() {
  const tabs = $("tabs");
  clear(tabs);
  for (const view of VIEWS) {
    tabs.append(h("button", {
      type: "button", class: "tab", "data-action": "view", "data-value": view,
      "aria-current": state.view === view ? "page" : null,
    }, ui(view)));
  }
  for (const lang of UI_LANGS) {
    const button = $(`lang-${lang.id}`);
    if (button) button.setAttribute("aria-pressed", String(state.lang === lang.id));
  }
  document.documentElement.lang = state.lang;
  document.documentElement.dir = dirFor(state.lang);
  const net = $("net-status");
  net.textContent = state.offline.online ? ui("onlineBadge") : ui("offlineBadge");
  net.classList.toggle("offline", !state.offline.online);
  const updateBar = $("update-bar");
  updateBar.hidden = !state.offline.updateReady;
  if (state.offline.updateReady) {
    $("update-text").textContent = ui("updateReady");
    $("update-apply").textContent = ui("updateNow");
  }
  const footer = $("footer-sources");
  clear(footer);
  footer.append(h("span", { class: "small muted" }, `${ui("sourcesFooter")}:`));
  for (const key of ["calculator", "k311", "locations", "dohOrdering", "dohFees"]) {
    footer.append(sourceLink(SOURCES[key]));
  }
  footer.append(h("span", { class: "small muted" }, `${ui("reviewedOn")} ${formatDate(state.lang, REVIEWED)}`));
  if (ui("translationDraft")) footer.append(h("p", { class: "small muted", id: "translation-draft" }, ui("translationDraft")));
}

function render() {
  renderChrome();
  const active = document.activeElement;
  const focusId = active && active.id ? active.id : null;
  const view = $("view");
  clear(view);
  if (state.view === "plan") view.append(renderPlan());
  else if (state.view === "route") view.append(renderRoute());
  else if (state.view === "visit") view.append(renderVisit());
  else if (state.view === "print") view.append(renderPrint());
  else if (state.view === "rehearse") view.append(renderRehearse());
  else if (state.view === "records") view.append(renderRecords());
  else if (state.view === "lab") view.append(renderLab());
  else if (state.view === "help") view.append(renderHelp());
  else if (state.view === "replay") view.append(renderReplay());
  else view.append(renderAsk());
  renderPrintMirror();
  if (focusId) {
    const target = document.getElementById(focusId);
    if (target && typeof target.focus === "function") target.focus();
  }
}

function viewHead(title, lede) {
  return h("div", { class: "view-head" }, h("h1", {}, title), h("p", {}, lede));
}

function renderPrintMirror() {
  const mirror = $("print-sheet");
  clear(mirror);
  if (state.view !== "print") return;
  const model = buildPrintModel({
    session: currentSession(), lang: state.lang, mode: state.printMode,
    refDate: visitReference(currentSession(), state.today),
  });
  mirror.append(renderPrintSheet(model));
}

// ---------------------------------------------------------------------------
// Plan view
// ---------------------------------------------------------------------------

function renderModeSwitch() {
  const wrap = h("div", { class: "subtabs", role: "group", "aria-label": ui("sample") });
  wrap.append(
    btn(ui("personal"), "mode", { value: "personal", pressed: state.mode === "personal" }),
    btn(ui("sample"), "mode", { value: "sample", pressed: state.mode === "sample" }),
  );
  return wrap;
}

function renderSampleBar() {
  const bar = h("div", { class: "panel stack" },
    callout("info", ui("sampleModeNote"), h("p", {}, ui("oneTap"))),
  );
  const steps = h("div", { class: "pill-row", style: "display:flex;gap:6px;flex-wrap:wrap" });
  for (const step of SAMPLE_STEPS) {
    steps.append(btn(`${step.id + 1}. ${pick(state.lang, step.title)}`, "sample-step", {
      value: String(step.id), pressed: state.sampleStep === step.id, class: "btn-small btn-ghost",
    }));
  }
  bar.append(steps);
  const nav = h("div", { class: "btn-row", style: "display:flex;gap:8px;flex-wrap:wrap" });
  nav.append(
    btn(ui("prev"), "sample-prev", { class: "btn-ghost btn-small", disabled: state.sampleStep <= 0 }),
    btn(ui("next"), "sample-next", { class: "btn-secondary btn-small", disabled: state.sampleStep >= SAMPLE_STEPS.length - 1 }),
    btn(ui("resetSample"), "sample-reset", { class: "btn-ghost btn-small" }),
  );
  bar.append(nav);
  return bar;
}

function renderPlan() {
  const wrap = h("div", { class: "stack" });
  wrap.append(viewHead(ui("planTitle"), ui("planLede")));
  wrap.append(renderModeSwitch());
  if (state.mode === "sample") {
    wrap.append(renderSampleBar());
    wrap.append(renderSamplePanel());
    wrap.append(renderInstallCard());
    return wrap;
  }
  const session = currentSession();
  if (state.mode === "personal") {
    const goals = h("div", { class: "subtabs", role: "group", "aria-label": ui("planTitle") });
    goals.append(
      btn(ui("goalIdnyc"), "goal", { value: "idnyc", pressed: session.goal === "idnyc" }),
      btn(ui("goalBirth"), "goal", { value: "birth-certificate", pressed: session.goal === "birth-certificate" }),
    );
    wrap.append(goals);
  }
  if (session.goal === "birth-certificate" && state.mode === "personal") {
    wrap.append(renderBirthPlanner(session));
  } else {
    wrap.append(renderIdnycPlanner(session));
  }
  wrap.append(renderInstallCard());
  return wrap;
}

function renderInstallCard() {
  const canPrompt = Boolean(state.install.prompt) && !state.install.installed;
  return h("div", { class: "panel stack" },
    h("h2", {}, ui("installedTitle")),
    h("p", { class: "hint" }, ui("installBody")),
    canPrompt ? btn(ui("installBtn"), "install", { class: "btn-secondary" }) : null,
  );
}

function renderIdnycPlanner(session) {
  const readOnly = state.mode === "sample";
  const refDate = visitReference(session, state.today);
  const result = evaluateIdnyc(session, state.lang, refDate);
  const layout = h("div", { class: "planner" });
  const left = h("div", { class: "stack" });
  const right = h("div", { class: "stack" });

  const docsSection = h("section", { class: "panel stack", "aria-labelledby": "docs-heading" });
  docsSection.append(h("div", { class: "section-heading" },
    h("h2", { id: "docs-heading" }, ui("yourDocs")),
    btn(readOnly ? ui("resetSample") : ui("reset"), "reset", { class: "btn-ghost btn-small" }),
  ));
  docsSection.append(h("p", { class: "hint" }, ui("hintDocs")));

  const groups = [["both", "bothDocs"], ["identity", "identityDocs"], ["residency", "residencyDocs"]];
  for (const [group, labelKey] of groups) {
    const list = DOCUMENTS.filter(doc => doc.group === group);
    if (!list.length) continue;
    docsSection.append(h("h3", {}, ui(labelKey)));
    const docList = h("div", { class: "grid" });
    for (const doc of list) {
      docList.append(renderDocItem(session, doc, readOnly, refDate));
    }
    docsSection.append(docList);
  }
  docsSection.append(h("p", { class: "privacy" }, h("span", {}, "🔒"), " ", state.lang === "es"
    ? "Tus selecciones quedan en esta pestaña y no se guardan."
    : "Your selections stay in this tab and are not saved."));
  left.append(docsSection);
  left.append(renderAddressRoutes(session, readOnly, refDate));

  right.append(renderIdnycSummary(session, result));
  layout.append(left, right);
  return layout;
}

function renderDocItem(session, doc, readOnly, refDate) {
  const itemState = session.docs[doc.id] || {};
  const id = `doc-${doc.id}`;
  const checkbox = h("input", {
    type: "checkbox", id, checked: itemState.held ? true : null, disabled: readOnly || null,
    "data-change": readOnly ? null : "docHeld", "data-doc": doc.id,
  });
  const creditBits = [];
  if (doc.identity) creditBits.push(`${doc.identity} ${state.lang === "es" ? "puntos de identidad" : "identity points"}`);
  if (doc.residency) creditBits.push(`${doc.residency} ${state.lang === "es" ? "punto de residencia" : "residency point"}`);
  if (doc.photo) creditBits.push(state.lang === "es" ? "Foto" : "Photo");
  if (doc.dob) creditBits.push(state.lang === "es" ? "Fecha de nacimiento" : "Date of birth");
  const label = h("label", { class: "check-card" },
    checkbox,
    h("span", {},
      h("strong", {}, pick(state.lang, doc.name)),
      h("span", { class: "detail" }, pick(state.lang, doc.detail)),
      h("span", { class: "credit" }, creditBits.join(" · ")),
    ),
  );
  const wrap = h("div", {}, label);

  if (itemState.held) {
    const extra = h("div", { class: "doc-extra" });
    if (doc.variants) {
      const select = h("select", { "data-change": "docVariant", "data-doc": doc.id, disabled: readOnly || null, "aria-label": pick(state.lang, doc.name) });
      for (const variant of doc.variants) {
        const option = h("option", { value: variant.id }, pick(state.lang, variant.label));
        if ((itemState.variant || doc.variants[0].id) === variant.id) option.selected = true;
        select.append(option);
      }
      extra.append(h("label", { class: "field" }, pick(state.lang, { en: "Document version", es: "Versión del documento" }), select));
      const variant = doc.variants.find(v => v.id === (itemState.variant || doc.variants[0].id));
      if (variant && variant.accepted === false) {
        extra.append(callout("warn", null, pick(state.lang, variant.why)));
      }
    }
    if (doc.date) {
      const input = h("input", {
        type: "date", id: `date-${doc.id}`, value: itemState.date || "", disabled: readOnly || null,
        "data-change": "docDate", "data-doc": doc.id,
      });
      extra.append(h("label", { class: "field" }, pick(state.lang, doc.date.label), input));
    }
    if (extra.childNodes.length) wrap.append(extra);
  }
  return wrap;
}

function renderAddressRoutes(session, readOnly, refDate) {
  const panel = h("section", { class: "panel stack", "aria-labelledby": "address-heading" });
  panel.append(h("h2", { id: "address-heading" }, ui("address")));
  panel.append(h("p", { class: "hint" }, ui("addressHint")));

  const group = h("div", { class: "grid", role: "radiogroup", "aria-labelledby": "address-heading" });
  for (const routeId of ["none", "idnyc8", "idnyc9"]) {
    const route = ADDRESS_ROUTES[routeId];
    const radio = h("input", {
      type: "radio", name: "addressRoute", value: routeId, checked: session.addressRoute === routeId ? true : null,
      disabled: readOnly || null, id: `route-${routeId}`, "data-change": "addressRoute",
    });
    const card = h("label", { class: "check-card", for: `route-${routeId}` },
      radio,
      h("span", {},
        h("strong", {}, pick(state.lang, route.title)),
        h("span", { class: "detail" }, pick(state.lang, route.summary)),
        route.limitations ? h("span", { class: "detail" }, pick(state.lang, route.limitations)) : null,
      ),
    );
    group.append(card);
    if (session.addressRoute === routeId && routeId !== "none") {
      group.append(renderAddressFields(session, route, readOnly, refDate));
    }
  }
  panel.append(group);
  const route = session.addressRoute !== "none" ? ADDRESS_ROUTES[session.addressRoute] : null;
  if (route) {
    panel.append(h("p", { class: "small muted" }, pick(state.lang, route.signatureNote)));
    panel.append(h("p", { class: "small" }, pick(state.lang, route.noIdentity)));
    const links = h("div", { class: "sources" }, sourceLink(route.source), sourceLink(route.guideSource));
    panel.append(links);
  }
  return panel;
}

function renderAddressFields(session, route, readOnly, refDate) {
  const is8 = route.id === "idnyc8";
  const answer = is8 ? session.address8 : session.address9;
  const box = h("div", { class: "card stack" });
  for (const question of route.questions) {
    const key = question.key;
    const id = `addr-${route.id}-${key}`;
    if (question.kind === "number") {
      const input = h("input", {
        type: "number", id, min: String(question.min ?? 0), max: String(question.max ?? 3650), value: answer[key] ?? "",
        disabled: readOnly || null, "data-change": is8 ? "address8Field" : "address9Field", "data-key": key,
      });
      box.append(field(pick(state.lang, question.label), input));
    } else if (question.kind === "date") {
      const input = h("input", {
        type: "date", id, value: answer[key] || "", disabled: readOnly || null,
        "data-change": is8 ? "address8Field" : "address9Field", "data-key": key,
      });
      box.append(field(pick(state.lang, question.label), input));
    } else {
      const checkbox = h("input", {
        type: "checkbox", id, checked: answer[key] ? true : null, disabled: readOnly || null,
        "data-change": is8 ? "address8Field" : "address9Field", "data-key": key,
      });
      box.append(h("label", { class: "inline-check" }, checkbox, h("span", {}, pick(state.lang, question.label))));
    }
  }
  const evaluation = evaluateIdnyc(session, state.lang, refDate).address;
  if (evaluation.problems.length) {
    const list = h("ul", { class: "list-tight" });
    for (const problem of evaluation.problems) list.append(h("li", {}, pick(state.lang, problem.text)));
    box.append(callout("warn", state.lang === "es" ? "Bloqueada por ahora" : "Blocked for now", list));
  } else {
    box.append(callout("ok", null, state.lang === "es" ? "La carta cumple las reglas revisadas." : "The letter meets the reviewed rules."));
  }
  if (evaluation.window && evaluation.window.days !== null && evaluation.window.days !== undefined) {
    box.append(h("p", { class: "small muted" }, state.lang === "es"
      ? `Firmada ${evaluation.window.days} días antes de la fecha de referencia. Ventana: ${evaluation.window.limit} días.`
      : `Signed ${evaluation.window.days} days before the reference date. Window: ${evaluation.window.limit} days.`));
  }
  return box;
}

function renderIdnycSummary(session, result) {
  const panel = h("section", { class: "panel summary stack", "aria-labelledby": "req-heading" });
  panel.append(h("h2", { id: "req-heading" }, ui("summary")));
  const dl = h("dl", { role: "list" });
  for (const requirement of result.evaluation.requirements) {
    if (requirement.key === "identity" || requirement.key === "residency") {
      const total = result.evaluation.totals[requirement.key];
      const row = h("div", { class: "points" },
        h("dt", {}, ui(requirement.key)),
        h("dd", {}, `${total} / ${requirement.need} ${state.lang === "es" ? "puntos" : requirement.need === 1 ? "point" : "points"}`),
      );
      row.append(meter(total, requirement.need));
      dl.append(row);
    } else {
      const met = requirement.met;
      const row = h("div", { class: "check" },
        h("dt", {}, requirement.key === "photo" ? ui("photo") : ui("dob")),
        h("dd", { class: met ? "met" : "" }, met ? (state.lang === "es" ? "Incluida" : "Included") : ui("missing")),
      );
      dl.append(row);
    }
  }
  panel.append(dl);
  const totalRow = h("p", { class: "small muted" }, `${ui("total")}: ${result.evaluation.totals.total} / ${PLANNER_PACK.required.total}`);
  panel.append(totalRow);
  panel.append(nextStepCard(pick(state.lang, result.nextStep), null));

  if (result.rejected.length) {
    const box = h("div", { class: "stack" });
    box.append(h("h3", {}, ui("rejectedTitle")));
    for (const item of result.rejected) {
      box.append(callout("warn", null, pick(state.lang, item.reason), sourceLink(item.source)));
    }
    panel.append(box);
  }

  if (result.missing) {
    const missingBox = h("div", { class: "stack" });
    missingBox.append(h("h3", {}, ui("missingTitle")));
    missingBox.append(callout("info", null, h("p", {}, pick(state.lang, result.missing.text)), 
      h("p", { class: "small" }, `${ui("why")}: ${pick(state.lang, result.missing.why)}`), sourceLink(result.missing.source)));
    if (result.missing.question) {
      missingBox.append(h("h3", {}, ui("questionStaff")), h("p", { class: "small" }, pick(state.lang, result.missing.question)));
    }
    panel.append(missingBox);
  }

  if (result.ranked.length) {
    const ranked = h("div", { class: "stack" });
    ranked.append(h("h3", {}, ui("options")));
    for (const option of result.ranked) {
      const feeText = option.fee
        ? formatMoney(state.lang, option.fee.amount, option.fee.currency)
        : ui("unknownFee");
      ranked.append(h("div", { class: "card stack" },
        h("strong", {}, pick(state.lang, option.title)),
        h("p", { class: "small" }, pick(state.lang, option.why)),
        h("p", { class: "small muted" }, `${ui("prerequisites")}: ${pick(state.lang, option.prerequisites)}`),
        h("p", { class: "small muted" }, `${ui("outputs")}: ${pick(state.lang, option.outputs)}`),
        h("p", { class: "small muted" }, `${ui("validity")}: ${pick(state.lang, option.validity)}`),
        h("p", { class: "small" }, `${ui("visits")}: ${option.visits} · ${ui("fee")}: ${feeText}`),
        sourceLink(option.source),
      ));
    }
    panel.append(ranked);
  }

  panel.append(reviewStamp(PLANNER_PACK.version));
  panel.append(h("p", { class: "small muted" }, pick(state.lang, STAFF_FACTS.languageLine)));
  panel.append(h("p", { class: "small muted" }, pick(state.lang, STAFF_FACTS.freeTranslation)));
  return panel;
}

function renderSamplePanel() {
  const session = state.sampleSession;
  const result = evaluateIdnyc(session, state.lang, visitReference(session, SAMPLE_TODAY));
  const step = state.sampleStep;
  const box = h("div", { class: "panel stack" });
  const focusText = {
    0: {
      en: "The fictional passport expired about a year ago and counts 2 identity points. The bill gives 1 residency point. Photo and date of birth are covered. One identity point is missing.",
      es: "El pasaporte ficticio venció hace un año y vale 2 puntos de identidad. La factura da 1 punto de residencia. Foto y fecha de nacimiento están cubiertas. Falta un punto de identidad.",
    },
    1: {
      en: "The €5 HSE research copy is uncertified, so IDNYC's certified-copy rule rejects it. It adds no points and does not prove date of birth. Record the warning before paying.",
      es: "La copia de investigación de €5 del HSE no está certificada, así que la regla de copia certificada de IDNYC la rechaza. No suma puntos ni prueba la fecha de nacimiento. Anota la advertencia antes de pagar.",
    },
    2: {
      en: "The certified copy costs €20 plus €5 postage to New York (€25). It is a certified document and closes the gap: 3 identity points with photo and date of birth.",
      es: "La copia certificada cuesta €20 más €5 de envío a Nueva York (€25). Es un documento certificado y cierra la brecha: 3 puntos de identidad con foto y fecha de nacimiento.",
    },
    3: {
      en: "Before paying, check for a U.S. diploma (high school, equivalency or college). It counts 1 identity point and closes the gap with no purchase. The plan does not promise savings or approval.",
      es: "Antes de pagar, busca un diploma de EE. UU. (secundaria, equivalencia o universidad). Vale 1 punto de identidad y cierra la brecha sin comprar nada. El plan no promete ahorros ni aprobación.",
    },
    4: {
      en: "If the birth was registered in England or Wales, switch issuer: GRO charges £12.50, or £16 when an index reference is missing (search fee). Dispatch differs from delivery, unknown extras stay visible, and IDNYC acceptance points do not change.",
      es: "Si el nacimiento se registró en Inglaterra o Gales, cambia de emisor: GRO cobra £12.50, o £16 si falta la referencia del índice (búsqueda). El envío no es la entrega, los extras desconocidos quedan visibles y los puntos de IDNYC no cambian.",
    },
  }[step];
  box.append(h("h2", {}, `${ui("sampleFocus")}: ${pick(state.lang, SAMPLE_STEPS[step].title)}`));
  box.append(callout("info", null, h("p", {}, pick(state.lang, focusText))));
  box.append(renderIdnycSummary(session, result));
  if (step === 1 || step === 2 || step === 4) {
    box.append(renderIssuanceInline(state.sampleIssuer));
  }
  return box;
}

function renderIssuanceInline(regionId) {
  const box = h("div", { class: "stack" });
  const region = REGION_BY_ID[regionId];
  box.append(h("h3", {}, `${ui("issuanceLocal")}: ${pick(state.lang, region.name)}`));
  box.append(renderIssuanceRegion(region));
  return box;
}

function renderIssuanceRegion(region) {
  const box = h("div", { class: "card stack" });
  box.append(h("strong", {}, pick(state.lang, region.name)));
  box.append(h("p", { class: "small muted" }, pick(state.lang, region.issuer)));
  const list = h("ul", { class: "list-tight" });
  for (const fee of region.fees || []) {
    const li = h("li", {}, `${pick(state.lang, fee.label)} — ${formatMoney(state.lang, fee.amount, fee.currency)}`);
    if (fee.dispatch) li.append(h("span", { class: "small muted" }, ` · ${pick(state.lang, fee.dispatch)}`));
    list.append(li);
  }
  box.append(list);
  if (region.standardRoute) {
    box.append(h("p", { class: "small" }, `${pick(state.lang, region.standardRoute.label)} — ${formatMoney(state.lang, region.standardRoute.amount, region.standardRoute.currency)}. ${pick(state.lang, region.standardRoute.note)}`));
  }
  if (region.postage) {
    if (Array.isArray(region.postage)) {
      const postList = h("ul", { class: "list-tight" });
      for (const item of region.postage) {
        postList.append(h("li", {}, `${pick(state.lang, item.destination)} — ${formatMoney(state.lang, item.amount, item.currency)}`));
      }
      box.append(h("p", { class: "small muted" }, state.lang === "es" ? "Franqueo:" : "Postage:"), postList);
    } else {
      box.append(h("p", { class: "small muted" }, `${state.lang === "es" ? "Franqueo" : "Postage"}: ${pick(state.lang, region.postage)}`));
    }
  }
  if (region.dispatch) box.append(h("p", { class: "small muted" }, `${state.lang === "es" ? "Emisión" : "Dispatch"}: ${pick(state.lang, region.dispatch)}`));
  if (region.delivery) box.append(h("p", { class: "small muted" }, `${state.lang === "es" ? "Entrega" : "Delivery"}: ${pick(state.lang, region.delivery)}`));
  if (region.note) box.append(h("p", { class: "small muted" }, pick(state.lang, region.note)));
  if (region.acceptance) box.append(h("p", { class: "small" }, pick(state.lang, region.acceptance.note)));
  box.append(sourceLink(region.official));
  return box;
}

// ---------------------------------------------------------------------------
// Birth certificate goal
// ---------------------------------------------------------------------------

function renderBirthPlanner(session) {
  const refDate = visitReference(session, state.today);
  const result = evaluateBirth(session, state.lang, refDate);
  const layout = h("div", { class: "planner" });
  const left = h("div", { class: "stack" });
  const right = h("div", { class: "stack" });

  const eligibility = h("section", { class: "panel stack" });
  eligibility.append(h("h2", {}, state.lang === "es" ? "Elegibilidad" : "Eligibility"));
  eligibility.append(callout("plain", null, h("p", {}, BIRTH_CERT.eligibility)));
  eligibility.append(h("div", { class: "section-heading" }, h("h3", {}, ui("birthEligible")), btn(ui("reset"), "reset", { class: "btn-ghost btn-small" })));
  eligibility.append(field(ui("bornInNyc"), yesNoSelect(session.birth.bornInNyc, "birthField", { "data-key": "bornInNyc" })));
  eligibility.append(field(ui("adult"), yesNoSelect(session.birth.adult, "birthField", { "data-key": "adult" })));
  eligibility.append(field(ui("onRecord"), yesNoSelect(session.birth.onRecord, "birthField", { "data-key": "onRecord" })));
  eligibility.append(h("h3", {}, ui("lookupDetail")));
  eligibility.append(callout("plain", null, h("p", {}, BIRTH_CERT.lookup.detail),
    h("p", { class: "small muted" }, pick(state.lang, result.lookup.note)), sourceLink(BIRTH_CERT.lookup.source)));
  const lookupCheck = h("input", { type: "checkbox", id: "lookup-consent", checked: session.lookupConsent ? true : null, "data-change": "lookupConsent" });
  eligibility.append(h("label", { class: "inline-check" }, lookupCheck, h("span", {}, ui("lookupConsent"))));

  const proofs = h("section", { class: "panel stack" });
  proofs.append(h("h2", {}, ui("proofsTitle")));
  proofs.append(h("p", { class: "hint" }, ui("proofHint")));
  const cat1 = h("input", { type: "checkbox", id: "category1", checked: session.birth.category1 ? true : null, "data-change": "birthCheck", "data-key": "category1" });
  proofs.append(h("label", { class: "inline-check" }, cat1, h("span", {}, ui("cat1"))));
  proofs.append(h("p", { class: "small muted" }, pick(state.lang, BIRTH_CERT.category1.detail)));
  proofs.append(field(ui("mailAccess"), yesNoSelect(session.birth.mailAccess, "birthField", { "data-key": "mailAccess" })));
  proofs.append(field(ui("paymentOk"), yesNoSelect(session.birth.paymentOk, "birthField", { "data-key": "paymentOk" })));
  proofs.append(h("p", { class: "small" }, `${ui("validProofs")}: ${result.proofs.count} / 2`));

  if (!session.birth.proofs.length) proofs.append(h("p", { class: "small muted" }, ui("noProofs")));
  session.birth.proofs.forEach((proof, index) => {
    const status = result.proofs.items[index];
    const box = h("div", { class: "card stack" });
    const typeSelect = h("select", { "data-change": "proofField", "data-instance": proof.instance, "data-key": "type", "aria-label": ui("proofType") });
    for (const type of BIRTH_PROOF_TYPES) {
      const option = h("option", { value: type.id }, pick(state.lang, type.label));
      if (proof.type === type.id) option.selected = true;
      typeSelect.append(option);
    }
    box.append(field(ui("proofType"), typeSelect));
    box.append(field(ui("date"), h("input", {
      type: "date", value: proof.date || "", "data-change": "proofField", "data-instance": proof.instance, "data-key": "date",
    })));
    for (const key of ["original", "nameMatch", "addressMatch"]) {
      const check = h("input", {
        type: "checkbox", checked: proof[key] === false ? null : true, "data-change": "proofCheck",
        "data-instance": proof.instance, "data-key": key,
      });
      box.append(h("label", { class: "inline-check" }, check, h("span", {}, ui(key))));
    }
    if (status && !status.ok) {
      const list = h("ul", { class: "list-tight" });
      for (const reason of status.reasons) list.append(h("li", {}, pick(state.lang, reason)));
      box.append(callout("warn", status.duplicate ? ui("duplicate") : ui("expiredProof"), list));
    } else if (status && status.ok) {
      box.append(callout("ok", null, state.lang === "es" ? "Comprobante válido." : "Valid proof."));
    }
    box.append(btn(ui("remove"), "remove-proof", { value: proof.instance, class: "btn-ghost btn-small" }));
    proofs.append(box);
  });
  const addRow = h("div", { class: "pill-row", style: "display:flex;gap:6px;flex-wrap:wrap" });
  for (const type of BIRTH_PROOF_TYPES) {
    addRow.append(btn(`+ ${pick(state.lang, type.label)}`, "add-proof", { value: type.id, class: "btn-secondary btn-small" }));
  }
  proofs.append(addRow);
  proofs.append(sourceLink(BIRTH_CERT.category2.source));
  proofs.append(btn(ui("reset"), "reset", { class: "btn-ghost btn-small" }));

  const fees = h("section", { class: "panel stack" });
  fees.append(h("h2", {}, ui("birthFees")));
  for (const key of ["inPerson", "mail", "online"]) {
    const fee = BIRTH_CERT.fees[key];
    fees.append(callout("plain", `${formatMoney(state.lang, fee.total, fee.currency)} — ${key === "inPerson" ? (state.lang === "es" ? "en persona" : "in person") : key === "mail" ? (state.lang === "es" ? "por correo" : "by mail") : ui("online")}`, h("p", {}, pick(state.lang, fee.note))));
  }
  fees.append(h("p", { class: "small" }, BIRTH_CERT.inPerson));
  fees.append(h("p", { class: "small muted" }, BIRTH_CERT.mailRoute));
  fees.append(h("p", { class: "small muted" }, BIRTH_CERT.onlineRoute));
  fees.append(h("div", { class: "sources" }, sourceLink(SOURCES.dohFees), sourceLink(SOURCES.dohOrdering), sourceLink(SOURCES.dohAppointment)));
  fees.append(btn(ui("clearCert"), "clear-certificate", { class: "btn-ghost btn-small" }));
  fees.append(renderCertificateStatus(session));

  right.append(renderBirthSummary(session, result));

  const routes = h("section", { class: "panel stack" });
  routes.append(h("h2", {}, ui("routes")));
  for (const route of result.routes) {
    const card = h("div", { class: "card stack" });
    card.append(h("div", { class: "row between" },
      h("strong", {}, pick(state.lang, route.title)),
      pill(route.feasible ? ui("routeReady") : ui("routeBlocked"), route.feasible ? "ok" : "blocked"),
    ));
    card.append(h("p", { class: "small" }, `${ui("visits")}: ${route.visits} · ${ui("feeIn")}: ${formatMoney(state.lang, route.fee, route.currency)}`));
    card.append(h("p", { class: "small muted" }, pick(state.lang, route.outputs)));
    if (route.feasible) {
      const steps = h("ol", { class: "list-tight" });
      for (const step of route.steps) steps.append(h("li", {}, pick(state.lang, step)));
      card.append(h("h4", {}, ui("steps")), steps);
    } else if (route.reasons.length) {
      const list = h("ul", { class: "list-tight" });
      for (const reason of route.reasons) list.append(h("li", {}, pick(state.lang, reason)));
      card.append(callout("warn", null, list));
    }
    card.append(sourceLink(route.source));
    routes.append(card);
  }
  left.append(eligibility, proofs, fees);
  right.append(routes);
  layout.append(left, right);
  return layout;
}

function renderCertificateStatus(session) {
  const box = h("div", { class: "card stack" });
  box.append(h("h3", {}, ui("certTitle")));
  const cert = session.certificate || {};
  box.append(h("p", { class: "small" },
    `${state.lang === "es" ? "Pedida" : "Requested"}: ${cert.requested ? ui("yes") : ui("no")} · ${state.lang === "es" ? "Recibida" : "Received"}: ${cert.received ? ui("yes") : ui("no")}`));
  const row = h("div", { class: "btn-row", style: "display:flex;gap:6px;flex-wrap:wrap" });
  row.append(
    btn(ui("markRequested"), "mark-requested", { class: "btn-secondary btn-small" }),
    btn(ui("markReceived"), "mark-received", { class: "btn-secondary btn-small" }),
    btn(ui("clearCert"), "clear-certificate", { class: "btn-ghost btn-small" }),
  );
  box.append(row);
  box.append(h("p", { class: "small muted" }, state.lang === "es"
    ? "Un acta pedida no da puntos hasta marcarla como recibida."
    : "A requested certificate earns no points until you mark it received."));
  return box;
}

function renderBirthSummary(session, result) {
  const panel = h("section", { class: "panel summary stack" });
  panel.append(h("h2", {}, ui("summary")));
  panel.append(nextStepCard(pick(state.lang, result.nextStep), BIRTH_CERT.category2.source));
  if (result.eligibility.length) {
    const list = h("ul", { class: "list-tight" });
    for (const item of result.eligibility) list.append(h("li", {}, pick(state.lang, item.text)));
    panel.append(callout("warn", null, list));
  }
  if (result.proofs.items.length) {
    const problems = result.proofs.items.filter(item => !item.ok);
    if (problems.length) {
      const list = h("ul", { class: "list-tight" });
      for (const item of problems) {
        for (const reason of item.reasons) list.append(h("li", {}, pick(state.lang, reason)));
      }
      panel.append(callout("warn", null, list));
    }
  }
  if (!result.ready) {
    panel.append(h("h3", {}, ui("questionStaff")), h("p", { class: "small" }, pick(state.lang, result.question)));
  }
  panel.append(h("h3", {}, ui("lookupDetail")));
  panel.append(h("p", { class: "small" }, pick(state.lang, result.lookup.note), " ", sourceLink(result.lookup.source)));
  panel.append(reviewStamp(BIRTH_CERT.version));
  panel.append(h("p", { class: "small muted" }, BIRTH_CERT.lookup.detail));
  return panel;
}

// ---------------------------------------------------------------------------
// Route view
// ---------------------------------------------------------------------------

function buildRouteSteps(session) {
  const refDate = visitReference(session, state.today);
  const steps = [];
  if (session.goal === "birth-certificate") {
    const result = evaluateBirth(session, state.lang, refDate);
    if (!session.birth.bornInNyc || session.birth.bornInNyc === null || !session.birth.onRecord) {
      steps.push({ state: "missing", label: state.lang === "es" ? "Confirmar elegibilidad" : "Confirm eligibility", detail: state.lang === "es" ? "Nacimiento en NYC, 18 años o más, nombre en el registro." : "NYC birth, 18 or older, name on the record." });
    } else {
      steps.push({ state: "held", label: state.lang === "es" ? "Elegibilidad confirmada" : "Eligibility confirmed", detail: "" });
    }
    const proofs = result.proofs;
    steps.push({
      state: proofs.count >= 2 ? "held" : "missing",
      label: state.lang === "es" ? `Comprobantes de dirección (${proofs.count}/2)` : `Address proofs (${proofs.count}/2)`,
      detail: state.lang === "es" ? "Originales, con tu nombre y dirección, dentro de 60 días." : "Originals, your name and address, within 60 days.",
    });
    const readyRoute = result.routes.find(route => route.feasible);
    steps.push({
      state: readyRoute ? "held" : "missing",
      label: readyRoute ? pick(state.lang, readyRoute.title) : (state.lang === "es" ? "Elegir una ruta viable" : "Find a feasible route"),
      detail: readyRoute ? `${state.lang === "es" ? "Tarifa" : "Fee"} ${formatMoney(state.lang, readyRoute.fee, readyRoute.currency)} · ${readyRoute.visits} ${ui("visits").toLowerCase()}` : "",
    });
    if (session.certificate?.received) {
      steps.push({ state: "received", label: state.lang === "es" ? "Acta recibida" : "Certificate received", detail: state.lang === "es" ? "Cuenta como acta de nacimiento de EE. UU. (2 puntos, fecha de nacimiento)." : "Counts as a U.S. birth certificate (2 points, date of birth)." });
    } else if (session.certificate?.requested) {
      steps.push({ state: "requested", label: state.lang === "es" ? "Acta pedida" : "Certificate requested", detail: state.lang === "es" ? "Aún no da puntos." : "Earns no points yet." });
    } else {
      steps.push({ state: "missing", label: state.lang === "es" ? "Pedir el acta" : "Request the certificate", detail: "" });
    }
    if (session.visit.date) steps.push({ state: "planned", label: `${ui("visitDate")}: ${formatDate(state.lang, session.visit.date)}`, detail: ui("planned") });
    return steps;
  }

  const result = evaluateIdnyc(session, state.lang, refDate);
  for (const item of result.evaluation.perDoc) {
    const isLetter = item.doc.id.endsWith("-letter");
    if (isLetter && result.address.chosen && !result.address.valid) {
      steps.push({ state: "missing", label: pick(state.lang, item.doc.name), detail: pick(state.lang, result.address.problems[0]?.text || "") });
      continue;
    }
    const rejected = result.rejected.find(entry => entry.id === item.doc.id);
    steps.push({
      state: item.accepted && item.validity.ok ? "held" : "missing",
      label: pick(state.lang, item.doc.name) + (item.variant ? ` (${pick(state.lang, item.variant.label).toLowerCase()})` : ""),
      detail: rejected ? pick(state.lang, rejected.reason) : "",
    });
  }
  if (!result.evaluation.perDoc.length) {
    steps.push({ state: "missing", label: state.lang === "es" ? "Seleccionar documentos" : "Select documents", detail: state.lang === "es" ? "Marca lo que tienes en Plan." : "Tick what you have in Plan." });
  }
  if (result.missing?.suggestion) {
    steps.push({ state: "missing", label: pick(state.lang, result.missing.suggestion.title), detail: `${pick(state.lang, result.missing.suggestion.outputs)} · ${ui("visits")}: ${result.missing.suggestion.visits}` });
  }
  if (session.certificate?.received) {
    steps.push({ state: "received", label: state.lang === "es" ? "Acta recibida" : "Certificate received", detail: "" });
  } else if (session.certificate?.requested) {
    steps.push({ state: "requested", label: state.lang === "es" ? "Acta pedida (sin puntos aún)" : "Certificate requested (no points yet)", detail: "" });
  }
  if (session.visit.date) {
    steps.push({ state: "planned", label: `${ui("visitDate")}: ${formatDate(state.lang, session.visit.date)}`, detail: state.lang === "es" ? "Propuesta, no reservada." : "Proposed, not booked." });
  }
  if (result.evaluation.met) {
    steps.push({ state: "received", label: state.lang === "es" ? "Ruta completa con estos documentos" : "Route complete with these documents", detail: state.lang === "es" ? "La agencia decide." : "The agency decides." });
  }
  return steps;
}

const STATE_LABEL = { held: "held", missing: "missing", requested: "requested", received: "received", planned: "planned" };

function renderRoute() {
  const session = currentSession();
  const wrap = h("div", { class: "stack" });
  wrap.append(viewHead(ui("routeTitle"), ui("routeLede")));
  const steps = buildRouteSteps(session);

  const mapBox = h("section", { class: "panel stack", "aria-labelledby": "map-heading" });
  mapBox.append(h("h2", { id: "map-heading" }, ui("map")));
  const map = h("ol", { class: "route-map", "aria-label": ui("map") });
  steps.forEach((step, index) => {
    const item = h("li", { class: `route-step ${step.state}` },
      h("span", { class: "dot", "aria-hidden": "true" }, String(index + 1)),
      h("div", {}, h("strong", {}, step.label), h("span", { class: "small muted" }, ` · ${ui(STATE_LABEL[step.state] || "planned")}`), step.detail ? h("p", { class: "small" }, step.detail) : null),
    );
    map.append(item);
    if (index < steps.length - 1) map.append(h("li", { class: "route-arrow", "aria-hidden": "true" }, "↓"));
  });
  mapBox.append(map);

  mapBox.append(h("h2", {}, ui("list")));
  const list = h("ol", { class: "route-list", "aria-label": ui("list") });
  for (const step of steps) {
    list.append(h("li", {}, `${step.label} — ${ui(STATE_LABEL[step.state] || "planned")}${step.detail ? `: ${step.detail}` : ""}`));
  }
  mapBox.append(list);
  wrap.append(mapBox);

  const controls = h("section", { class: "panel stack" });
  controls.append(h("h2", {}, ui("certTitle")));
  controls.append(renderCertificateStatus(session));
  wrap.append(controls);

  const previewBox = h("section", { class: "panel stack", "aria-labelledby": "preview-heading" });
  previewBox.append(h("h2", { id: "preview-heading" }, ui("previewTitle")));
  previewBox.append(h("p", { class: "hint" }, ui("previewLede")));
  const row = h("div", { class: "pill-row", style: "display:flex;gap:6px;flex-wrap:wrap" });
  for (const preview of PREVIEWS) {
    row.append(btn(pick(state.lang, preview.label), "preview", { value: preview.id, class: "btn-secondary btn-small" }));
  }
  previewBox.append(row);
  if (state.preview) {
    const diff = describePreviewDiff(session, state.preview.proposed, state.lang, visitReference(session, state.today));
    const bar = h("div", { class: "preview-bar" },
      h("h3", {}, `${state.lang === "es" ? "Vista previa" : "Preview"}: ${pick(state.lang, state.preview.label)}`),
      h("p", { class: "small" }, pick(state.lang, state.preview.describe)),
    );
    if (diff.length) {
      const list = h("ul", { class: "list-tight" });
      for (const change of diff) list.append(h("li", {}, pick(state.lang, change.text)));
      bar.append(list);
    } else {
      bar.append(h("p", { class: "small muted" }, state.lang === "es" ? "Sin cambios en los requisitos." : "No change to the requirements."));
    }
    bar.append(h("div", { class: "btn-row", style: "display:flex;gap:8px" },
      btn(ui("apply"), "apply-preview", { class: "btn-primary btn-small" }),
      btn(ui("discard"), "discard-preview", { class: "btn-ghost btn-small" }),
    ));
    previewBox.append(bar);
  }
  wrap.append(previewBox);
  wrap.append(callout("info", null, state.lang === "es"
    ? "Esta ruta completa funciona sin clave de IA y sin conexión a ningún socio."
    : "This whole route works without an AI key and without contacting any partner."));
  return wrap;
}

// ---------------------------------------------------------------------------
// Visit view
// ---------------------------------------------------------------------------

function renderVisit() {
  const session = currentSession();
  const wrap = h("div", { class: "stack" });
  wrap.append(viewHead(ui("visitTitle"), ui("visitLede")));

  const form = h("section", { class: "panel stack" });
  const boroughSelect = h("select", { "data-change": "visitBorough", id: "visit-borough" },
    h("option", { value: "" }, ui("allCenters")),
    ...BOROUGHS.map(item => h("option", { value: item.id }, pick(state.lang, item.label))),
  );
  boroughSelect.value = session.visit.borough || "";
  form.append(field(ui("borough"), boroughSelect));
  form.append(field(ui("visitDate"), h("input", {
    type: "date", id: "visit-date", value: session.visit.date || "", "data-change": "visitDate",
  })));
  form.append(h("p", { class: "small muted" }, pick(state.lang, VISIT_FACTS.appointmentNote)));
  wrap.append(form);

  const plan = visitPlan(session, state.lang, state.today);
  const dateInfo = plan.dateInfo;

  if (dateInfo) {
    const info = h("section", { class: "panel stack" });
    info.append(h("h2", {}, `${state.lang === "es" ? "Fecha propuesta" : "Proposed date"}: ${formatDate(state.lang, dateInfo.date, "long")} (${dateInfo.day})`));
    if (dateInfo.isClosedAll) {
      info.append(callout("warn", ui("closedNote"), h("p", { class: "small" }, state.lang === "es" ? "Esta fecha queda excluida; no es una reserva." : "This date is excluded; it is not a booking.")));
    } else {
      const list = h("div", { class: "grid" });
      for (const item of dateInfo.open) {
        list.append(h("div", { class: "card stack" },
          h("strong", {}, item.center.name),
          h("span", { class: "small muted" }, `${item.center.address} · ${item.center.hours}`),
          item.walkIn ? pill(state.lang === "es" ? "Sin cita publicado este día" : "Published walk-in this day", "ok") : pill(state.lang === "es" ? "Solo con cita" : "Appointment only"),
        ));
      }
      info.append(h("h3", {}, ui("openCenters")), list);
    }
    if (dateInfo.walkInCenters.length) {
      const walk = h("ul", { class: "list-tight" });
      for (const center of dateInfo.walkInCenters) walk.append(h("li", {}, `${center.name} — ${center.address}`));
      info.append(h("h3", {}, ui("walkInsToday")), walk);
    }
    if (dateInfo.next) {
      const nextRow = h("p", { class: "small" }, `${ui("nextOpen")}: ${formatDate(state.lang, dateInfo.next.date, "long")} (${nextRowCenters(dateInfo.next, state.lang)})`);
      info.append(nextRow);
    }
    if (dateInfo.nextWalkIn) {
      info.append(h("p", { class: "small" }, `${ui("nextWalkIn")}: ${formatDate(state.lang, dateInfo.nextWalkIn.date, "long")} (${nextRowCenters(dateInfo.nextWalkIn, state.lang)})`));
    }
    info.append(h("div", { class: "sources" }, sourceLink(SOURCES.appointment), sourceLink(SOURCES.locations), h("a", { href: SOURCES.appointment.url, target: "_blank", rel: "noreferrer" }, ui("appointmentLink"))));
    info.append(h("p", { class: "small muted" }, `${ui("reviewedOn")} ${formatDate(state.lang, REVIEWED)}. ${state.lang === "es" ? "Los horarios y cierres pueden cambiar." : "Hours and closures can change."}`));
    wrap.append(info);
  }

  const windows = h("section", { class: "panel stack" });
  windows.append(h("h2", {}, ui("windows")));
  windows.append(h("p", { class: "hint" }, pick(state.lang, VISIT_FACTS.windowNote)));
  if (!plan.windows.length) {
    windows.append(h("p", { class: "small muted" }, ui("windowNone")));
  } else {
    const table = h("div", { class: "table-wrap" });
    const rows = h("tbody");
    for (const item of plan.windows) {
      const status = item.window.ok === false ? pill(state.lang === "es" ? "Fuera de ventana" : "Stale", "blocked")
        : item.window.ok === true ? pill(state.lang === "es" ? "Válido" : "Valid", "ok")
          : pill(state.lang === "es" ? "Sin fecha" : "No date");
      rows.append(h("tr", {},
        h("td", {}, pick(state.lang, item.doc.name)),
        h("td", {}, item.entry.date ? formatDate(state.lang, item.entry.date) : "—"),
        h("td", {}, pick(state.lang, describeWindow(state.lang, item.window))),
        h("td", {}, status),
      ));
    }
    table.append(h("thead", {}, h("tr", {}, h("th", {}, state.lang === "es" ? "Documento" : "Document"), h("th", {}, ui("date")), h("th", {}, ui("validity")), h("th", {}, state.lang === "es" ? "Estado" : "Status"))), rows);
    windows.append(table);
  }
  if (plan.fragile.length) {
    windows.append(h("h3", {}, ui("fragileTitle")));
    const list = h("ul", { class: "list-tight" });
    for (const item of plan.fragile) list.append(h("li", {}, `${pick(state.lang, item.doc.name)} — ${item.daysLeft} ${state.lang === "es" ? "días de margen" : "days of margin"}`));
    windows.append(callout("warn", null, list));
  }
  if (plan.stale.length) {
    windows.append(h("h3", {}, ui("staleTitle")));
    windows.append(h("h3", {}, ui("suggestions")));
    if (plan.suggestions.length) {
      const list = h("ul", { class: "list-tight" });
      for (const suggestion of plan.suggestions) list.append(h("li", {}, pick(state.lang, suggestion.text), " ", sourceLink(suggestion.source)));
      windows.append(callout("bad", null, list));
    } else {
      windows.append(h("p", { class: "small muted" }, ui("noSuggestions")));
    }
  }
  wrap.append(windows);

  wrap.append(renderDeskPanel(session));
  wrap.append(renderBirthVisitPanel());
  wrap.append(renderRemindersPanel());
  return wrap;
}

function nextRowCenters(next, lang) {
  return next.centers.map(center => pick(lang, { en: center.name, es: center.name })).slice(0, 2).join(", ");
}

function renderDeskPanel(session) {
  const panel = h("section", { class: "panel stack desk-card", "aria-labelledby": "desk-heading" });
  panel.append(h("div", { class: "section-heading" },
    h("h2", { id: "desk-heading" }, ui("deskTitle")),
    pill(ui("deskFictional"), "fiction"),
  ));
  panel.append(h("p", { class: "small muted" }, pick(state.lang, DESK_BASELINE.note)));

  const schedule = state.desk.schedule;
  const visitDate = isIsoDate(session.visit.date) ? session.visit.date : SAMPLE_VISIT_DATE;
  const letterId = session.addressRoute === "idnyc9" ? "idnyc9" : session.addressRoute === "idnyc8" ? "idnyc8" : null;
  const tableBox = h("div", { class: "table-wrap" });
  const table = h("table");
  const head = h("thead", {}, h("tr", {},
    h("th", {}, state.lang === "es" ? "Sesión" : "Session"),
    h("th", {}, state.lang === "es" ? "Servicios" : "Services"),
    h("th", {}, ui("daysBefore")),
    h("th", {}, "IDNYC-8 (30)"),
    h("th", {}, "IDNYC-9 (14)"),
  ));
  const body = h("tbody");
  const sessions = (schedule.sessions || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  for (const item of sessions) {
    const usable8 = sessionUsability(schedule, "idnyc8", visitDate, 30, state.lang).find(row => row.session.id === item.id);
    const usable9 = sessionUsability(schedule, "idnyc9", visitDate, 14, state.lang).find(row => row.session.id === item.id);
    body.append(h("tr", {},
      h("td", {}, `${formatDate(state.lang, item.date)} · ${item.start}–${item.end} · ${pick(state.lang, item.room || { en: "", es: "" })}`),
      h("td", {}, item.services.map(s => s.toUpperCase()).join(", ")),
      h("td", {}, `${daysRelative(item.date, visitDate)}`),
      h("td", {}, usable8 ? usabilityPill(usable8) : "—"),
      h("td", {}, usable9 ? usabilityPill(usable9) : "—"),
    ));
  }
  table.append(head, body);
  tableBox.append(table);
  panel.append(tableBox);
  if (letterId) {
    const windowDays = ADDRESS_ROUTES[letterId].windowDays;
    const usable = sessionUsability(schedule, letterId, visitDate, windowDays, state.lang).filter(row => row.usable);
    panel.append(callout(usable.length ? "ok" : "warn", null,
      usable.length
        ? (state.lang === "es"
          ? `Para tu carta elegida (${letterId.toUpperCase()}), esta sesión sirve: ${usable.map(row => formatDate(state.lang, row.session.date)).join(", ")}.`
          : `For your chosen letter (${letterId.toUpperCase()}), a usable session exists: ${usable.map(row => formatDate(state.lang, row.session.date)).join(", ")}.`)
        : (state.lang === "es"
          ? `Ninguna sesión de la lista sirve para ${letterId.toUpperCase()} frente a la visita del ${formatDate(state.lang, visitDate)}.`
          : `No listed session fits ${letterId.toUpperCase()} for the visit on ${formatDate(state.lang, visitDate)}.`)));
  }
  panel.append(h("p", { class: "small muted" }, state.lang === "es"
    ? "Una sesión de cuidado de dirección 18 días antes de la visita no sirve (ventana de 14 días); una 7 días antes sí sirve."
    : "A care-of session 18 days before the visit fails (14-day window); one 7 days before fits."));

  panel.append(h("h3", {}, ui("deskSource")));
  if (state.desk.status === "ready") {
    panel.append(callout("ok", null, `${displayUrl(state.desk.remoteSource)} · ${state.lang === "es" ? "versión" : "version"} ${schedule.version} · ${ui("reviewedOn")} ${formatDate(state.lang, schedule.reviewed)}`));
  } else if (state.desk.status === "declined") {
    panel.append(callout("warn", null, ui("deskDeclined"), h("p", { class: "small" }, state.lang === "es" ? "Se muestra el horario ficticio incrustado, etiquetado como base." : "The embedded fictional baseline is shown, labeled as baseline.")));
  } else if (state.desk.status === "error") {
    panel.append(callout("warn", null, ui("deskError")));
  } else {
    panel.append(h("p", { class: "small muted" }, state.lang === "es" ? "Aún no se contactó a la Mesa. La disponibilidad en vivo es desconocida; abajo se muestra la base ficticia incrustada." : "The Desk has not been contacted yet. Live availability is unknown; the embedded fictional baseline is shown."));
  }

  if (state.desk.consent) {
    const card = h("div", { class: "card stack" });
    card.append(h("h3", {}, ui("deskConsentTitle")));
    card.append(h("p", { class: "small" }, ui("deskConsentBody")));
    card.append(h("p", { class: "small" }, `${ui("handoffDestination")}: ${displayUrl(new URL("desk-public.json", SITES.desk).href)}`));
    card.append(h("pre", { class: "transcript" }, JSON.stringify(DESK_FIXED_REQUEST, null, 2)));
    card.append(h("div", { class: "btn-row", style: "display:flex;gap:8px" },
      btn(ui("allow"), "desk-allow", { class: "btn-primary btn-small" }),
      btn(ui("decline"), "desk-decline", { class: "btn-ghost btn-small" }),
    ));
    panel.append(card);
  } else {
    const offline = !state.offline.online;
    panel.append(btn(ui("deskAsk"), "desk-ask", { class: "btn-secondary", disabled: offline }));
    if (offline) panel.append(h("p", { class: "small muted" }, ui("offlineBadge")));
  }

  panel.append(h("h3", {}, ui("deskChange")));
  panel.append(h("p", { class: "small muted" }, ui("deskWindowNote")));
  const changeRow = h("div", { class: "btn-row", style: "display:flex;gap:8px;flex-wrap:wrap" });
  changeRow.append(
    btn(ui("deskChange"), "desk-change", { class: "btn-secondary btn-small", disabled: !state.offline.online }),
    btn(ui("deskStale"), "desk-change-stale", { class: "btn-ghost btn-small", disabled: !state.offline.online }),
    btn(ui("deskReset"), "desk-reset", { class: "btn-ghost btn-small" }),
  );
  panel.append(changeRow);
  if (state.desk.changeMessage) panel.append(callout(state.desk.changeStatus === "error" ? "warn" : "info", null, state.desk.changeMessage));
  panel.append(reviewStamp(`desk-fictional-${schedule.version}`));
  return panel;
}

function daysRelative(sessionDate, visitDate) {
  const a = new Date(`${sessionDate}T00:00:00Z`).getTime();
  const b = new Date(`${visitDate}T00:00:00Z`).getTime();
  const days = Math.round((b - a) / 86400000);
  return days >= 0 ? `${days}` : `${Math.abs(days)} (+)`;
}

function usabilityPill(row) {
  if (row.usable) return pill(ui("usable"), "ok");
  if (row.after) return pill(ui("afterVisit"), "blocked");
  return pill(ui("tooOld"), "blocked");
}

function renderBirthVisitPanel() {
  const panel = h("section", { class: "panel stack" });
  panel.append(h("h2", {}, ui("birthVisitTitle")));
  panel.append(callout("plain", null, h("p", {}, pick(state.lang, VISIT_FACTS.nycHealthNote)), h("p", { class: "small" }, pick(state.lang, BIRTH_CERT.fees.inPerson.note))));
  panel.append(h("div", { class: "sources" }, sourceLink(SOURCES.dohAppointment), sourceLink(SOURCES.dohOrdering)));
  return panel;
}

// ---------------------------------------------------------------------------
// Print view
// ---------------------------------------------------------------------------

function renderPrint() {
  const wrap = h("div", { class: "stack" });
  wrap.append(viewHead(ui("printTitle"), ui("printLede")));
  const controls = h("section", { class: "panel stack" });
  const modes = h("div", { class: "subtabs", role: "group", "aria-label": ui("printTitle") });
  modes.append(
    btn(ui("printFull"), "print-mode", { value: "full", pressed: state.printMode === "full" }),
    btn(ui("printDiscreet"), "print-mode", { value: "discreet", pressed: state.printMode === "discreet" }),
  );
  controls.append(modes);
  controls.append(h("p", { class: "hint" }, ui("printHint")));
  controls.append(btn(ui("doPrint"), "do-print", { class: "btn-primary" }));
  wrap.append(controls);
  const model = buildPrintModel({
    session: currentSession(), lang: state.lang, mode: state.printMode,
    refDate: visitReference(currentSession(), state.today),
  });
  const preview = h("div", { class: "print-preview" });
  preview.append(renderPrintSheet(model));
  wrap.append(preview);
  return wrap;
}

// ---------------------------------------------------------------------------
// Rehearse view
// ---------------------------------------------------------------------------

function renderRehearse() {
  const wrap = h("div", { class: "stack" });
  wrap.append(viewHead(ui("rehearseTitle"), ui("rehearseLede")));
  const rehearsal = state.rehearsal;
  const script = REHEARSALS[rehearsal.scriptId];

  const practice = h("section", { class: "panel stack" });
  const tabs = h("div", { class: "subtabs", role: "group", "aria-label": ui("rehearseTitle") });
  for (const item of Object.values(REHEARSALS)) {
    tabs.append(btn(pick(state.lang, item.label), "rehearse-script", { value: item.id, pressed: rehearsal.scriptId === item.id }));
  }
  practice.append(tabs);
  practice.append(callout("info", null, h("p", {}, pick(state.lang, script.intro))));
  const log = h("div", { class: "chat-log", "aria-live": "polite" });
  const recent = rehearsal.log.slice(-4);
  for (const entry of recent) {
    const question = script.questions.find(q => q.id === entry.question);
    log.append(h("div", { class: "bubble rep" }, h("span", { class: "bubble sim" }, `${ui("simulated")} · `), pick(state.lang, question.question)));
    log.append(h("div", { class: "bubble you" }, `${ui("you")}: ${entry.answer === "yes" ? ui("answerYes") : entry.answer === "no" ? ui("answerNo") : entry.answer === "unsure" ? ui("answerUnsure") : ui("skip")}`));
  }
  practice.append(log);

  const question = currentQuestion(rehearsal);
  if (!rehearsal.done && question) {
    const questionBox = h("div", { class: "card stack" });
    questionBox.append(h("div", { class: "bubble rep" }, h("span", { class: "bubble sim" }, `${ui("simulated")} · `), pick(state.lang, question.question)));
    const answers = h("div", { class: "btn-row", style: "display:flex;gap:6px;flex-wrap:wrap" });
    answers.append(
      btn(ui("answerYes"), "rehearse-answer", { value: "yes", class: "btn-primary btn-small" }),
      btn(ui("answerNo"), "rehearse-answer", { value: "no", class: "btn-secondary btn-small" }),
      btn(ui("answerUnsure"), "rehearse-answer", { value: "unsure", class: "btn-secondary btn-small" }),
      btn(ui("skip"), "rehearse-skip", { class: "btn-ghost btn-small" }),
      btn(ui("stop"), "rehearse-stop", { class: "btn-ghost btn-small" }),
    );
    questionBox.append(answers);
    practice.append(questionBox);
  } else if (rehearsal.done) {
    const ready = readiness(rehearsal, state.lang);
    const box = h("div", { class: "card stack" });
    box.append(h("h3", {}, ui("readiness")));
    const list = h("ul", { class: "list-tight" });
    for (const item of ready.checklist) {
      const statusText = item.status === "ok" ? ui("yes") : item.status === "missing" ? ui("no") : item.status === "unsure" ? ui("answerUnsure") : ui("skip");
      const li = h("li", {}, `${item.question} — ${statusText}`);
      if (item.next) li.append(h("span", { class: "small muted" }, ` → ${item.next}`));
      list.append(li);
    }
    box.append(list);
    box.append(nextStepCard(pick(state.lang, ready.nextStep)));
    const changes = applicableChanges(rehearsal);
    if (Object.keys(changes).length) {
      box.append(btn(ui("applyPractice"), "rehearse-apply", { class: "btn-secondary btn-small" }));
      box.append(h("p", { class: "small muted" }, ui("practiceNote")));
    }
    box.append(btn(ui("restart"), "rehearse-restart", { class: "btn-ghost btn-small" }));
    practice.append(box);
  } else {
    practice.append(btn(ui("start"), "rehearse-start", { class: "btn-primary" }));
  }
  wrap.append(practice);

  wrap.append(renderVoicePanel());
  wrap.append(renderSpeechPanel());
  return wrap;
}

function renderVoicePanel() {
  const voice = state.voice;
  const panel = h("section", { class: "panel stack", "aria-labelledby": "voice-heading" });
  panel.append(h("h2", { id: "voice-heading" }, ui("voiceTitle")));
  panel.append(h("p", { class: "hint" }, ui("voiceLede")));

  if (!voice.checked) {
    panel.append(h("p", { class: "small muted" }, ui("voiceChecking")));
    return panel;
  }
  if (!voice.supported) {
    panel.append(callout("warn", null, ui("voiceUnsupported")));
    return panel;
  }
  const statusText = voice.localStatus === "available"
    ? `${ui("onDevice")}: ${state.lang === "es" ? "verificado" : "verified"}`
    : `${ui("onDevice")}: ${voice.localStatus} (${ui("remoteOnly")})`;
  panel.append(h("p", { class: "small" }, statusText));

  const consent = h("input", { type: "checkbox", id: "voice-consent", checked: voice.consent ? true : null, "data-change": "voiceConsent" });
  panel.append(h("label", { class: "inline-check" }, consent, h("span", {}, ui("voiceConsent"))));
  const remote = h("input", { type: "checkbox", id: "voice-remote", checked: voice.remoteConsent ? true : null, "data-change": "voiceRemote", disabled: voice.localStatus === "available" || null });
  panel.append(h("label", { class: "inline-check" }, remote, h("span", {}, ui("voiceRemote"))));
  panel.append(h("p", { class: "small muted" }, ui("voiceConfirm")));

  if (voice.message) panel.append(callout("warn", null, voice.message));

  const listening = voice.listening;
  const row = h("div", { class: "btn-row", style: "display:flex;gap:8px;flex-wrap:wrap" });
  row.append(
    btn(listening ? ui("voiceStop") : ui("voiceStart"), "voice-toggle", { class: "btn-primary btn-small", disabled: !voice.consent }),
    btn(ui("useCommand"), "voice-command", { class: "btn-secondary btn-small", disabled: !voice.edit.trim() }),
  );
  panel.append(row);

  const transcript = h("label", { class: "field" }, ui("voiceTranscript"),
    h("textarea", { id: "voice-transcript", "data-input": "transcript", rows: "3", placeholder: state.lang === "es" ? "Di «siguiente», «repetir» o «parar», o una respuesta." : "Say “next”, “repeat” or “stop”, or an answer." }, voice.edit),
  );
  panel.append(transcript);
  const applyRow = h("div", { class: "btn-row", style: "display:flex;gap:8px;flex-wrap:wrap" });
  applyRow.append(
    btn(ui("useAnswer"), "voice-use-answer", { class: "btn-secondary btn-small", disabled: !voice.edit.trim() }),
    btn(state.lang === "es" ? "Limpiar transcripción" : "Clear transcript", "voice-clear", { class: "btn-ghost btn-small" }),
  );
  panel.append(applyRow);
  panel.append(h("p", { class: "small muted" }, state.lang === "es"
    ? "Las órdenes de voz se usan para navegar y ensayar. Nunca aprueban llamadas a socios ni escrituras: esos botones se tocan."
    : "Voice commands navigate and control the rehearsal. They never approve partner calls or writes: those are tapped."));
  panel.append(h("p", { class: "small muted" }, state.lang === "es"
    ? "El dictado se detiene al cancelar o reiniciar. No se guarda audio ni se comparte la transcripción con otros sitios."
    : "Listening stops on cancel or reset. No audio is saved and the transcript is never shared with other sites."));
  return panel;
}

function renderSpeechPanel() {
  const speech = state.speech;
  const panel = h("section", { class: "panel stack", "aria-labelledby": "speech-heading" });
  panel.append(h("h2", { id: "speech-heading" }, ui("speechTitle")));
  panel.append(h("p", { class: "hint" }, ui("speechLede")));
  const engine = speechEngineKind();
  const engineKey = engine === "sound-plugin" ? "speechEnginePlugin" : engine === "browser-speech" ? "speechEngineBrowser" : "speechEngineNone";
  panel.append(h("p", { class: "small muted", id: "speech-engine" }, ui(engineKey)));
  if (engine === "none" || speech.unavailable) {
    panel.append(callout("warn", null, ui("speechUnavailable")));
  }
  const select = h("select", { id: "speech-prompt", "data-change": "speechPrompt" });
  for (const group of SPOKEN_PROMPT_GROUPS) {
    const optgroup = h("optgroup", { label: pick(state.lang, group.label) });
    for (const id of group.prompts) {
      const prompt = SPOKEN_PROMPTS[id];
      if (!prompt) continue;
      const option = h("option", { value: id }, prompt.label ? pick(state.lang, prompt.label) : id);
      if (speech.promptId === id) option.selected = true;
      optgroup.append(option);
    }
    select.append(optgroup);
  }
  panel.append(field(ui("promptGroup"), select));
  const row = h("div", { class: "btn-row", style: "display:flex;gap:6px;flex-wrap:wrap" });
  row.append(
    btn(ui("play"), "speak-play", { class: "btn-primary btn-small" }),
    btn(speech.paused ? (state.lang === "es" ? "Reanudar" : "Resume") : ui("pause"), "speak-pause", { class: "btn-secondary btn-small" }),
    btn(ui("slower"), "speak-slower", { class: "btn-secondary btn-small", pressed: speech.rate === 0.75 }),
    btn(ui("replay"), "speak-replay", { class: "btn-secondary btn-small" }),
    btn(ui("stopSpeech"), "speak-stop", { class: "btn-ghost btn-small" }),
  );
  panel.append(row);
  panel.append(h("h3", {}, ui("caption")));
  const promptText = pick(state.lang, SPOKEN_PROMPTS[speech.promptId]);
  const caption = (speech.caption && speech.captionLang === state.lang) ? speech.caption : promptText;
  panel.append(h("p", { class: "transcript", id: "speech-caption", "aria-live": "polite" }, caption));
  panel.append(h("p", { class: "small muted" }, state.lang === "es"
    ? "Las indicaciones son genéricas: nunca incluyen tus respuestas ni tus documentos. Todo se puede usar en silencio."
    : "The prompts are generic: they never include your answers or your documents. Every flow works silently."));
  return panel;
}

// ---------------------------------------------------------------------------
// Records view
// ---------------------------------------------------------------------------

function renderRecords() {
  const wrap = h("div", { class: "stack" });
  wrap.append(viewHead(ui("recordsTitle"), ui("recordsLede")));
  const open = h("section", { class: "panel stack" });
  open.append(h("p", {}, state.lang === "es"
    ? "La Guía de registros es un sitio independiente con su propio agente. Compara la emisión de NYC, Irlanda, Inglaterra y Gales, Escocia e Irlanda del Norte. No pide nada."
    : "The Records Guide is a standalone site with its own agent. It compares issuance for NYC, Ireland, England and Wales, Scotland and Northern Ireland. It orders nothing."));
  open.append(h("div", { class: "btn-row", style: "display:flex;gap:8px;flex-wrap:wrap" },
    h("a", { class: "btn-secondary", href: SITES.records, target: "_blank", rel: "noreferrer", style: "display:inline-flex;align-items:center;min-height:44px;border-radius:8px;padding:0 14px;text-decoration:none" }, ui("openGuide")),
  ));
  wrap.append(open);

  const local = h("section", { class: "panel stack" });
  local.append(h("h2", {}, ui("issuanceLocal")));
  const regionTabs = h("div", { class: "subtabs", role: "group", "aria-label": ui("region") });
  for (const region of ISSUANCE.regions) {
    regionTabs.append(btn(pick(state.lang, region.name), "issuance-region", { value: region.id, pressed: state.issuanceRegion === region.id }));
  }
  local.append(regionTabs);
  local.append(renderIssuanceRegion(REGION_BY_ID[state.issuanceRegion]));
  local.append(h("p", { class: "small muted" }, `${state.lang === "es" ? "Datos de emisión revisados" : "Issuance data reviewed"} ${formatDate(state.lang, ISSUANCE_REVIEWED)} · ${ISSUANCE_VERSION}`));
  local.append(h("p", { class: "small muted" }, state.lang === "es"
    ? "Cambiar el emisor no cambia los puntos de IDNYC: la aceptación se decide con las reglas del Planificador."
    : "Switching the issuer never changes IDNYC points: acceptance is decided by the Planner's rules."));
  wrap.append(local);

  const handoff = h("section", { class: "panel stack", "aria-labelledby": "handoff-heading" });
  handoff.append(h("h2", { id: "handoff-heading" }, ui("handoffTitle")));
  const regionSelect = h("select", { id: "handoff-region", "data-change": "handoffRegion" });
  for (const id of ["ie", "ew", "nyc"]) {
    const option = h("option", { value: id }, pick(state.lang, REGION_BY_ID[id].name));
    if (state.handoff.region === id) option.selected = true;
    regionSelect.append(option);
  }
  handoff.append(field(ui("handoffRegion"), regionSelect));
  handoff.append(h("h3", {}, ui("handoffDestination")), h("p", { class: "small" }, displayUrl(recordsPublicUrl())));
  handoff.append(h("h3", {}, ui("handoffRequest")), h("pre", { class: "transcript" }, JSON.stringify({ ...RECORDS_FIXED_REQUEST, region: state.handoff.region }, null, 2)));

  if (state.handoff.consent) {
    const card = h("div", { class: "card stack" });
    card.append(h("h3", {}, ui("handoffConsentTitle")));
    card.append(h("p", { class: "small" }, ui("handoffConsentBody")));
    card.append(h("div", { class: "btn-row", style: "display:flex;gap:8px" },
      btn(ui("allow"), "handoff-allow", { class: "btn-primary btn-small", disabled: state.handoff.busy || !state.offline.online }),
      btn(ui("decline"), "handoff-decline", { class: "btn-ghost btn-small" }),
    ));
    handoff.append(card);
  } else {
    handoff.append(btn(ui("handoffAsk"), "handoff-ask", { class: "btn-secondary", disabled: !state.offline.online }));
    if (!state.offline.online) handoff.append(h("p", { class: "small muted" }, ui("offlineBadge")));
  }

  if (state.handoff.result) {
    const result = state.handoff.result;
    const box = h("div", { class: "card stack", role: "status" });
    if (result.decision === "agreed") {
      box.append(callout("ok", ui("handoffAgreed"), h("p", { class: "small" }, `${ui("handoffMeta")}: ${displayUrl(result.source)} · ${formatDate(state.lang, result.reviewed)} · ${result.version}`)));
      const local = REGION_BY_ID[state.handoff.region];
      const merged = {
        ...local,
        certified: result.remote.certified,
        fees: result.remote.fees.map(fee => ({ ...(local.fees.find(localFee => localFee.id === fee.id) || {}), ...fee })),
      };
      box.append(renderIssuanceRegion(merged));
    } else if (result.decision === "conflict") {
      box.append(callout("bad", ui("handoffConflict"), h("p", { class: "small" }, `${state.lang === "es" ? "Campos en conflicto" : "Conflicting fields"}: ${result.conflicts.join(", ")}`)));
      box.append(h("p", { class: "small" }, `${ui("handoffMeta")}: ${displayUrl(result.source)} · ${formatDate(state.lang, result.reviewed)} · ${result.version}`));
      box.append(h("p", { class: "small" }, state.lang === "es"
        ? "Pregunta al personal: “Las reglas revisadas y la Guía de registros difieren en la tarifa. ¿Cuál tarifa se aplica hoy?”"
        : "Ask staff: “The reviewed rules and the Records Guide differ on the fee. Which fee applies today?”"));
    } else {
      const reason = result.reason === "declined" ? ui("handoffDeclined") : ui("handoffSnapshot");
      box.append(callout("warn", reason, h("p", { class: "small" }, `${state.lang === "es" ? "Copia local" : "Local snapshot"}: ${ISSUANCE_VERSION} · ${formatDate(state.lang, ISSUANCE_REVIEWED)}${result.reason && result.reason !== "declined" ? ` · ${result.reason}` : ""}`)));
      box.append(renderIssuanceRegion(localSnapshot(state.handoff.region).region));
    }
    handoff.append(box);
  }
  wrap.append(handoff);
  return wrap;
}

// ---------------------------------------------------------------------------
// Lab view
// ---------------------------------------------------------------------------

function renderLab() {
  const wrap = h("div", { class: "stack" });
  wrap.append(viewHead(ui("labTitle"), ui("barrierIntro")));

  const lab = runBarrierLab(state.lang);
  const barrier = h("section", { class: "panel stack" });
  barrier.append(h("h2", {}, state.lang === "es" ? "Laboratorio de barreras" : "Barrier Lab"));
  const counts = h("div", { class: "grid two" });
  counts.append(
    h("div", { class: "card" }, h("h3", {}, `${ui("before")} (v${lab.baselineVersion})`), h("p", {}, `${ui("open")}: ${lab.before.open} / ${lab.total} · ${ui("blocked")}: ${lab.before.blocked} / ${lab.total}`)),
    h("div", { class: "card" }, h("h3", {}, `${ui("after")} (v${lab.revisedVersion})`), h("p", {}, `${ui("open")}: ${lab.after.open} / ${lab.total} · ${ui("blocked")}: ${lab.after.blocked} / ${lab.total}`)),
  );
  barrier.append(counts);
  barrier.append(h("p", { class: "small" }, `${ui("improved")}: ${lab.improved.join(", ") || "—"} · ${ui("worsened")}: ${lab.worsened.join(", ") || "—"}`));
  const tableWrap = h("div", { class: "table-wrap" });
  const table = h("table");
  table.append(h("thead", {}, h("tr", {},
    h("th", {}, state.lang === "es" ? "Caso" : "Case"), h("th", {}, ui("before")), h("th", {}, ui("after")), h("th", {}, ui("changed")),
  )));
  const body = h("tbody");
  for (const row of lab.rows) {
    body.append(h("tr", {},
      h("td", {}, h("strong", {}, pick(state.lang, row.title)), h("div", { class: "small muted" }, pick(state.lang, row.category))),
      h("td", {}, pill(row.before.status === "open" ? ui("open") : ui("blocked"), row.before.status === "open" ? "ok" : "blocked"), h("div", { class: "small muted" }, pick(state.lang, row.before.reason))),
      h("td", {}, pill(row.after.status === "open" ? ui("open") : ui("blocked"), row.after.status === "open" ? "ok" : "blocked"), h("div", { class: "small muted" }, pick(state.lang, row.after.reason))),
      h("td", {}, row.changed ? pill(ui("changed"), "requested") : pill(ui("unchanged"))),
    ));
  }
  table.append(body);
  tableWrap.append(table);
  barrier.append(tableWrap);
  barrier.append(h("p", { class: "small muted" }, state.lang === "es"
    ? "12 casos ficticios fijos. Ningún resultado se presenta como impacto poblacional. El laboratorio no usa tu sesión personal."
    : "12 fixed fictional cases. No result is presented as population impact. The lab does not use your personal session."));
  wrap.append(barrier);

  const pack = h("section", { class: "panel stack" });
  pack.append(h("h2", {}, ui("rulePack")));
  pack.append(h("p", { class: "hint" }, ui("rulePackLede")));
  const textarea = h("textarea", { id: "pack-text", "data-input": "pack", rows: "16", "aria-label": ui("rulePack") }, state.pack.text);
  pack.append(textarea);
  const row = h("div", { class: "btn-row", style: "display:flex;gap:6px;flex-wrap:wrap" });
  row.append(
    btn(ui("validatePreview"), "pack-preview", { class: "btn-primary btn-small" }),
    btn(ui("loadTemplate"), "pack-template", { class: "btn-secondary btn-small" }),
    btn(ui("loadMalformed"), "pack-malformed", { class: "btn-secondary btn-small" }),
    btn(ui("exitSandbox"), "pack-exit", { class: "btn-ghost btn-small" }),
  );
  pack.append(row);
  if (state.pack.error) pack.append(callout("bad", ui("errors"), h("p", { class: "small" }, state.pack.error)));
  if (state.pack.result) {
    const result = state.pack.result;
    if (!result.valid) {
      const list = h("ul", { class: "list-tight" });
      for (const error of result.errors) list.append(h("li", {}, `${error.field}: ${pick(state.lang, error.message)}`));
      pack.append(callout("bad", ui("errors"), list));
    } else {
      pack.append(callout("ok", null, `${result.pack.jurisdiction} · ${result.pack.certification} · ${state.lang === "es" ? "revisado" : "reviewed"} ${formatDate(state.lang, result.pack.reviewDate)} · ${result.pack.version}`));
      pack.append(h("h3", {}, ui("previewFees")));
      const feeTable = h("div", { class: "table-wrap" });
      const ft = h("table");
      ft.append(h("thead", {}, h("tr", {}, h("th", {}, state.lang === "es" ? "Tarifa" : "Fee"), h("th", {}, state.lang === "es" ? "Monto" : "Amount"), h("th", {}, state.lang === "es" ? "Emisión" : "Dispatch"))));
      const fb = h("tbody");
      for (const fee of result.fees) fb.append(h("tr", {}, h("td", {}, fee.label), h("td", { class: "num" }, fee.formatted), h("td", {}, fee.dispatch)));
      ft.append(fb);
      feeTable.append(ft);
      pack.append(feeTable);
      pack.append(h("h3", {}, ui("baselineFees")));
      const baseList = h("ul", { class: "list-tight" });
      for (const fee of result.baseline.fees) baseList.append(h("li", {}, `${pick(state.lang, fee.label)} — ${fee.formatted || formatMoney(state.lang, fee.amount, fee.currency)}`));
      baseList.append(h("li", {}, `${pick(state.lang, result.baseline.standardRoute.label)} — ${formatMoney(state.lang, result.baseline.standardRoute.amount, result.baseline.standardRoute.currency)}`));
      pack.append(baseList);
      pack.append(h("h3", {}, ui("examples")));
      const exampleList = h("ul", { class: "list-tight" });
      for (const example of result.examples) exampleList.append(h("li", {}, `${example.input} → ${example.expectedOutcome} (${formatMoney(state.lang, example.expectedAmount, result.pack.currency)})`));
      pack.append(exampleList);
      pack.append(sourceLink({ url: result.pack.officialSource, label: { en: result.pack.officialSource, es: result.pack.officialSource } }));
      pack.append(h("p", { class: "small muted" }, pick(state.lang, result.note)));
    }
  }
  wrap.append(pack);

  const tests = h("section", { class: "panel stack" });
  tests.append(h("h2", {}, ui("testsTitle")));
  tests.append(h("p", { class: "hint" }, ui("testsLede")));
  tests.append(btn(state.tests.running ? "…" : ui("runChecks"), "run-tests", { class: "btn-secondary", disabled: state.tests.running }));
  if (state.tests.results) {
    const passed = state.tests.results.filter(item => item.passed).length;
    tests.append(callout(passed === state.tests.results.length ? "ok" : "warn", null, `${passed} ${ui("passed")} · ${state.tests.results.length - passed} ${ui("failed")} · ${state.tests.results.length} ${ui("checks")}`));
    const list = h("ul", { class: "list-tight" });
    for (const item of state.tests.results) {
      list.append(h("li", {}, `${item.passed ? "✓" : "✗"} ${item.title} — ${item.detail}`));
    }
    tests.append(list);
  }
  wrap.append(tests);
  return wrap;
}

// ---------------------------------------------------------------------------
// Ask view
// ---------------------------------------------------------------------------

function renderAsk() {
  const wrap = h("div", { class: "stack" });
  wrap.append(viewHead(ui("askTitle"), ui("askLede")));
  const panel = h("section", { class: "panel stack" });
  panel.append(h("p", {}, ui("askNote")));
  panel.append(h("p", { class: "small muted" }, state.lang === "es"
    ? "Herramientas de solo lectura: reglas publicadas de IDNYC, datos de emisión, horas y cierres de visitas. Los formularios funcionan sin clave de IA."
    : "Read-only tools: published IDNYC rules, issuance data, visit hours and closures. Every form works without an AI key."));
  panel.append(btn(ui("goChat"), "go-chat", { class: "btn-primary" }));
  wrap.append(panel);
  return wrap;
}

// ---------------------------------------------------------------------------
// Community Help Finder (task 25)
// ---------------------------------------------------------------------------

function renderHelp() {
  const wrap = h("div", { class: "stack" });
  wrap.append(viewHead(ui("helpTitle"), ui("helpLede")));
  if (ui("translationDraft")) wrap.append(callout("info", null, ui("translationDraft")));
  wrap.append(callout("warn", ui("helpFictional"), h("p", { class: "small" }, ui("helpNote"))));

  const form = h("section", { class: "panel stack" });
  const boroughSelect = h("select", { "data-change": "helpBorough", id: "help-borough" },
    h("option", { value: "" }, ui("helpAllBoroughs")),
    ...BOROUGHS.map(item => h("option", { value: item.id }, pick(state.lang, item.label))),
  );
  boroughSelect.value = state.help.borough;
  form.append(field(ui("helpBorough"), boroughSelect));

  const languages = ["English", "Español", "Français", "العربية", "中文", "বাংলা", "Italiano"];
  const languageSelect = h("select", { "data-change": "helpLanguage", id: "help-language" },
    h("option", { value: "" }, ui("helpAllLanguages")),
    ...languages.map(code => h("option", { value: code }, code)),
  );
  languageSelect.value = state.help.language;
  form.append(field(ui("helpLanguage"), languageSelect));

  const needSelect = h("select", { "data-change": "helpNeed", id: "help-need" },
    h("option", { value: "" }, ui("helpNeedAny")),
    h("option", { value: "id-documents" }, ui("helpNeedId")),
    h("option", { value: "birth-certificate" }, ui("helpNeedBirth")),
    h("option", { value: "appointment-help" }, ui("helpNeedAppointment")),
    h("option", { value: "language-support" }, ui("helpNeedLanguage")),
  );
  needSelect.value = state.help.need;
  form.append(field(ui("helpNeed"), needSelect));
  wrap.append(form);

  const contact = h("section", { class: "panel stack" });
  contact.append(h("h3", {}, ui("helpDestination")), h("p", { class: "small" }, displayUrl(helpPublicUrl(SITES.desk))));
  contact.append(h("h3", {}, ui("helpRequest")), h("pre", { class: "transcript" }, JSON.stringify(HELP_FIXED_REQUEST, null, 2)));
  if (state.help.consent) {
    const card = h("div", { class: "card stack" });
    card.append(h("h3", {}, ui("helpConsentTitle")));
    card.append(h("p", { class: "small" }, ui("helpConsentBody")));
    card.append(h("div", { class: "btn-row", style: "display:flex;gap:8px" },
      btn(ui("allow"), "help-allow", { class: "btn-primary btn-small", disabled: state.help.status === "loading" || !state.offline.online }),
      btn(ui("decline"), "help-decline", { class: "btn-ghost btn-small" }),
    ));
    contact.append(card);
  } else {
    contact.append(btn(ui("helpAsk"), "help-ask", { class: "btn-secondary", disabled: !state.offline.online }));
    if (!state.offline.online) contact.append(h("p", { class: "small muted" }, ui("offlineBadge")));
  }
  wrap.append(contact);

  if (state.help.status === "loading") wrap.append(callout("info", null, ui("helpLoading")));
  else if (state.help.status === "declined") wrap.append(callout("warn", null, ui("helpDeclined")));
  else if (state.help.status === "error") wrap.append(callout("warn", null, ui("helpError")));
  else if (state.help.status === "ready" && state.help.data) {
    const result = h("section", { class: "panel stack", role: "status" });
    result.append(callout("ok", null, `${ui("helpSource")}: ${displayUrl(state.help.source)} · v${state.help.data.version} · ${ui("reviewedOn")} ${formatDate(state.lang, state.help.data.reviewed)}`));
    const matches = filterHelpDesks(state.help.data.desks, { borough: state.help.borough, language: state.help.language, need: state.help.need });
    result.append(h("h3", {}, `${ui("helpResults")} (${matches.length})`));
    if (!matches.length) result.append(h("p", { class: "small muted" }, ui("helpNoResults")));
    for (const desk of matches) {
      result.append(h("div", { class: "card stack" },
        h("strong", {}, desk.name),
        h("p", { class: "small" }, `${ui("helpBoroughsLabel")}: ${desk.boroughs.join(", ")} · ${ui("helpLanguagesLabel")}: ${desk.languages.join(", ")}`),
        h("p", { class: "small" }, `${ui("helpServicesLabel")}: ${desk.services.join(", ")}`),
        h("p", { class: "small muted" }, `${ui("helpHours")}: ${desk.hours.map(slot => `${slot.day} ${slot.from}–${slot.to}`).join(" · ")}`),
        h("p", { class: "small muted" }, ui("helpContactNote")),
      ));
    }
    wrap.append(result);
  }
  return wrap;
}

// ---------------------------------------------------------------------------
// Rules-change replay (task 26)
// ---------------------------------------------------------------------------

function renderReplay() {
  const wrap = h("div", { class: "stack" });
  wrap.append(viewHead(ui("replayTitle"), ui("replayLede")));
  if (ui("translationDraft")) wrap.append(callout("info", null, ui("translationDraft")));
  wrap.append(callout("warn", null, ui("replayNotice"), h("p", { class: "small" }, ui("replayReview"))));

  const picker = h("section", { class: "panel stack" });
  picker.append(h("label", { class: "field" }, ui("replayScenario"),
    h("select", { id: "replay-change", "data-change": "replayChange" },
      ...ILLUSTRATIVE_CHANGES.map(item => {
        const option = h("option", { value: item.id }, pick(state.lang, item.label));
        if (state.replay.changeId === item.id) option.selected = true;
        return option;
      }),
    ),
  ));
  const result = runRuleChangeReplay(state.replay.changeId, state.lang);
  picker.append(h("p", { class: "small muted" }, pick(state.lang, result.change.describe), ` (${REPLAY_SOURCE})`));
  const counts = h("div", { class: "grid two" });
  counts.append(
    h("div", { class: "card" }, h("h3", {}, ui("replayBefore")), h("p", {}, `${ui("replayOpen")}: ${result.before.open} / ${result.total} · ${ui("replayBlocked")}: ${result.before.blocked} / ${result.total}`)),
    h("div", { class: "card" }, h("h3", {}, ui("replayAfter")), h("p", {}, `${ui("replayOpen")}: ${result.after.open} / ${result.total} · ${ui("replayBlocked")}: ${result.after.blocked} / ${result.total}`)),
  );
  picker.append(counts);
  picker.append(h("p", { class: "small" }, `${ui("replayReopened")}: ${result.reopened.join(", ") || "—"} · ${ui("replayClosed")}: ${result.closed.join(", ") || "—"} · ${ui("replayUnchanged")}: ${result.unchanged}`));
  const tableWrap = h("div", { class: "table-wrap" });
  const table = h("table");
  table.append(h("thead", {}, h("tr", {}, h("th", {}, state.lang === "es" ? "Caso" : "Case"), h("th", {}, ui("replayBefore")), h("th", {}, ui("replayAfter")))));
  const body = h("tbody");
  for (const row of result.rows) {
    body.append(h("tr", {},
      h("td", {}, pick(state.lang, row.title)),
      h("td", {}, pill(row.before.status === "open" ? ui("replayOpen") : ui("replayBlocked"), row.before.status === "open" ? "ok" : "blocked")),
      h("td", {}, pill(row.after.status === "open" ? ui("replayOpen") : ui("replayBlocked"), row.after.status === "open" ? "ok" : "blocked")),
    ));
  }
  table.append(body);
  tableWrap.append(table);
  picker.append(tableWrap);
  wrap.append(picker);
  return wrap;
}

// ---------------------------------------------------------------------------
// Expiry reminders (task 28)
// ---------------------------------------------------------------------------

function collectReminders(session) {
  const entries = heldEntries(session).filter(entry => entry.date);
  const letters = [];
  if (session.addressRoute === "idnyc8" && session.address8?.signed) {
    letters.push({ id: "idnyc8", signed: session.address8.signed, windowDays: ADDRESS_ROUTES.idnyc8.windowDays });
  }
  if (session.addressRoute === "idnyc9" && session.address9?.signed) {
    letters.push({ id: "idnyc9", signed: session.address9.signed, windowDays: ADDRESS_ROUTES.idnyc9.windowDays });
  }
  return { entries, letters, visitDate: session.visit?.date || "" };
}

function renderRemindersPanel() {
  const session = currentSession();
  const collection = collectReminders(session);
  const summary = describeReminders(collection, state.lang);
  const panel = h("section", { class: "panel stack", "aria-labelledby": "reminders-heading" });
  panel.append(h("h2", { id: "reminders-heading" }, ui("remindersTitle")));
  panel.append(h("p", { class: "hint" }, ui("remindersLede")));
  if (summary.empty) {
    panel.append(h("p", { class: "small muted" }, ui("remindersNone")));
  } else {
    panel.append(h("p", { class: "small" }, summary.text));
    panel.append(btn(ui("remindersDownload"), "reminders-download", { class: "btn-secondary btn-small" }));
  }
  if (state.reminders.message) panel.append(callout("ok", null, state.reminders.message));
  panel.append(h("p", { class: "small muted" }, ui("remindersHint")));
  return panel;
}

// Append new view renderers before actions

// ---------------------------------------------------------------------------
// Actions and change handlers
// ---------------------------------------------------------------------------

const actions = {
  view(el) {
    state.view = el.dataset.value;
    render();
    if (state.view === "rehearse") ensureVoiceStatus();
  },
  goal(el) {
    currentSession().goal = el.dataset.value;
    render();
  },
  reset() {
    resetCurrentSession();
  },
  mode(el) {
    state.mode = el.dataset.value;
    state.preview = null;
    if (state.mode === "sample") {
      state.sampleSession = sampleSession(state.sampleStep);
    }
    render();
  },
  "sample-step"(el) {
    state.mode = "sample";
    state.preview = null;
    state.sampleStep = Number(el.dataset.value);
    state.sampleIssuer = sampleIssuanceRegion(state.sampleStep);
    state.sampleSession = sampleSession(state.sampleStep);
    render();
  },
  "sample-prev"() {
    if (state.sampleStep > 0) {
      state.preview = null;
      state.sampleStep -= 1;
      state.sampleIssuer = sampleIssuanceRegion(state.sampleStep);
      state.sampleSession = sampleSession(state.sampleStep);
      render();
    }
  },
  "sample-next"() {
    if (state.sampleStep < SAMPLE_STEPS.length - 1) {
      state.preview = null;
      state.sampleStep += 1;
      state.sampleIssuer = sampleIssuanceRegion(state.sampleStep);
      state.sampleSession = sampleSession(state.sampleStep);
      render();
    }
  },
  "sample-reset"() {
    stopSpeechPlayback();
    state.preview = null;
    state.sampleStep = 0;
    state.sampleIssuer = "ie";
    state.sampleSession = sampleSession(0);
    render();
  },
  preview(el) {
    state.preview = previewChange(currentSession(), el.dataset.value, state.lang);
    render();
  },
  "apply-preview"() {
    if (state.mode === "sample") {
      const proposed = state.preview?.proposed;
      if (proposed) state.sampleSession = proposed;
      state.preview = null;
    } else {
      applyPreview(state);
    }
    toast(ui("previewApplied"));
    render();
  },
  "discard-preview"() {
    state.preview = null;
    render();
  },
  "mark-requested"() {
    markCertificate(currentSession(), "requested");
    render();
  },
  "mark-received"() {
    markCertificate(currentSession(), "received");
    render();
  },
  "clear-certificate"() {
    markCertificate(currentSession(), "clear");
    render();
  },
  "add-proof"(el) {
    addBirthProof(currentSession(), el.dataset.value);
    render();
  },
  "remove-proof"(el) {
    removeBirthProof(currentSession(), el.dataset.value);
    render();
  },
  "print-mode"(el) {
    state.printMode = el.dataset.value;
    render();
  },
  "do-print"() {
    renderPrintMirror();
    window.print();
  },
  "desk-ask"() {
    state.desk.consent = true;
    render();
  },
  "desk-decline"() {
    state.desk.consent = false;
    state.desk.status = "declined";
    render();
  },
  async "desk-allow"() {
    state.desk.consent = false;
    state.desk.status = "loading";
    render();
    try {
      const { data, source } = await fetchDeskPublic(SITES.desk);
      if (!validateDeskPublic(data)) throw new Error("bad shape");
      state.desk.remote = data;
      state.desk.remoteSource = source;
      state.desk.status = "ready";
      if (state.desk.changeStatus !== "confirmed") {
        state.desk.schedule = cloneSchedule(data);
      }
    } catch {
      state.desk.status = "error";
    }
    render();
  },
  "desk-reset"() {
    state.desk.schedule = cloneSchedule(state.desk.baseline);
    state.desk.changeStatus = "none";
    state.desk.changeMessage = null;
    toast(ui("deskReset"));
    render();
  },
  "desk-change"() {
    openDeskChangeWindow({
      deskBase: SITES.desk,
      request: { ...DEMO_CHANGE, lang: state.lang },
      lang: state.lang,
      mount: document.body,
      onDone(result) {
        handleDeskChangeResult(result);
      },
    });
  },
  "desk-change-stale"() {
    openDeskChangeWindow({
      deskBase: SITES.desk,
      request: { ...DEMO_CHANGE, expectedVersion: 0, lang: state.lang },
      lang: state.lang,
      mount: document.body,
      onDone(result) {
        handleDeskChangeResult(result);
      },
    });
  },
  "handoff-ask"() {
    state.handoff.consent = true;
    render();
  },
  "handoff-decline"() {
    state.handoff.consent = false;
    state.handoff.result = { decision: "snapshot", reason: "declined", snapshot: localSnapshot(state.handoff.region) };
    render();
  },
  async "handoff-allow"() {
    state.handoff.consent = false;
    state.handoff.busy = true;
    render();
    const result = await checkRecordsGuide(state.handoff.region);
    state.handoff.result = result;
    state.handoff.busy = false;
    render();
  },
  "issuance-region"(el) {
    state.issuanceRegion = el.dataset.value;
    render();
  },
  "pack-preview"() {
    const parsed = parseRulePack(state.pack.text);
    state.pack.error = parsed.error ? `${state.lang === "es" ? "JSON inválido" : "Invalid JSON"}: ${parsed.error}` : null;
    state.pack.result = parsed.pack ? previewRulePack(parsed.pack, state.lang) : null;
    render();
  },
  "pack-template"() {
    state.pack.text = JSON.stringify(RULE_PACK_TEMPLATE, null, 2);
    state.pack.result = null;
    state.pack.error = null;
    render();
  },
  "pack-malformed"() {
    state.pack.text = JSON.stringify({ jurisdiction: "", purpose: "Sample", certification: "maybe", officialSource: "http://example.org", reviewDate: "2026-13-40", version: "", currency: "pounds", fees: [], examples: [] }, null, 2);
    state.pack.result = null;
    state.pack.error = null;
    render();
  },
  "pack-exit"() {
    state.pack.text = JSON.stringify(RULE_PACK_TEMPLATE, null, 2);
    state.pack.result = null;
    state.pack.error = null;
    state.issuanceRegion = "ie";
    toast(state.lang === "es" ? "Entorno cerrado. El Planificador quedó igual." : "Sandbox closed. The Planner is unchanged.");
    render();
  },
  async "run-tests"() {
    state.tests.running = true;
    render();
    const results = await runSelfTests();
    state.tests.results = results;
    state.tests.running = false;
    render();
  },
  "rehearse-script"(el) {
    stopSpeechPlayback();
    state.rehearsal = createRehearsal(el.dataset.value);
    render();
  },
  "rehearse-start"() {
    if (state.rehearsal.log.length) state.rehearsal = createRehearsal(state.rehearsal.scriptId);
    render();
    speakQuestionIfEnabled();
  },
  "rehearse-answer"(el) {
    answerQuestion(state.rehearsal, el.dataset.value);
    render();
  },
  "rehearse-skip"() {
    answerQuestion(state.rehearsal, "skip");
    render();
  },
  "rehearse-stop"() {
    stopRehearsal(state.rehearsal);
    stopListening();
    render();
  },
  "rehearse-restart"() {
    stopSpeechPlayback();
    state.rehearsal = createRehearsal(state.rehearsal.scriptId);
    render();
  },
  "rehearse-apply"() {
    const changes = applicableChanges(state.rehearsal);
    if (Object.keys(changes).length) {
      Object.assign(state.session.birth, changes);
      toast(ui("practiceApplied"));
      render();
    }
  },
  async "voice-toggle"() {
    const voice = state.voice;
    if (voice.listening) {
      stopListening();
      render();
      return;
    }
    if (!voice.consent) return;
    await ensureVoiceStatus();
    if (!voice.supported) { render(); return; }
    if (voice.localStatus !== "available" && !voice.remoteConsent) {
      voice.message = ui("voiceRemoteNeeded");
      render();
      return;
    }
    voice.message = null;
    voice.listening = true;
    render();
    voice.controller = createListener({
      lang: state.lang,
      allowRemote: voice.remoteConsent,
      localStatus: voice.localStatus,
      onStart() { voice.listening = true; },
      onResult(transcript) {
        voice.transcript = transcript;
        voice.edit = transcript;
        voice.listening = false;
        handleVoiceTranscript(transcript);
      },
      onError(code) {
        voice.listening = false;
        voice.controller = null;
        if (code === "not-allowed" || code === "service-not-allowed") voice.message = ui("voicePermission");
        else if (code === "remote-consent-required") voice.message = ui("voiceRemoteNeeded");
        else if (code === "unsupported") voice.message = ui("voiceUnsupported");
        else voice.message = `${state.lang === "es" ? "Error de reconocimiento" : "Recognition error"}: ${code}`;
        render();
      },
      onEnd() {
        voice.listening = false;
        voice.controller = null;
        render();
      },
    });
    voice.controller.start();
  },
  "voice-command"() {
    handleVoiceTranscript(state.voice.edit);
  },
  "voice-use-answer"() {
    const value = voiceAnswerValue(state.voice.edit);
    if (!value) {
      state.voice.message = state.lang === "es"
        ? "No se pudo convertir en sí / no / no sé. Edita la transcripción."
        : "Could not map the transcript to yes / no / not sure. Edit the transcript and confirm.";
      render();
      return;
    }
    state.voice.message = null;
    answerQuestion(state.rehearsal, value);
    render();
  },
  "voice-clear"() {
    state.voice.transcript = "";
    state.voice.edit = "";
    render();
  },
  "speak-play"() { playPrompt(state.speech.promptId); },
  "speak-replay"() { playPrompt(state.speech.promptId); },
  "speak-pause"() {
    if (!state.speech.playing && !state.speech.paused) return;
    if (state.speech.paused) {
      resumeSpeaking();
      state.speech.paused = false;
    } else {
      pauseSpeaking();
      state.speech.paused = true;
    }
    render();
  },
  "speak-slower"() {
    state.speech.rate = state.speech.rate === 0.75 ? 1 : 0.75;
    if (state.speech.playing || state.speech.paused) {
      playPrompt(state.speech.promptId);
      return;
    }
    render();
  },
  "speak-stop"() {
    stopSpeechPlayback();
    render();
  },
  "go-chat"() {
    document.getElementById("assistant")?.scrollIntoView({ behavior: "smooth" });
    document.querySelector("#ns-input")?.focus();
  },
  async install() {
    if (!state.install.prompt) return;
    state.install.prompt.prompt();
    const choice = await state.install.prompt.userChoice;
    if (choice && choice.outcome === "accepted") state.install.installed = true;
    state.install.prompt = null;
    render();
  },
  "update-apply"() {
    const waiting = window.firstStepWaitingWorker;
    if (waiting) waiting.postMessage({ type: "SKIP_WAITING" });
    window.location.reload();
  },
  "help-ask"() {
    state.help.consent = true;
    state.help.message = null;
    render();
  },
  "help-decline"() {
    state.help.consent = false;
    state.help.status = "declined";
    state.help.data = null;
    render();
  },
  async "help-allow"() {
    state.help.consent = false;
    state.help.status = "loading";
    render();
    const result = await fetchHelpDirectory(SITES.desk);
    if (result.ok) {
      state.help.data = result.data;
      state.help.source = result.url;
      state.help.status = "ready";
    } else {
      state.help.data = null;
      state.help.status = "error";
      state.help.message = result.reason || "failed";
    }
    render();
  },
  "reminders-download"() {
    const session = currentSession();
    const collection = collectReminders(session);
    const ics = buildIcs({ ...collection, lang: state.lang, reviewed: REVIEWED });
    if (!ics) {
      state.reminders.message = null;
      render();
      return;
    }
    downloadIcs(ics, state.lang);
    state.reminders.downloaded = true;
    state.reminders.message = ui("remindersDownloaded");
    toast(ui("remindersDownloaded"));
    render();
  },
};

function handleDeskChangeResult(result) {
  if (result && result.cancelled) {
    state.desk.changeStatus = "cancelled";
    state.desk.changeMessage = state.lang === "es"
      ? "Cancelado. La ruta bloqueada se mantiene."
      : "Cancelled. The blocked path is preserved.";
  } else if (result && result.ok) {
    const schedule = cloneSchedule(result.schedule);
    state.desk.schedule = schedule;
    state.desk.changeStatus = "confirmed";
    const added = schedule.sessions.find(item => item.id === DEMO_CHANGE.change.session.id);
    state.desk.changeMessage = state.lang === "es"
      ? `Confirmado. Sesión nueva ${added ? formatDate(state.lang, added.date) : ""}; versión ${schedule.version}. Solo en esta sesión de demostración.`
      : `Confirmed. New session ${added ? formatDate(state.lang, added.date) : ""} added (version ${schedule.version}); kept only in this demo session.`;
  } else if (result && result.reason === "stale") {
    state.desk.changeStatus = "error";
    state.desk.changeMessage = state.lang === "es"
      ? `Edición obsoleta rechazada: se esperaba la versión ${result.expectedVersion} y la actual es ${result.currentVersion}. La ruta sigue como estaba.`
      : `Stale edit rejected: expected version ${result.expectedVersion}, current is ${result.currentVersion}. Nothing changed.`;
  } else {
    state.desk.changeStatus = "error";
    state.desk.changeMessage = state.lang === "es" ? "El cambio no se pudo aplicar." : "The change could not be applied.";
  }
  render();
}

function handleVoiceTranscript(text) {
  const command = parseCommand(text, state.lang);
  const voice = state.voice;
  if (command === "next") {
    if (!state.rehearsal.done) {
      answerQuestion(state.rehearsal, "skip");
    } else {
      const index = VIEWS.indexOf(state.view);
      state.view = VIEWS[(index + 1) % VIEWS.length];
    }
    render();
    return;
  }
  if (command === "repeat") {
    if (state.view === "rehearse") {
      const question = currentQuestion(state.rehearsal);
      if (question) speakText(pick(state.lang, question.question));
    }
    render();
    return;
  }
  if (command === "stop") {
    stopSpeaking();
    stopRehearsal(state.rehearsal);
    stopListening();
    render();
    return;
  }
  // Any other transcript stays editable and needs an explicit tap to apply.
  state.voice.message = null;
  render();
}

function voiceAnswerValue(text) {
  const value = String(text || "").trim().toLowerCase();
  if (/^(yes|yeah|yep|sí|si|claro|correcto)\b/.test(value)) return "yes";
  if (/^(no|nope|nunca|no tengo)\b/.test(value)) return "no";
  if (/unsure|not sure|no sé|no se|maybe|quiz|tal vez/.test(value)) return "unsure";
  return null;
}

function speakQuestionIfEnabled() {
  const question = currentQuestion(state.rehearsal);
  if (!question || speechEngineKind() === "none") return;
  if (!state.speech.playing) return;
  speakText(pick(state.lang, question.question));
}

function speakText(text) {
  state.speech.caption = text;
  state.speech.captionLang = state.lang;
  if (speechEngineKind() === "none") {
    state.speech.unavailable = true;
    render();
    return null;
  }
  state.speech.playing = true;
  state.speech.paused = false;
  state.speech.unavailable = false;
  const controller = engineSpeakText(text, state.lang, {
    rate: state.speech.rate,
    onEnd() {
      state.speech.playing = false;
      state.speech.paused = false;
      render();
    },
  });
  if (!controller) {
    state.speech.playing = false;
    state.speech.unavailable = speechEngineKind() === "none";
  }
  render();
  return text;
}

function playPrompt(id) {
  const prompt = SPOKEN_PROMPTS[id];
  if (!prompt) return;
  const text = pick(state.lang, prompt);
  state.speech.promptId = id;
  state.speech.caption = text;
  state.speech.captionLang = state.lang;
  const kind = speechEngineKind();
  if (kind === "none") {
    state.speech.unavailable = true;
    state.speech.playing = false;
    state.speech.paused = false;
    render();
    return;
  }
  state.speech.playing = true;
  state.speech.paused = false;
  state.speech.unavailable = false;
  const controller = speakPrompt(id, state.lang, {
    rate: state.speech.rate,
    onStart() { state.speech.playing = true; },
    onEnd() {
      state.speech.playing = false;
      state.speech.paused = false;
      render();
    },
  });
  if (!controller) {
    state.speech.playing = false;
    state.speech.paused = false;
    state.speech.unavailable = kind === "none";
  }
  render();
}

async function ensureVoiceStatus() {
  const voice = state.voice;
  if (voice.checked) return;
  const support = speechRecognitionSupport();
  voice.supported = support.supported;
  voice.onDeviceApi = support.onDeviceApi;
  voice.checked = true;
  if (support.supported) {
    voice.localStatus = await onDeviceStatus(state.lang);
  }
  render();
}

const changes = {
  docHeld(el) {
    updateDoc(currentSession(), el.dataset.doc, { held: el.checked });
    render();
  },
  docDate(el) {
    updateDoc(currentSession(), el.dataset.doc, { date: el.value || null });
    render();
  },
  docVariant(el) {
    updateDoc(currentSession(), el.dataset.doc, { variant: el.value });
    render();
  },
  addressRoute(el) {
    currentSession().addressRoute = el.value;
    render();
  },
  address8Field(el) {
    const key = el.dataset.key;
    currentSession().address8[key] = el.type === "checkbox" ? el.checked : el.value;
    render();
  },
  address9Field(el) {
    const key = el.dataset.key;
    currentSession().address9[key] = el.type === "checkbox" ? el.checked : el.value;
    render();
  },
  birthField(el) {
    const key = el.dataset.key;
    const value = el.value === "yes" ? true : el.value === "no" ? false : null;
    currentSession().birth[key] = value;
    render();
  },
  birthCheck(el) {
    currentSession().birth[el.dataset.key] = el.checked;
    render();
  },
  lookupConsent(el) {
    currentSession().lookupConsent = el.checked;
    render();
  },
  proofField(el) {
    updateBirthProof(currentSession(), el.dataset.instance, { [el.dataset.key]: el.value });
    render();
  },
  proofCheck(el) {
    updateBirthProof(currentSession(), el.dataset.instance, { [el.dataset.key]: el.checked });
    render();
  },
  visitBorough(el) {
    currentSession().visit.borough = el.value;
    render();
  },
  visitDate(el) {
    currentSession().visit.date = el.value;
    render();
  },
  handoffRegion(el) {
    state.handoff.region = el.value;
    state.handoff.result = null;
    render();
  },
  speechPrompt(el) {
    state.speech.promptId = el.value;
    state.speech.caption = pick(state.lang, SPOKEN_PROMPTS[el.value]);
    state.speech.captionLang = state.lang;
    render();
  },
  voiceConsent(el) {
    state.voice.consent = el.checked;
    if (el.checked) ensureVoiceStatus();
    render();
  },
  voiceRemote(el) {
    state.voice.remoteConsent = el.checked;
    render();
  },
  helpBorough(el) {
    state.help.borough = el.value;
    render();
  },
  helpLanguage(el) {
    state.help.language = el.value;
    render();
  },
  helpNeed(el) {
    state.help.need = el.value;
    render();
  },
  replayChange(el) {
    state.replay.changeId = el.value;
    render();
  },
};

// ---------------------------------------------------------------------------
// Event wiring
// ---------------------------------------------------------------------------

function wire() {
  document.getElementById("tabs").addEventListener("click", event => {
    const tab = event.target.closest("[data-action]");
    if (!tab) return;
    actions[tab.dataset.action]?.(tab);
  });
  for (const lang of UI_LANGS) {
    const button = $(`lang-${lang.id}`);
    if (!button) continue;
    button.addEventListener("click", () => {
      if (state.lang === lang.id) return;
      if (state.speech.playing || state.speech.paused) stopSpeechPlayback();
      state.lang = lang.id;
      // Selections are preserved: language only changes labels and dates.
      render();
    });
  }
  const view = $("view");
  view.addEventListener("click", event => {
    const target = event.target.closest("[data-action]");
    if (!target || target.tagName === "A") return;
    const handler = actions[target.dataset.action];
    if (handler) {
      event.preventDefault();
      handler(target);
    }
  });
  view.addEventListener("change", event => {
    const el = event.target;
    const handler = el.dataset.change ? changes[el.dataset.change] : null;
    if (handler) handler(el);
  });
  view.addEventListener("input", event => {
    const el = event.target;
    if (el.dataset.input === "pack") state.pack.text = el.value;
    if (el.dataset.input === "transcript") state.voice.edit = el.value;
  });
  $("update-apply").addEventListener("click", () => actions["update-apply"]());
  window.addEventListener("online", () => {
    const wasOffline = !state.offline.online;
    state.offline.online = true;
    render();
    if (wasOffline) {
      toast(state.lang === "es"
        ? "De nuevo en línea. Las reglas revisadas no cambian solas: actualiza desde Registros o Visita si quieres."
        : "Back online. Your active route was not changed; refresh from Records or Visit when you choose.");
    }
  });
  window.addEventListener("offline", () => {
    state.offline.online = false;
    render();
  });
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    state.install.prompt = event;
    render();
  });
  window.addEventListener("appinstalled", () => {
    state.install.installed = true;
    state.install.prompt = null;
    render();
  });
  window.addEventListener("hashchange", () => {
    const hash = window.location.hash.replace("#", "");
    if (VIEWS.includes(hash) && hash !== state.view) {
      state.view = hash;
      render();
    }
  });
}

function initPwa() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("./sw.js", { scope: "./" }).then(registration => {
    registration.addEventListener("updatefound", () => {
      const worker = registration.installing;
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller) {
          window.firstStepWaitingWorker = worker;
          state.offline.updateReady = true;
          renderChrome();
        }
      });
    });
  }).catch(() => { /* offline features simply stay unavailable */ });
  window.addEventListener("load", () => {
    navigator.serviceWorker.ready.then(() => {
      state.offline.swReady = true;
    }).catch(() => {});
  });
}

state.session = createSession();
wire();
// A Sound plugin available to the host page can register its speech engine.
// Without one, spoken guidance uses the browser's speech synthesis, and text
// mode with captions always remains usable.
if (typeof window !== "undefined") {
  window.FirstStepSound = {
    register(engine) {
      const registered = registerSoundEngine(engine);
      state.speech.unavailable = false;
      render();
      return registered;
    },
    available() {
      return soundPluginAvailable();
    },
  };
}
state.view = VIEWS.includes(window.location.hash.replace("#", "")) ? window.location.hash.replace("#", "") : "plan";
render();
if (state.view === "rehearse") ensureVoiceStatus();
initPwa();
