// Push-to-talk navigation and captioned spoken guidance. Everything degrades
// to text: unsupported browsers, denied permission and errors all keep the
// text path working. No audio is recorded or stored, and no transcript is
// shared with other sites.

import { pick } from "./i18n.js";

export function speechRecognitionSupport() {
  if (typeof window === "undefined") return { supported: false, onDeviceApi: false };
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) return { supported: false, onDeviceApi: false };
  const onDeviceApi = typeof Recognition.available === "function";
  return { supported: true, onDeviceApi, Recognition };
}

export function synthesisSupport() {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

export function speechLang(lang) {
  return lang === "es" ? "es-US" : "en-US";
}

/**
 * Ask the browser (where it exposes SpeechRecognition.available) whether
 * on-device recognition is available or downloadable for this language.
 * Returns "unknown" when the browser cannot say.
 */
export async function onDeviceStatus(lang) {
  const support = speechRecognitionSupport();
  if (!support.supported || !support.onDeviceApi) return "unknown";
  try {
    const status = await support.Recognition.available({ langs: [speechLang(lang)], processLocally: true });
    return status; // "available" | "downloadable" | "downloading" | "unavailable"
  } catch {
    return "unknown";
  }
}

/**
 * Create a push-to-talk listener. Remote processing only runs when the
 * visitor has given separate opt-in (allowRemote). On-device processing is
 * preferred when the browser verifies it.
 */
export function createListener({ lang, allowRemote, localStatus, onResult, onError, onStart, onEnd }) {
  const support = speechRecognitionSupport();
  if (!support.supported) {
    onError?.("unsupported");
    return { stop() {}, start() {} };
  }
  if (localStatus !== "available" && !allowRemote) {
    onError?.("remote-consent-required");
    return { stop() {}, start() {} };
  }
  const Recognition = support.Recognition;
  const recognition = new Recognition();
  recognition.lang = speechLang(lang);
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  try {
    if (localStatus === "available" && "processLocally" in recognition) {
      recognition.processLocally = true;
    }
  } catch {
    // Property is optional.
  }
  let stopped = false;
  recognition.onstart = () => { if (!stopped) onStart?.(); };
  recognition.onresult = event => {
    if (stopped) return;
    const result = event.results && event.results[0];
    const transcript = result && result[0] ? result[0].transcript : "";
    onResult?.(transcript || "");
  };
  recognition.onerror = event => {
    if (stopped) return;
    onError?.(event.error || "error");
  };
  recognition.onend = () => {
    if (stopped) return;
    onEnd?.();
  };
  return {
    start() {
      try {
        recognition.start();
      } catch {
        onError?.("start-failed");
      }
    },
    stop() {
      stopped = true;
      try {
        recognition.stop();
      } catch {
        // Already stopped.
      }
    },
  };
}

/**
 * Interpret simple spoken navigation commands in both languages.
 */
export function parseCommand(transcript, lang) {
  const text = String(transcript || "").trim().toLowerCase();
  if (!text) return null;
  const commands = lang === "es"
    ? { next: ["siguiente", "continuar", "adelante"], repeat: ["repetir", "otra vez", "de nuevo"], stop: ["parar", "detener", "alto", "terminar"] }
    : { next: ["next", "continue", "forward"], repeat: ["repeat", "again", "say that again"], stop: ["stop", "cancel", "quit"] };
  for (const [command, words] of Object.entries(commands)) {
    if (words.some(word => text === word || text.includes(word))) return command;
  }
  return null;
}

// Reviewed generic prompts. They never include personal answers, document
// names or anything the visitor selected.
export const SPOKEN_PROMPTS = {
  navPlan: {
    label: { en: "Plan tab", es: "Pestaña Plan" },
    en: "Plan tab. Choose the documents you have. The summary shows identity points, residency points, photo and date of birth. Nothing is saved.",
    es: "Pestaña Plan. Elige los documentos que tienes. El resumen muestra puntos de identidad, residencia, foto y fecha de nacimiento. Nada se guarda.",
  },
  navRoute: {
    label: { en: "Route tab", es: "Pestaña Ruta" },
    en: "Route tab. See your recovery path as a map and as an ordered list. You can preview a lost proof, a failed lookup or a found document before applying it.",
    es: "Pestaña Ruta. Mira tu ruta de recuperación como mapa y como lista ordenada. Puedes previsualizar un comprobante perdido, una consulta fallida o un documento encontrado antes de aplicarlo.",
  },
  navVisit: {
    label: { en: "Visit tab", es: "Pestaña Visita" },
    en: "Visit tab. Pick a borough and a proposed visit date. Check which proofs stay valid, known closures and the next walk-in day. A proposed date is never a booking.",
    es: "Pestaña Visita. Elige un condado y una fecha de visita propuesta. Revisa qué comprobantes siguen vigentes, los cierres conocidos y el próximo día sin cita. Una fecha propuesta nunca es una reserva.",
  },
  navPrint: {
    label: { en: "Print tab", es: "Pestaña Imprimir" },
    en: "Print tab. Make a one-page handoff for yourself or for staff. The discreet version shows only the next step.",
    es: "Pestaña Imprimir. Haz una hoja de una página para ti o para el personal. La versión discreta muestra solo el próximo paso.",
  },
  navRehearse: {
    label: { en: "Rehearse tab", es: "Pestaña Ensayar" },
    en: "Rehearse tab. Practice an appointment with a simulated representative. You can answer by text or use push-to-talk if your browser supports it.",
    es: "Pestaña Ensayar. Practica una cita con un representante simulado. Puedes responder por texto o usar pulsar para hablar si tu navegador lo permite.",
  },
  navRecords: {
    label: { en: "Records tab", es: "Pestaña Registros" },
    en: "Records tab. Compare certificate issuance and see the cross-site consent check. Before any contact, the destination and the full fixed request are shown.",
    es: "Pestaña Registros. Compara la emisión de actas y mira la verificación con consentimiento entre sitios. Antes de cualquier contacto se muestran el destino y la solicitud fija completa.",
  },
  navLab: {
    label: { en: "Lab tab", es: "Pestaña Laboratorio" },
    en: "Lab tab. Replay the fixed fictional cases and preview a rule pack in an isolated sandbox. Nothing there changes your plan.",
    es: "Pestaña Laboratorio. Repite los casos ficticios fijos y previsualiza un paquete de reglas en un entorno aislado. Nada ahí cambia tu plan.",
  },
  navAsk: {
    label: { en: "Ask tab", es: "Pestaña Asistente" },
    en: "Ask tab. The assistant answers from published rules with read-only tools. It cannot see your selections, and every form works without it.",
    es: "Pestaña Asistente. El asistente responde desde reglas publicadas con herramientas de solo lectura. No ve tus selecciones y cada formulario funciona sin él.",
  },
  nextStepReady: {
    label: { en: "Next step: ready", es: "Próximo paso: lista" },
    en: "Your selected documents cover the reviewed requirements. Bring originals or certified copies. The agency makes the final decision.",
    es: "Tus documentos seleccionados cubren los requisitos revisados. Lleva originales o copias certificadas. La agencia toma la decisión final.",
  },
  nextStepMissing: {
    label: { en: "Next step: something missing", es: "Próximo paso: falta algo" },
    en: "Something is still missing. Read the next step card for the smallest missing proof and one question to ask staff or 311.",
    es: "Aún falta algo. Lee la tarjeta de próximo paso para ver la prueba mínima que falta y una pregunta para el personal o el 311.",
  },
  rehearsalIntro: {
    label: { en: "Rehearsal: start", es: "Ensayo: inicio" },
    en: "Appointment rehearsal. This is a simulation. Answer one question at a time. Say or choose next, repeat or stop.",
    es: "Ensayo de cita. Esto es una simulación. Responde una pregunta a la vez. Di o elige siguiente, repetir o parar.",
  },
  rehearsalDone: {
    label: { en: "Rehearsal: finished", es: "Ensayo: terminado" },
    en: "Practice finished. Review the readiness checklist. A missed proof has a next step. Practice changes nothing in your plan unless you confirm it.",
    es: "Práctica terminada. Revisa la lista de preparación. Cada prueba perdida tiene un próximo paso. La práctica no cambia tu plan salvo que lo confirmes.",
  },
  reset: {
    label: { en: "Reset", es: "Reinicio" },
    en: "Session reset. Your selections are cleared.",
    es: "Sesión reiniciada. Tus selecciones se borraron.",
  },
};

// Prompt groups for navigation, rehearsal and next steps.
export const SPOKEN_PROMPT_GROUPS = [
  {
    id: "navigation",
    label: { en: "Navigation", es: "Navegación" },
    prompts: ["navPlan", "navRoute", "navVisit", "navPrint", "navRehearse", "navRecords", "navLab", "navAsk"],
  },
  {
    id: "rehearsal",
    label: { en: "Rehearsal", es: "Ensayo" },
    prompts: ["rehearsalIntro", "rehearsalDone"],
  },
  {
    id: "nextSteps",
    label: { en: "Next steps", es: "Próximos pasos" },
    prompts: ["nextStepReady", "nextStepMissing", "reset"],
  },
];

// Optional Sound plugin. A host or plugin can register an engine here:
//   registerSoundEngine({ speak({ text, lang, rate, onStart, onEnd, onError }) {
//     return { pause(), resume(), stop() };
//   } });
// Without a registered engine, spoken guidance falls back to the browser's
// speech synthesis (text mode with captions stays available either way).
let soundEngine = null;
let activeController = null;

export function registerSoundEngine(engine) {
  if (engine && typeof engine.speak === "function") {
    soundEngine = engine;
  } else {
    soundEngine = null;
  }
  return soundPluginAvailable();
}

export function soundPluginAvailable() {
  return Boolean(soundEngine);
}

export function speechEngineKind() {
  if (soundEngine) return "sound-plugin";
  if (synthesisSupport()) return "browser-speech";
  return "none";
}

function startEngine({ text, lang, rate, onStart, onEnd }) {
  if (soundEngine) {
    let playing = null;
    const controller = {
      text,
      engine: "sound-plugin",
      pause() { if (playing && typeof playing.pause === "function") playing.pause(); },
      resume() { if (playing && typeof playing.resume === "function") playing.resume(); },
      stop() {
        if (playing && typeof playing.stop === "function") playing.stop();
        if (activeController === controller) activeController = null;
      },
    };
    try {
      playing = soundEngine.speak({
        text,
        lang: speechLang(lang),
        rate,
        onStart: () => onStart?.(),
        onEnd: () => {
          if (activeController === controller) {
            activeController = null;
            onEnd?.();
          }
        },
        onError: () => {
          if (activeController === controller) {
            activeController = null;
            onEnd?.();
          }
        },
      });
    } catch {
      playing = null;
    }
    if (playing) return controller;
  }
  if (!synthesisSupport()) return null;
  try {
    let utterance = null;
    const controller = {
      text,
      engine: "browser-speech",
      pause() { window.speechSynthesis.pause(); },
      resume() { window.speechSynthesis.resume(); },
      stop() {
        window.speechSynthesis.cancel();
        if (activeController === controller) activeController = null;
      },
    };
    utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLang(lang);
    utterance.rate = rate;
    utterance.onstart = () => onStart?.();
    utterance.onend = () => {
      if (activeController === controller) {
        activeController = null;
        onEnd?.();
      }
    };
    utterance.onerror = () => {
      if (activeController === controller) {
        activeController = null;
        onEnd?.();
      }
    };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    return controller;
  } catch {
    return null;
  }
}

/**
 * Speak generic fixed text (never a personal answer) through the registered
 * Sound plugin, or the browser's speech synthesis when no plugin is present.
 */
export function speakText(text, lang, { rate = 1, onStart, onEnd } = {}) {
  stopSpeaking();
  const controller = startEngine({ text: String(text), lang, rate, onStart, onEnd });
  activeController = controller;
  return controller;
}

export function speakPrompt(id, lang, { rate = 1, onStart, onEnd } = {}) {
  const prompt = SPOKEN_PROMPTS[id];
  if (!prompt) return null;
  return speakText(pick(lang, prompt), lang, { rate, onStart, onEnd });
}

export function pauseSpeaking() {
  if (activeController) {
    activeController.pause();
    return true;
  }
  if (synthesisSupport()) {
    try { window.speechSynthesis.pause(); return true; } catch { return false; }
  }
  return false;
}

export function resumeSpeaking() {
  if (activeController) {
    activeController.resume();
    return true;
  }
  if (synthesisSupport()) {
    try { window.speechSynthesis.resume(); return true; } catch { return false; }
  }
  return false;
}

export function speakingNow() {
  return Boolean(activeController);
}

export function stopSpeaking() {
  const controller = activeController;
  activeController = null;
  if (controller && typeof controller.stop === "function") {
    try { controller.stop(); } catch { /* no-op */ }
  }
  if (synthesisSupport()) {
    try { window.speechSynthesis.cancel(); } catch { /* no-op */ }
  }
}
