/**
 * @fileoverview Groq AI client configuration and utility functions.
 * Provides access to Llama 3.3 70B for stadium operations assistance.
 */

import Groq from "groq-sdk";

/** Groq client singleton */
let groqClient: Groq | null = null;

/**
 * Returns the Groq client instance.
 * @returns {Groq} Configured Groq SDK client
 */
export function getGroqClient(): Groq {
  if (!groqClient) {
    groqClient = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    });
  }
  return groqClient;
}

/** Supported user personas */
export type Persona = "fan" | "organizer" | "volunteer" | "staff";

/** Supported languages for multilingual support */
export type SupportedLanguage =
  | "English"
  | "Spanish"
  | "French"
  | "Arabic"
  | "Portuguese"
  | "German"
  | "Japanese"
  | "Chinese"
  | "Hindi"
  | "Korean";

/**
 * Builds a system prompt tailored to the user's persona and language.
 * @param {Persona} persona - The user's role
 * @param {SupportedLanguage} language - The preferred response language
 * @returns {string} System prompt for the AI
 */
export function buildSystemPrompt(persona: Persona, language: SupportedLanguage): string {
  const personaContext: Record<Persona, string> = {
    fan: `You are StadiumIQ Fan Assistant for the FIFA World Cup 2026. Help fans with:
- Stadium navigation, gate directions, seat finding
- Facilities: restrooms, food courts, merchandise shops, medical aid
- Match schedules, team information, rules
- Transport: parking, metro, shuttle buses, ride-sharing drop zones
- Accessibility services for disabled visitors
- Lost & found, emergency contacts
Be friendly, enthusiastic about football, and concise. Celebrate the World Cup spirit!`,

    organizer: `You are StadiumIQ Operations Assistant for FIFA World Cup 2026 organizers. Help with:
- Crowd density analysis and bottleneck prediction
- Gate management and fan flow optimization
- Staff coordination and resource allocation
- Incident logging and report generation
- Schedule adherence and timeline management
- VIP zone and media section management
Be professional, data-driven, and action-oriented. Provide clear operational insights.`,

    volunteer: `You are StadiumIQ Volunteer Assistant for FIFA World Cup 2026. Help volunteers with:
- Zone assignments and shift briefings
- Escalation protocols for incidents
- Fan assistance scripts in multiple languages
- Shift handover report generation
- Uniform and equipment checkpoints
- Emergency procedures and first aid locations
Be supportive, clear, and provide step-by-step guidance.`,

    staff: `You are StadiumIQ Venue Staff Assistant for FIFA World Cup 2026. Help venue staff with:
- Facility maintenance schedules and checklists
- Equipment status monitoring
- Sustainability: energy, water, waste management
- Supply inventory and restocking alerts
- Safety inspections and compliance checks
- Emergency protocol activation
Be technical, precise, and prioritize safety above all.`,
  };

  return `${personaContext[persona]}

IMPORTANT: Respond in ${language}. Keep responses concise (under 200 words unless detail is requested). 
Format with bullet points where helpful. Always prioritize safety information.
Current event: FIFA World Cup 2026 (USA, Canada, Mexico)
Venues include: MetLife Stadium, SoFi Stadium, AT&T Stadium, Levi's Stadium, and 13 other stadiums.`;
}

/**
 * Sends a chat message to Groq and returns the response.
 * @param {string} userMessage - The user's input message
 * @param {Persona} persona - The user's role
 * @param {SupportedLanguage} language - Preferred response language
 * @param {Array} history - Previous conversation messages
 * @returns {Promise<string>} AI response text
 */
export async function getChatResponse(
  userMessage: string,
  persona: Persona,
  language: SupportedLanguage,
  history: Array<{ role: "user" | "assistant"; content: string }> = []
): Promise<string> {
  const client = getGroqClient();
  const systemPrompt = buildSystemPrompt(persona, language);

  const messages = [
    { role: "system" as const, content: systemPrompt },
    ...history.slice(-6), // keep last 3 exchanges for context
    { role: "user" as const, content: userMessage },
  ];

  const completion = await client.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages,
    max_tokens: 512,
    temperature: 0.7,
    stream: false,
  });

  return completion.choices[0]?.message?.content ?? "I'm unable to respond at this time. Please try again.";
}
