// Push-to-talk navigation and captioned spoken guidance. Everything degrades
// to text: unsupported browsers, denied permission and errors all keep the
// text path working. No audio is recorded or stored, and no transcript is
// shared with other sites.

import { languageInfo, pick } from "./i18n.js";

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
  return languageInfo(lang).speech;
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
    : lang === "ar"
      ? { next: ["التالي", "تابع"], repeat: ["كرر", "مرة أخرى"], stop: ["توقف", "قف"] }
      : lang === "zh"
        ? { next: ["下一步", "继续"], repeat: ["重复", "再说一遍"], stop: ["停止", "停"] }
        : lang === "fr"
          ? { next: ["suivant", "continuer"], repeat: ["répéter", "encore"], stop: ["arrêter", "stop"] }
          : lang === "bn"
            ? { next: ["পরবর্তী", "চালিয়ে যান"], repeat: ["পুনরাবৃত্তি", "আবার"], stop: ["থামুন", "বন্ধ"] }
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
  navHelp: {
    label: { en: "Help tab", es: "Pestaña Ayuda" },
    en: "Help tab. Choose a borough, language and need. After you agree, the browser reads a public sample help directory and filters it on this device.",
    es: "Pestaña Ayuda. Elige condado, idioma y necesidad. Después de aceptar, el navegador lee un directorio público de ejemplo y lo filtra en este dispositivo.",
  },
  navReplay: {
    label: { en: "Replay tab", es: "Pestaña Repetición" },
    en: "Replay tab. Compare an illustrative rule change with fixed fictional cases. It is not an official rule change and it never changes your plan.",
    es: "Pestaña Repetición. Compara un cambio ilustrativo de reglas con casos ficticios fijos. No es un cambio oficial y nunca cambia tu plan.",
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

// Draft generic prompt translations for the additional languages. They contain
// no personal answers and no document names, matching the English and Spanish
// prompts. They are marked draft until a human reviewer approves them.
const SPOKEN_EXTRA = {
  ar: {
    navPlan: { label: "تبويب الخطة", text: "تبويب الخطة. اختر المستندات التي لديك. يعرض الملخص نقاط الهوية والإقامة والصورة وتاريخ الميلاد. لا يُحفظ شيء." },
    navRoute: { label: "تبويب المسار", text: "تبويب المسار. شاهد مسار الاستعادة كخريطة وكقائمة مرتبة. يمكنك معاينة فقدان إثبات أو فشل بحث أو مستند موجود قبل التطبيق." },
    navVisit: { label: "تبويب الزيارة", text: "تبويب الزيارة. اختر الحي وتاريخ زيارة مقترحًا. تحقق من صلاحية الإثباتات والإغلاقات المعروفة واليوم التالي دون موعد. التاريخ المقترح ليس حجزًا." },
    navPrint: { label: "تبويب الطباعة", text: "تبويب الطباعة. أنشئ صفحة واحدة لك أو للموظفين. النسخة المختصرة تعرض الخطوة التالية فقط." },
    navRehearse: { label: "تبويب التدريب", text: "تبويب التدريب. تدرب على موعد مع ممثل محاكى. يمكنك الإجابة نصيًا أو بالضغط للتحدث إن دعم المتصفح ذلك." },
    navRecords: { label: "تبويب السجلات", text: "تبويب السجلات. قارن إصدار الشهادات وشاهد فحص الموافقة بين المواقع. قبل أي اتصال تظهر الوجهة والطلب العام الثابت كاملًا." },
    navLab: { label: "تبويب المختبر", text: "تبويب المختبر. أعد تشغيل الحالات التجريبية الثابتة وعاين حزمة قواعد في مساحة معزولة. لا شيء هناك يغير خطتك." },
    navHelp: { label: "تبويب المساعدة", text: "تبويب المساعدة. اختر الحي واللغة والاحتياج. بعد موافقتك يقرأ المتصفح دليل مساعدة عامًا تجريبيًا ويصفيه على هذا الجهاز." },
    navReplay: { label: "تبويب إعادة التشغيل", text: "تبويب إعادة التشغيل. قارن تغييرًا توضيحيًا للقواعد بحالات تجريبية ثابتة. ليس تغييرًا رسميًا ولا يغير خطتك أبدًا." },
    navAsk: { label: "تبويب المساعد", text: "تبويب المساعد. يجيب المساعد من قواعد منشورة بأدوات قراءة فقط. لا يرى اختياراتك وكل نموذج يعمل بدونه." },
    nextStepReady: { label: "الخطوة التالية: جاهز", text: "مستنداتك المختارة تلبي المتطلبات المراجعة. أحضر الأصول أو النسخ المصدقة. الجهة تتخذ القرار النهائي." },
    nextStepMissing: { label: "الخطوة التالية: شيء ناقص", text: "لا يزال هناك شيء ناقص. اقرأ بطاقة الخطوة التالية لمعرفة أصغر إثبات ناقص وسؤال واحد للموظفين أو 311." },
    rehearsalIntro: { label: "التدريب: البداية", text: "تدريب على الموعد. هذه محاكاة. أجب عن سؤال واحد في كل مرة. قل أو اختر التالي أو التكرار أو التوقف." },
    rehearsalDone: { label: "التدريب: انتهى", text: "انتهى التدريب. راجع قائمة الجاهزية. لكل إثبات ناقص خطوة تالية. لا يغير التدريب خطتك دون تأكيد." },
    reset: { label: "إعادة الضبط", text: "أُعيد ضبط الجلسة. تم مسح اختياراتك." },
  },
  zh: {
    navPlan: { label: "计划标签", text: "计划标签。选择您拥有的文件。摘要显示身份分、居住分、照片和出生日期。不会保存任何内容。" },
    navRoute: { label: "路线标签", text: "路线标签。以地图和有序列表查看恢复路线。您可以预览丢失证明、查询失败或找到文件，再决定是否应用。" },
    navVisit: { label: "到访标签", text: "到访标签。选择行政区和拟议到访日期。检查证明有效期、已知关闭日和下一个无需预约日。拟议日期不是预约。" },
    navPrint: { label: "打印标签", text: "打印标签。为自己或工作人员制作一页交接单。保密版本只显示下一步。" },
    navRehearse: { label: "模拟标签", text: "模拟标签。与模拟代表练习到访。可以文字回答，也可在浏览器支持时按住说话。" },
    navRecords: { label: "记录标签", text: "记录标签。比较证明签发并查看跨站同意检查。联系前会显示目标地址和完整固定公开请求。" },
    navLab: { label: "实验室标签", text: "实验室标签。回放固定虚构案例，并在隔离沙盒中预览规则包。那里不会改变您的计划。" },
    navHelp: { label: "帮助标签", text: "帮助标签。选择行政区、语言和需求。同意后浏览器读取公开示例帮助目录，并仅在此设备上筛选。" },
    navReplay: { label: "回放标签", text: "回放标签。用固定虚构案例比较示例规则变化。它不是官方变更，也绝不会改变您的计划。" },
    navAsk: { label: "问答标签", text: "问答标签。助手用只读工具依据公开规则回答。它看不到您的选择，所有表单无需它也能使用。" },
    nextStepReady: { label: "下一步：已就绪", text: "您选择的文件符合已审核要求。带上原件或认证副本。最终决定由机构作出。" },
    nextStepMissing: { label: "下一步：缺少内容", text: "仍缺少一些内容。查看下一步卡片，找到最小的缺失证明和一个向工作人员或 311 提问的问题。" },
    rehearsalIntro: { label: "模拟：开始", text: "到访模拟。这是模拟。一次回答一个问题。说或选择下一步、重复或停止。" },
    rehearsalDone: { label: "模拟：结束", text: "练习结束。查看准备清单。缺少的证明有下一步。除非确认，练习不会改变您的计划。" },
    reset: { label: "重置", text: "会话已重置。您的选择已清除。" },
  },
  fr: {
    navPlan: { label: "Onglet Plan", text: "Onglet Plan. Choisissez les documents que vous avez. Le résumé montre les points d'identité, de résidence, la photo et la date de naissance. Rien n'est enregistré." },
    navRoute: { label: "Onglet Itinéraire", text: "Onglet Itinéraire. Voyez votre parcours comme une carte et une liste ordonnée. Vous pouvez prévisualiser une preuve perdue, un échec de recherche ou un document trouvé avant de l'appliquer." },
    navVisit: { label: "Onglet Visite", text: "Onglet Visite. Choisissez un arrondissement et une date de visite proposée. Vérifiez les preuves valides, les fermetures connues et le prochain jour sans rendez-vous. Une date proposée n'est jamais une réservation." },
    navPrint: { label: "Onglet Imprimer", text: "Onglet Imprimer. Créez une page pour vous ou le personnel. La version discrète montre seulement la prochaine étape." },
    navRehearse: { label: "Onglet Répéter", text: "Onglet Répéter. Entraînez-vous avec un représentant simulé. Répondez par texte ou par appui pour parler si le navigateur le permet." },
    navRecords: { label: "Onglet Registres", text: "Onglet Registres. Comparez la délivrance des actes et la vérification de consentement entre sites. Avant tout contact, la destination et la requête publique fixe complète sont affichées." },
    navLab: { label: "Onglet Labo", text: "Onglet Labo. Rejouez les cas fictifs fixes et prévisualisez un paquet de règles dans un bac à sable isolé. Rien n'y change votre plan." },
    navHelp: { label: "Onglet Aide", text: "Onglet Aide. Choisissez un arrondissement, une langue et un besoin. Après votre accord, le navigateur lit un répertoire public d'exemple et le filtre sur cet appareil." },
    navReplay: { label: "Onglet Rejeu", text: "Onglet Rejeu. Comparez un changement illustratif de règle avec des cas fictifs fixes. Ce n'est pas un changement officiel et il ne modifie jamais votre plan." },
    navAsk: { label: "Onglet Assistance", text: "Onglet Assistance. L'assistant répond à partir de règles publiées avec des outils en lecture seule. Il ne voit pas vos choix et chaque formulaire fonctionne sans lui." },
    nextStepReady: { label: "Prochaine étape : prêt", text: "Vos documents choisis couvrent les exigences révisées. Apportez les originaux ou copies certifiées. L'agence prend la décision finale." },
    nextStepMissing: { label: "Prochaine étape : il manque quelque chose", text: "Il manque encore quelque chose. Lisez la carte de prochaine étape pour la plus petite preuve manquante et une question à poser au personnel ou au 311." },
    rehearsalIntro: { label: "Répétition : début", text: "Répétition du rendez-vous. Ceci est une simulation. Répondez à une question à la fois. Dites ou choisissez suivant, répéter ou arrêter." },
    rehearsalDone: { label: "Répétition : terminée", text: "Entraînement terminé. Consultez la liste de préparation. Une preuve manquée a une prochaine étape. L'entraînement ne change rien sans votre confirmation." },
    reset: { label: "Réinitialiser", text: "Session réinitialisée. Vos sélections sont effacées." },
  },
  bn: {
    navPlan: { label: "পরিকল্পনা ট্যাব", text: "পরিকল্পনা ট্যাব। আপনার থাকা নথি বাছাই করুন। সারাংশে পরিচয় পয়েন্ট, বাসস্থান পয়েন্ট, ছবি ও জন্ম তারিখ দেখায়। কিছুই সংরক্ষিত হয় না।" },
    navRoute: { label: "পথ ট্যাব", text: "পথ ট্যাব। আপনার পুনরুদ্ধার পথ মানচিত্র ও সাজানো তালিকা হিসেবে দেখুন। প্রয়োগের আগে হারানো প্রমাণ, ব্যর্থ অনুসন্ধান বা পাওয়া নথির পূর্বাভাস দেখতে পারেন।" },
    navVisit: { label: "ভিজিট ট্যাব", text: "ভিজিট ট্যাব। বরো ও প্রস্তাবিত ভিজিটের তারিখ বাছাই করুন। প্রমাণের বৈধতা, পরিচিত বন্ধের দিন ও পরের বিনা অ্যাপয়েন্টমেন্ট দিন দেখুন। প্রস্তাবিত তারিখ কখনো বুকিং নয়।" },
    navPrint: { label: "প্রিন্ট ট্যাব", text: "প্রিন্ট ট্যাব। নিজের বা কর্মীর জন্য এক পাতার হস্তান্তর তৈরি করুন। গোপন সংস্করণ শুধু পরের ধাপ দেখায়।" },
    navRehearse: { label: "অনুশীলন ট্যাব", text: "অনুশীলন ট্যাব। কাল্পনিক প্রতিনিধির সঙ্গে অ্যাপয়েন্টমেন্টের অনুশীলন করুন। লেখায় উত্তর দিন বা ব্রাউজার সমর্থন করলে চেপে ধরে বলুন।" },
    navRecords: { label: "রেকর্ড ট্যাব", text: "রেকর্ড ট্যাব। সনদ ইস্যু তুলনা করুন ও সাইটের মধ্যে সম্মতি পরীক্ষা দেখুন। যোগাযোগের আগে গন্তব্য ও সম্পূর্ণ নির্দিষ্ট পাবলিক অনুরোধ দেখানো হয়।" },
    navLab: { label: "ল্যাব ট্যাব", text: "ল্যাব ট্যাব। নির্দিষ্ট কাল্পনিক কেস আবার চালান ও বিচ্ছিন্ন স্যান্ডবক্সে নিয়ম প্যাকেটের পূর্বাভাস দেখুন। সেখানে কিছুই আপনার পরিকল্পনা বদলায় না।" },
    navHelp: { label: "সহায়তা ট্যাব", text: "সহায়তা ট্যাব। বরো, ভাষা ও প্রয়োজন বাছাই করুন। সম্মতির পরে ব্রাউজার একটি পাবলিক নমুনা সহায়তা ডিরেক্টরি পড়ে এবং এই ডিভাইসেই ফিল্টার করে।" },
    navReplay: { label: "রিপ্লে ট্যাব", text: "রিপ্লে ট্যাব। নির্দিষ্ট কাল্পনিক কেসে উদাহরণমূলক নিয়ম পরিবর্তন তুলনা করুন। এটি সরকারি পরিবর্তন নয় এবং আপনার পরিকল্পনা কখনো বদলায় না।" },
    navAsk: { label: "জিজ্ঞাসা ট্যাব", text: "জিজ্ঞাসা ট্যাব। সহায়ক শুধু-পঠন সরঞ্জাম দিয়ে প্রকাশিত নিয়ম থেকে উত্তর দেয়। এটি আপনার বাছাই দেখে না এবং সব ফর্ম এটি ছাড়াই কাজ করে।" },
    nextStepReady: { label: "পরের ধাপ: প্রস্তুত", text: "আপনার বাছাই করা নথি পুনরীক্ষিত শর্ত পূরণ করে। মূল বা প্রত্যয়িত কপি আনুন। চূড়ান্ত সিদ্ধান্ত সংস্থার।" },
    nextStepMissing: { label: "পরের ধাপ: কিছু বাকি", text: "এখনো কিছু বাকি আছে। সবচেয়ে ছোট অনুপস্থিত প্রমাণ ও কর্মী বা 311-কে জিজ্ঞাসার একটি প্রশ্ন দেখতে পরের ধাপের কার্ড পড়ুন।" },
    rehearsalIntro: { label: "অনুশীলন: শুরু", text: "অ্যাপয়েন্টমেন্টের অনুশীলন। এটি একটি কাল্পনিক চর্চা। একবারে একটি প্রশ্নের উত্তর দিন। পরবর্তী, পুনরাবৃত্তি বা থামুন বলুন বা বেছে নিন।" },
    rehearsalDone: { label: "অনুশীলন: শেষ", text: "অনুশীলন শেষ। প্রস্তুতির তালিকা দেখুন। বাদ পড়া প্রমাণের পরের ধাপ আছে। নিশ্চিত না করলে অনুশীলন আপনার পরিকল্পনা বদলায় না।" },
    reset: { label: "রিসেট", text: "সেশন রিসেট হয়েছে। আপনার বাছাই মুছে গেছে।" },
  },
};

for (const [code, prompts] of Object.entries(SPOKEN_EXTRA)) {
  for (const [id, extra] of Object.entries(prompts)) {
    if (!SPOKEN_PROMPTS[id]) continue;
    SPOKEN_PROMPTS[id][code] = extra.text;
    if (!SPOKEN_PROMPTS[id].label) SPOKEN_PROMPTS[id].label = {};
    SPOKEN_PROMPTS[id].label[code] = extra.label;
  }
}

// Prompt groups for navigation, rehearsal and next steps.
export const SPOKEN_PROMPT_GROUPS = [
  {
    id: "navigation",
    label: { en: "Navigation", es: "Navegación" },
    prompts: ["navPlan", "navRoute", "navVisit", "navPrint", "navRehearse", "navRecords", "navLab", "navHelp", "navReplay", "navAsk"],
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
