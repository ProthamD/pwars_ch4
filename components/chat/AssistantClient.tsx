"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Session } from "next-auth";
import Navbar from "@/components/Navbar";
import styles from "./AssistantClient.module.css";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface AssistantClientProps {
  session: Session;
}

const LANGUAGES = [
  "English","Spanish","French","Arabic","Portuguese",
  "German","Japanese","Chinese","Hindi","Korean",
];

const STADIUMS = [
  "MetLife Stadium","SoFi Stadium","AT&T Stadium","Levi's Stadium",
  "Hard Rock Stadium","Gillette Stadium","Arrowhead Stadium",
];

const QUICK_PROMPTS: Record<string, string[]> = {
  fan: [
    "Where is the nearest restroom from Section 114?",
    "What time does the next match start?",
    "How do I get from Gate A to my seat?",
    "Where can I find vegetarian food?",
    "What accessibility services are available?",
    "Where is the fan zone?",
  ],
  organizer: [
    "Generate a crowd congestion report for Gate C",
    "Which zones have high density right now?",
    "Suggest staff reallocation for north entrance",
    "What are the peak crowd times today?",
    "Draft an incident report for a medical event",
  ],
  volunteer: [
    "What are my responsibilities for Zone B?",
    "How do I handle a lost child situation?",
    "Translate 'Where is your seat?' to Spanish",
    "What are emergency evacuation procedures?",
    "Generate my shift handover report",
  ],
  staff: [
    "What's the maintenance schedule for today?",
    "How do I report a facility issue?",
    "What are the sustainability targets for this match?",
    "Check energy consumption status",
    "What is the emergency protocol for power failure?",
  ],
};

/**
 * AI Chat Assistant — full-featured conversational UI with Groq AI backend.
 * Features: multilingual, persona-aware, conversation history, quick prompts.
 */
export default function AssistantClient({ session }: AssistantClientProps) {
  const persona = (session.user as { persona?: string }).persona ?? "fan";
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: `👋 Hello, ${session.user?.name?.split(" ")[0]}! I'm your StadiumIQ AI Assistant for FIFA World Cup 2026.\n\nI'm configured as your **${persona.charAt(0).toUpperCase() + persona.slice(1)} Assistant**. Ask me anything about stadium navigation, facilities, operations, or anything else I can help with!\n\nYou can also select a quick prompt below to get started.`,
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [language, setLanguage] = useState("English");
  const [stadium, setStadium] = useState("MetLife Stadium");
  const [sessionId] = useState(`${session.user?.email}-${Date.now()}`);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback(
    async (text?: string) => {
      const msg = (text ?? input).trim();
      if (!msg || loading) return;

      const userMessage: Message = {
        id: `user-${Date.now()}`,
        role: "user",
        content: msg,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setInput("");
      setLoading(true);

      // Build history for context (last 6 messages)
      const history = messages.slice(-6).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: msg,
            persona,
            language,
            sessionId,
            stadium,
            history,
          }),
        });

        if (!res.ok) throw new Error("API error");
        const data = await res.json();

        const aiMessage: Message = {
          id: `ai-${Date.now()}`,
          role: "assistant",
          content: data.response,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, aiMessage]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            content: "⚠️ I'm having trouble connecting right now. Please try again in a moment.",
            timestamp: new Date(),
          },
        ]);
      } finally {
        setLoading(false);
        inputRef.current?.focus();
      }
    },
    [input, loading, messages, persona, language, sessionId, stadium]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([
      {
        id: "welcome-reset",
        role: "assistant",
        content: "Chat cleared. How can I help you?",
        timestamp: new Date(),
      },
    ]);
  };

  const prompts = QUICK_PROMPTS[persona] ?? QUICK_PROMPTS.fan;

  return (
    <div className={styles.page}>
      <Navbar session={session} />
      <div className={styles.layout}>
        {/* Sidebar */}
        <aside className={styles.sidebar} role="complementary" aria-label="Chat settings">
          <h2 className={styles.sidebarTitle}>Settings</h2>

          <div className={styles.field}>
            <label htmlFor="lang-select">🌍 Language</label>
            <select
              id="lang-select"
              className="select"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Select response language"
            >
              {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="stadium-select">🏟️ Stadium</label>
            <select
              id="stadium-select"
              className="select"
              value={stadium}
              onChange={(e) => setStadium(e.target.value)}
              aria-label="Select your current stadium"
            >
              {STADIUMS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>

          <div className={styles.divider} />
          <h3 className={styles.sidebarTitle}>Quick Prompts</h3>
          <div className={styles.prompts} role="list">
            {prompts.map((p) => (
              <button
                key={p}
                className={styles.promptBtn}
                onClick={() => sendMessage(p)}
                disabled={loading}
                aria-label={`Quick prompt: ${p}`}
                type="button"
                role="listitem"
              >
                {p}
              </button>
            ))}
          </div>

          <div className={styles.divider} />
          <button className="btn btn-secondary btn-sm" onClick={clearChat} aria-label="Clear chat history" type="button">
            🗑️ Clear chat
          </button>
        </aside>

        {/* Chat area */}
        <main className={styles.chatArea} role="main" aria-label="AI assistant chat">
          <div className={styles.chatHeader}>
            <div>
              <h1 className={styles.chatTitle}>AI Stadium Assistant</h1>
              <p className={styles.chatSub}>Powered by Groq · Llama 3.3 70B · {language}</p>
            </div>
            <div className={styles.chatBadge} aria-label={`Current mode: ${persona}`}>
              {persona.charAt(0).toUpperCase() + persona.slice(1)} Mode
            </div>
          </div>

          {/* Messages */}
          <div
            className={styles.messages}
            role="log"
            aria-live="polite"
            aria-label="Conversation messages"
            aria-atomic="false"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`${styles.msg} ${msg.role === "user" ? styles.userMsg : styles.aiMsg}`}
                aria-label={`${msg.role === "user" ? "You" : "AI assistant"}: ${msg.content}`}
              >
                <div className={styles.msgAvatar} aria-hidden="true">
                  {msg.role === "user"
                    ? (session.user?.name?.[0] ?? "U")
                    : "🤖"}
                </div>
                <div className={styles.msgBubble}>
                  <div
                    className={styles.msgContent}
                    dangerouslySetInnerHTML={{
                      __html: msg.content
                        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
                        .replace(/\n/g, "<br/>")
                        .replace(/^• /gm, "&#8226; "),
                    }}
                  />
                  <time
                    className={styles.msgTime}
                    dateTime={msg.timestamp.toISOString()}
                    aria-label={`Sent at ${msg.timestamp.toLocaleTimeString()}`}
                  >
                    {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </time>
                </div>
              </div>
            ))}

            {loading && (
              <div className={`${styles.msg} ${styles.aiMsg}`} aria-label="AI assistant is typing" role="status">
                <div className={styles.msgAvatar} aria-hidden="true">🤖</div>
                <div className={styles.msgBubble}>
                  <div className={styles.typing} aria-label="Typing indicator">
                    <span /><span /><span />
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} aria-hidden="true" />
          </div>

          {/* Input */}
          <form
            className={styles.inputArea}
            onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
            aria-label="Send message form"
          >
            <textarea
              ref={inputRef}
              id="chat-input"
              className={styles.textarea}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Ask anything as a ${persona}... (Enter to send, Shift+Enter for new line)`}
              rows={2}
              disabled={loading}
              aria-label="Type your message"
              aria-multiline="true"
              maxLength={1000}
            />
            <button
              type="submit"
              className={`btn btn-primary ${styles.sendBtn}`}
              disabled={loading || !input.trim()}
              aria-label="Send message"
            >
              {loading ? <span className="spinner" aria-hidden="true" /> : "Send ↑"}
            </button>
          </form>
        </main>
      </div>
    </div>
  );
}
