/**
 * @fileoverview Announcement templates and multilingual support utilities.
 * Pure deterministic functions — no network, no API, fully unit-testable.
 *
 * Strategy:
 *   - Templates are defined with named {slots} for dynamic values
 *   - Each language has hardcoded translations (offline-first, no API needed)
 *   - The Web Speech API (browser built-in, free) handles TTS playback
 *   - Groq can optionally re-translate on-demand for unseen slot combinations
 */

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface AnnouncementTemplate {
  id: string;
  category: "gate" | "emergency" | "medical" | "general" | "vip" | "food";
  slots: string[];           // e.g. ["gate", "zone"]
  /** English master text with {slot} placeholders */
  en: string;
  /** Pre-translated versions keyed by BCP-47 code */
  translations: Partial<Record<string, string>>;
}

export interface Language {
  name: string;      // Display name
  code: string;      // BCP-47 code for Web Speech API
  flag: string;      // Emoji flag
  rtl?: boolean;     // Right-to-left
}

// ─── Supported languages ───────────────────────────────────────────────────────

export const LANGUAGES: Language[] = [
  { name: "English",    code: "en-US", flag: "🇺🇸" },
  { name: "Spanish",    code: "es-ES", flag: "🇪🇸" },
  { name: "French",     code: "fr-FR", flag: "🇫🇷" },
  { name: "Arabic",     code: "ar-SA", flag: "🇸🇦", rtl: true },
  { name: "Portuguese", code: "pt-BR", flag: "🇧🇷" },
  { name: "German",     code: "de-DE", flag: "🇩🇪" },
  { name: "Japanese",   code: "ja-JP", flag: "🇯🇵" },
  { name: "Chinese",    code: "zh-CN", flag: "🇨🇳" },
  { name: "Hindi",      code: "hi-IN", flag: "🇮🇳" },
  { name: "Korean",     code: "ko-KR", flag: "🇰🇷" },
];

// ─── Announcement templates ────────────────────────────────────────────────────

export const TEMPLATES: AnnouncementTemplate[] = [
  {
    id: "gate-open",
    category: "gate",
    slots: ["gate"],
    en: "Your attention please. Gate {gate} is now open for boarding. Please have your ticket ready.",
    translations: {
      "es-ES": "Su atención por favor. La puerta {gate} está ahora abierta para embarque. Por favor tenga su boleto listo.",
      "fr-FR": "Votre attention s'il vous plaît. La porte {gate} est maintenant ouverte. Veuillez avoir votre billet prêt.",
      "ar-SA": "انتبهوا من فضلكم. البوابة {gate} مفتوحة الآن للصعود. يرجى إحضار تذكرتكم.",
      "pt-BR": "Atenção por favor. O portão {gate} está agora aberto para embarque. Por favor, tenha seu ingresso pronto.",
      "de-DE": "Achtung bitte. Eingang {gate} ist jetzt zur Einfahrt geöffnet. Bitte halten Sie Ihr Ticket bereit.",
      "ja-JP": "ご注意ください。ゲート{gate}が搭乗のためにオープンしました。チケットをご準備ください。",
      "zh-CN": "请注意。{gate}号入口现已开放登场。请准备好您的票。",
      "hi-IN": "कृपया ध्यान दें। गेट {gate} अब बोर्डिंग के लिए खुला है। कृपया अपना टिकट तैयार रखें।",
      "ko-KR": "주목해 주십시오. {gate}번 게이트가 이제 탑승을 위해 열렸습니다. 티켓을 준비해 주세요.",
    },
  },
  {
    id: "gate-close",
    category: "gate",
    slots: ["gate"],
    en: "Attention. Gate {gate} is now closed. Please proceed to the nearest open gate.",
    translations: {
      "es-ES": "Atención. La puerta {gate} está cerrada. Por favor diríjase a la puerta abierta más cercana.",
      "fr-FR": "Attention. La porte {gate} est maintenant fermée. Veuillez vous diriger vers la porte ouverte la plus proche.",
      "ar-SA": "تنبيه. البوابة {gate} مغلقة الآن. يرجى التوجه إلى أقرب بوابة مفتوحة.",
      "pt-BR": "Atenção. O portão {gate} está agora fechado. Por favor dirija-se ao portão aberto mais próximo.",
      "de-DE": "Achtung. Eingang {gate} ist jetzt geschlossen. Bitte gehen Sie zum nächsten offenen Eingang.",
      "ja-JP": "お知らせします。ゲート{gate}は閉鎖されました。最寄りの開いているゲートへお進みください。",
      "zh-CN": "注意。{gate}号入口现已关闭。请前往最近的开放入口。",
      "hi-IN": "ध्यान दें। गेट {gate} अब बंद है। कृपया निकटतम खुले गेट पर जाएं।",
      "ko-KR": "알림. {gate}번 게이트가 이제 닫혔습니다. 가장 가까운 열린 게이트로 이동해 주세요.",
    },
  },
  {
    id: "match-kickoff",
    category: "general",
    slots: ["minutes"],
    en: "Ladies and gentlemen, the match will kick off in {minutes} minutes. Please proceed to your seats.",
    translations: {
      "es-ES": "Damas y caballeros, el partido comenzará en {minutes} minutos. Por favor tomen asiento.",
      "fr-FR": "Mesdames et messieurs, le match commencera dans {minutes} minutes. Veuillez regagner vos places.",
      "ar-SA": "سيدتي وسيدي، سيبدأ المباراة في {minutes} دقيقة. يرجى التوجه إلى مقاعدكم.",
      "pt-BR": "Senhoras e senhores, a partida começará em {minutes} minutos. Por favor, vão para seus assentos.",
      "de-DE": "Meine Damen und Herren, das Spiel beginnt in {minutes} Minuten. Bitte begeben Sie sich zu Ihren Plätzen.",
      "ja-JP": "皆様、試合まであと{minutes}分です。座席へお戻りください。",
      "zh-CN": "女士们先生们，比赛将在{minutes}分钟后开始。请前往您的座位。",
      "hi-IN": "देवियो और सज्जनों, मैच {minutes} मिनट में शुरू होगा। कृपया अपनी सीटों पर जाएं।",
      "ko-KR": "신사 숙녀 여러분, 경기가 {minutes}분 후에 시작됩니다. 좌석으로 이동해 주세요.",
    },
  },
  {
    id: "medical-assistance",
    category: "medical",
    slots: ["zone"],
    en: "Medical assistance is urgently needed at {zone}. Stadium medical team, please respond immediately.",
    translations: {
      "es-ES": "Se necesita asistencia médica urgentemente en {zone}. Equipo médico del estadio, por favor responda de inmediato.",
      "fr-FR": "Une assistance médicale est urgente à {zone}. Équipe médicale du stade, veuillez intervenir immédiatement.",
      "ar-SA": "المساعدة الطبية مطلوبة بشكل عاجل في {zone}. الفريق الطبي للملعب، يرجى الاستجابة فوراً.",
      "pt-BR": "Assistência médica é urgentemente necessária em {zone}. Equipe médica do estádio, por favor responda imediatamente.",
      "de-DE": "Medizinische Hilfe wird dringend bei {zone} benötigt. Medizinisches Stadionteam, bitte sofort reagieren.",
      "ja-JP": "{zone}で緊急の医療支援が必要です。スタジアム医療チームは直ちに対応してください。",
      "zh-CN": "{zone}紧急需要医疗援助。体育场医疗团队，请立即响应。",
      "hi-IN": "{zone} पर तत्काल चिकित्सा सहायता की आवश्यकता है। स्टेडियम मेडिकल टीम, कृपया तुरंत प्रतिक्रिया दें।",
      "ko-KR": "{zone}에서 긴급 의료 지원이 필요합니다. 경기장 의료팀은 즉시 대응해 주세요.",
    },
  },
  {
    id: "security-check",
    category: "general",
    slots: ["zone"],
    en: "Security screening is required at {zone}. Please cooperate with stadium security personnel.",
    translations: {
      "es-ES": "Se requiere control de seguridad en {zone}. Por favor coopere con el personal de seguridad.",
      "fr-FR": "Un contrôle de sécurité est requis à {zone}. Veuillez coopérer avec le personnel de sécurité.",
      "ar-SA": "يلزم الفحص الأمني في {zone}. يرجى التعاون مع موظفي الأمن.",
      "pt-BR": "Triagem de segurança é necessária em {zone}. Por favor coopere com a segurança do estádio.",
      "de-DE": "Sicherheitskontrolle ist erforderlich bei {zone}. Bitte kooperieren Sie mit dem Sicherheitspersonal.",
      "ja-JP": "{zone}でセキュリティスクリーニングが必要です。警備員に協力してください。",
      "zh-CN": "{zone}需要安全检查。请配合体育场安保人员。",
      "hi-IN": "{zone} पर सुरक्षा जांच आवश्यक है। कृपया स्टेडियम सुरक्षा कर्मियों के साथ सहयोग करें।",
      "ko-KR": "{zone}에서 보안 검색이 필요합니다. 경기장 보안 요원에게 협조해 주세요.",
    },
  },
  {
    id: "lost-found",
    category: "general",
    slots: ["item", "zone"],
    en: "A lost item has been found: {item}. Please visit the Lost and Found desk at {zone} to claim it.",
    translations: {
      "es-ES": "Se ha encontrado un objeto perdido: {item}. Visite el mostrador de objetos perdidos en {zone} para reclamarlo.",
      "fr-FR": "Un objet perdu a été trouvé : {item}. Veuillez vous rendre au bureau des objets trouvés à {zone}.",
      "ar-SA": "تم العثور على مفقودات: {item}. يرجى زيارة مكتب المفقودات في {zone} للمطالبة به.",
      "pt-BR": "Um item perdido foi encontrado: {item}. Por favor visite o balcão de achados e perdidos em {zone}.",
      "de-DE": "Ein verlorenes Objekt wurde gefunden: {item}. Bitte besuchen Sie den Fundbüroschalter bei {zone}.",
      "ja-JP": "落とし物が見つかりました: {item}。{zone}の遺失物センターにお越しください。",
      "zh-CN": "找到遗失物品：{item}。请前往{zone}的失物招领处认领。",
      "hi-IN": "एक खोई हुई वस्तु मिली है: {item}। कृपया {zone} पर खोया-पाया काउंटर पर जाएं।",
      "ko-KR": "분실물이 발견되었습니다: {item}. {zone}의 분실물 보관소를 방문해 주세요.",
    },
  },
  {
    id: "evacuation",
    category: "emergency",
    slots: [],
    en: "This is an emergency announcement. Please evacuate the stadium calmly and proceed to the nearest exit. Follow staff instructions.",
    translations: {
      "es-ES": "Este es un anuncio de emergencia. Por favor evacue el estadio con calma y diríjase a la salida más cercana. Siga las instrucciones del personal.",
      "fr-FR": "Ceci est une annonce d'urgence. Veuillez évacuer le stade calmement et vous diriger vers la sortie la plus proche. Suivez les instructions du personnel.",
      "ar-SA": "هذا إعلان طارئ. يرجى إخلاء الملعب بهدوء والتوجه إلى أقرب مخرج. اتبعوا تعليمات الموظفين.",
      "pt-BR": "Este é um aviso de emergência. Por favor evacue o estádio com calma e dirija-se à saída mais próxima. Siga as instruções da equipe.",
      "de-DE": "Dies ist eine Notfalldurchsage. Bitte verlassen Sie das Stadion ruhig und gehen Sie zum nächsten Ausgang. Folgen Sie den Anweisungen des Personals.",
      "ja-JP": "緊急アナウンスです。落ち着いてスタジアムを退場し、最寄りの出口へ向かってください。スタッフの指示に従ってください。",
      "zh-CN": "这是紧急广播。请冷静地撤离体育场，前往最近的出口。请遵照工作人员指示。",
      "hi-IN": "यह एक आपातकालीन घोषणा है। कृपया शांति से स्टेडियम खाली करें और निकटतम निकास की ओर जाएं। कर्मचारियों के निर्देशों का पालन करें।",
      "ko-KR": "비상 안내 방송입니다. 침착하게 경기장을 대피하고 가장 가까운 출구로 이동해 주세요. 직원의 지시를 따르세요.",
    },
  },
  {
    id: "food-available",
    category: "food",
    slots: ["zone"],
    en: "Food and beverages are available at {zone}. Enjoy your refreshments at FIFA World Cup 2026!",
    translations: {
      "es-ES": "Hay alimentos y bebidas disponibles en {zone}. ¡Disfrute sus refrigerios en la Copa Mundial de la FIFA 2026!",
      "fr-FR": "Des aliments et boissons sont disponibles à {zone}. Profitez de vos rafraîchissements à la Coupe du Monde FIFA 2026 !",
      "ar-SA": "الطعام والمشروبات متاحة في {zone}. استمتع بمرطباتك في كأس العالم FIFA 2026!",
      "pt-BR": "Alimentos e bebidas estão disponíveis em {zone}. Aproveite no Copa do Mundo FIFA 2026!",
      "de-DE": "Speisen und Getränke sind bei {zone} erhältlich. Genießen Sie Ihre Erfrischungen bei der FIFA WM 2026!",
      "ja-JP": "{zone}で飲食物をご利用いただけます。FIFAワールドカップ2026をお楽しみください！",
      "zh-CN": "{zone}提供餐饮服务。享受您在2026年FIFA世界杯的美食！",
      "hi-IN": "{zone} पर खाना और पेय उपलब्ध है। FIFA विश्व कप 2026 में आनंद लें!",
      "ko-KR": "{zone}에서 음식과 음료를 이용하실 수 있습니다. 2026 FIFA 월드컵을 즐기세요!",
    },
  },
  {
    id: "vip-open",
    category: "vip",
    slots: ["zone"],
    en: "The VIP hospitality area at {zone} is now open. Please present your VIP pass to stadium staff.",
    translations: {
      "es-ES": "El área VIP en {zone} está ahora abierta. Presente su pase VIP al personal del estadio.",
      "fr-FR": "L'espace VIP à {zone} est maintenant ouvert. Veuillez présenter votre pass VIP au personnel.",
      "ar-SA": "منطقة VIP في {zone} مفتوحة الآن. يرجى تقديم تصريح VIP للموظفين.",
      "pt-BR": "A área VIP em {zone} está aberta. Apresente seu passe VIP ao pessoal do estádio.",
      "de-DE": "Der VIP-Bereich bei {zone} ist jetzt geöffnet. Bitte zeigen Sie Ihren VIP-Pass dem Personal.",
      "ja-JP": "{zone}のVIPエリアが開放されました。VIPパスをスタッフに提示してください。",
      "zh-CN": "{zone}的VIP区域现已开放。请向工作人员出示您的VIP通行证。",
      "hi-IN": "{zone} पर VIP क्षेत्र अब खुला है। कृपया स्टेडियम स्टाफ को अपना VIP पास दिखाएं।",
      "ko-KR": "{zone}의 VIP 구역이 이제 열렸습니다. 경기장 직원에게 VIP 패스를 제시해 주세요.",
    },
  },
  {
    id: "seat-reminder",
    category: "general",
    slots: ["gate"],
    en: "A reminder to all fans: please do not block the aisles or emergency exits. Keep pathways clear near {gate}.",
    translations: {
      "es-ES": "Un recordatorio para todos los fanáticos: no bloqueen los pasillos ni las salidas de emergencia cerca de {gate}.",
      "fr-FR": "Un rappel à tous les supporters : ne bloquez pas les allées ni les sorties de secours près de {gate}.",
      "ar-SA": "تذكير لجميع المشجعين: لا تعيقوا الممرات أو مخارج الطوارئ بالقرب من {gate}.",
      "pt-BR": "Um lembrete para todos os torcedores: não bloqueiem corredores ou saídas de emergência perto de {gate}.",
      "de-DE": "Eine Erinnerung an alle Fans: Blockieren Sie keine Gänge oder Notausgänge in der Nähe von {gate}.",
      "ja-JP": "ファンの皆様へ: {gate}付近の通路や非常口を塞がないようにしてください。",
      "zh-CN": "提醒所有球迷：请勿堵塞{gate}附近的通道或紧急出口。",
      "hi-IN": "सभी प्रशंसकों को याद दिलाया जाता है: {gate} के पास गलियारों या आपातकालीन निकास को अवरुद्ध न करें।",
      "ko-KR": "모든 팬들에게 알립니다: {gate} 근처 통로나 비상구를 막지 마세요.",
    },
  },
];

// ─── Slot substitution ─────────────────────────────────────────────────────────

/**
 * Fill template slots with provided values.
 * Pure function — no side effects, fully deterministic.
 *
 * @param template - Text with {slot} placeholders
 * @param slots - Map of slot name → value
 * @returns Filled text
 */
export function fillSlots(
  template: string,
  slots: Record<string, string>
): string {
  let result = template;
  for (const [key, value] of Object.entries(slots)) {
    result = result.replace(new RegExp(`\\{${key}\\}`, "g"), value.trim() || `{${key}}`);
  }
  return result;
}

/**
 * Get the translated text for a template in a given language.
 * Falls back to English if no translation is available.
 *
 * @param template - AnnouncementTemplate
 * @param langCode - BCP-47 code e.g. "es-ES"
 * @returns Translated text string (with unfilled slots)
 */
export function getTranslation(template: AnnouncementTemplate, langCode: string): string {
  return template.translations[langCode] ?? template.en;
}

/**
 * Get the fully resolved announcement text — translated + slots filled.
 * Pure function, testable with fixed inputs.
 */
export function resolveAnnouncement(
  template: AnnouncementTemplate,
  langCode: string,
  slotValues: Record<string, string>
): string {
  const translated = getTranslation(template, langCode);
  return fillSlots(translated, slotValues);
}

// ─── Template lookup helpers ───────────────────────────────────────────────────

/** Find a template by ID. Returns undefined if not found. */
export function getTemplateById(id: string): AnnouncementTemplate | undefined {
  return TEMPLATES.find(t => t.id === id);
}

/** Filter templates by category */
export function getTemplatesByCategory(
  category: AnnouncementTemplate["category"]
): AnnouncementTemplate[] {
  return TEMPLATES.filter(t => t.category === category);
}

/**
 * Validate that all required slots for a template are non-empty.
 * Returns array of missing slot names (empty = all slots filled).
 */
export function getMissingSlots(
  template: AnnouncementTemplate,
  slotValues: Record<string, string>
): string[] {
  return template.slots.filter(s => !slotValues[s]?.trim());
}

// ─── Coverage checker (for CI completeness test) ──────────────────────────────

/**
 * Check which templates are missing translations for a given language.
 * Returns array of template IDs missing translation.
 * Used in CI to assert 100% coverage.
 */
export function getMissingTranslations(langCode: string): string[] {
  return TEMPLATES.filter(t => !t.translations[langCode]).map(t => t.id);
}

// ─── Category metadata ─────────────────────────────────────────────────────────

export const CATEGORY_META: Record<AnnouncementTemplate["category"], { label: string; color: string; emoji: string }> = {
  gate:      { label: "Gate",      color: "#3b82f6", emoji: "🚪" },
  emergency: { label: "Emergency", color: "#ef4444", emoji: "🚨" },
  medical:   { label: "Medical",   color: "#22c55e", emoji: "⚕️"  },
  general:   { label: "General",   color: "#00d4aa", emoji: "📢"  },
  vip:       { label: "VIP",       color: "#f59e0b", emoji: "⭐"  },
  food:      { label: "Food",      color: "#f97316", emoji: "🍔"  },
};
