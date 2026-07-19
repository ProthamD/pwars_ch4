# 🏟️ StadiumIQ — FIFA World Cup 2026 GenAI Stadium Assistant

[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://typescriptlang.org)
[![Groq](https://img.shields.io/badge/AI-Groq%20Llama%203.3%2070B-orange)](https://groq.com)
[![MongoDB](https://img.shields.io/badge/DB-MongoDB%20Atlas-green)](https://mongodb.com)
[![License](https://img.shields.io/badge/license-MIT-brightgreen)](LICENSE)

> An AI-powered platform that enhances stadium operations and the tournament experience for fans, organizers, volunteers, and venue staff at the FIFA World Cup 2026.

---

## 🎯 Chosen Vertical

**Multi-Persona Stadium Operations Intelligence**

StadiumIQ targets all four challenge personas in a single unified platform, providing persona-specific GenAI assistance for:
- **Navigation** — AI wayfinding with interactive stadium maps and real-time crowd overlays
- **Crowd Management** — Live density alerts with AI-generated operational recommendations  
- **Multilingual Assistance** — 10+ language support for global World Cup audiences
- **Accessibility** — WCAG 2.1 AA compliant, screen-reader ready, accessible routes
- **Operational Intelligence** — Real-time alerts, incident reporting, staff coordination
- **Transportation** — Shuttle, parking, and transit guidance via AI assistant

---

## 🚀 Features

### ⚽ Fan Experience
- AI chatbot for stadium navigation, seat finding, and facility info
- Interactive SVG stadium map with crowd density heatmap
- Food courts, restrooms, merchandise, medical aid locations
- Transport and parking guidance
- Accessibility-first routing

### 📋 Organizer Tools
- Real-time crowd density dashboard with severity-coded alerts
- AI-predicted bottleneck warnings with actionable recommendations
- Incident report generation via AI
- Staff assignment briefings

### 🤝 Volunteer Support
- Zone-specific briefings and escalation guides
- Multilingual fan communication templates
- Shift handover report generation
- Emergency protocol quick-access

### 🔧 Venue Staff
- Maintenance checklist and facility status AI assistant
- Sustainability and energy monitoring guidance
- Supply chain and inventory alerts
- Safety compliance and emergency procedures

---

## 🏗️ Architecture

```
app/
├── api/
│   ├── auth/[...nextauth]/     # Google OAuth (NextAuth v5)
│   ├── chat/                   # Groq AI endpoint (Llama 3.3 70B)
│   ├── alerts/                 # Stadium operational alerts
│   ├── user/persona/           # Persona & language preferences
│   └── health/                 # Health check
├── login/                      # Login page (Google OAuth)
├── dashboard/                  # Persona-aware main dashboard
├── assistant/                  # AI Chat interface
├── navigation/                 # Stadium map + AI wayfinding
└── alerts/                     # Live alerts dashboard

components/
├── Navbar.tsx                  # Navigation with persona indicator
├── dashboard/DashboardClient   # Stats, persona selector, quick actions
├── chat/AssistantClient        # Full AI chat UI
├── alerts/AlertsClient         # Severity-filtered live alerts
└── navigation/NavigationClient # Interactive SVG map + AI directions

lib/
├── mongodb.ts                  # Cached MongoDB connection
├── groq.ts                     # Groq AI client + persona prompts
├── auth.ts                     # NextAuth configuration
└── models/
    ├── User.ts                 # User schema (persona, language)
    ├── ChatLog.ts              # AI conversation persistence
    └── Alert.ts                # Stadium operational alerts

__tests__/
├── lib/groq.test.ts            # Prompt builder unit tests
├── lib/validation.test.ts      # Security/input validation tests
└── lib/alerts.test.ts          # Alert model validation tests
```

---

## 🤖 AI Approach & Logic

### Model
**Groq API — Llama 3.3 70B Versatile**

### Persona-Aware Prompting
Each user role receives a tailored system prompt:

| Persona | Focus Areas |
|---------|------------|
| Fan | Navigation, facilities, transport, schedule, accessibility |
| Organizer | Crowd ops, staff coordination, incident reports, analytics |
| Volunteer | Zone briefings, escalation protocols, multilingual comms |
| Staff | Maintenance, sustainability, safety, supply management |

### Multilingual Support
The AI automatically responds in the user's selected language (10+ languages: English, Spanish, French, Arabic, Portuguese, German, Japanese, Chinese, Hindi, Korean).

### Context Persistence
- Last 6 messages (3 exchanges) kept in context for coherent multi-turn conversations
- Full conversation history persisted to MongoDB Atlas for analytics

### Decision Logic
```
User sends message
   → Auth check (JWT session)
   → Input sanitization (XSS prevention, length limit)
   → Build context-aware prompt (persona + language + stadium)
   → Send to Groq (Llama 3.3 70B, max 512 tokens, temp 0.7)
   → Return structured response
   → Persist to MongoDB (async, non-blocking)
```

---

## 🛠️ Tech Stack

| Component | Technology |
|-----------|-----------|
| Framework | Next.js 16 (App Router, TypeScript) |
| AI | Groq API — Llama 3.3 70B Versatile |
| Auth | NextAuth v5 (Google OAuth 2.0) |
| Database | MongoDB Atlas (Mongoose ODM) |
| Styling | Vanilla CSS with CSS Modules |
| Testing | Jest + React Testing Library |
| Deployment | Vercel (recommended) |

---

## ⚙️ Setup & Installation

### Prerequisites
- Node.js 18+
- npm 9+
- MongoDB Atlas account
- Google OAuth credentials
- Groq API key

### 1. Clone & Install
```bash
git clone <your-repo-url>
cd stadiumiq
npm install
```

### 2. Environment Variables
Create `.env.local`:
```env
MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>/stadiumiq?...
NEXTAUTH_SECRET=<generate with: openssl rand -hex 32>
NEXTAUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=<your-google-client-id>
GOOGLE_CLIENT_SECRET=<your-google-client-secret>
GROQ_API_KEY=<your-groq-api-key>
```

### 3. Run Development Server
```bash
npm run dev
```
Visit http://localhost:3000

### 4. Run Tests
```bash
npm test
npm run test:coverage
```

---

## 🧪 Testing

```
PASS __tests__/lib/groq.test.ts        (8 tests)
PASS __tests__/lib/validation.test.ts  (12 tests)
PASS __tests__/lib/alerts.test.ts      (9 tests)
```

Test coverage areas:
- **Groq prompt builder** — persona prompts, language injection, content verification
- **Input validation/sanitization** — XSS prevention, length limits, persona & language whitelisting
- **Alert validation** — severity/category enum enforcement, field constraints

---

## 🌐 Deployment (Vercel)

```bash
npm run build    # verify build
vercel --prod    # deploy to Vercel
```

Set all `.env.local` variables in Vercel project settings → Environment Variables.

Update `NEXTAUTH_URL` to your production domain.

---

## ♿ Accessibility

- **WCAG 2.1 AA** compliant
- All interactive elements have `aria-label`, `aria-expanded`, `aria-live`
- Semantic HTML: `<main>`, `<nav>`, `<aside>`, `<section>`, `<article>`, `<header>`
- Role attributes: `role="feed"`, `role="log"`, `role="radiogroup"`, `role="status"`
- Keyboard navigable (Tab order, Enter/Space for buttons)
- Screen reader compatible (`aria-live="polite"` for dynamic content)
- Color contrast ≥ 4.5:1 (WCAG AA)
- Focus visible indicators on all interactive elements

---

## 🔒 Security

- **Authentication** — NextAuth v5 JWT sessions, Google OAuth only
- **Authorization** — Middleware guards all non-public routes
- **Input sanitization** — XSS prevention (strip `<>` tags), 1000-char limit
- **Enum validation** — Persona and category inputs whitelisted server-side
- **No secrets in client** — All API keys in server-only env vars
- **MongoDB** — Parameterized Mongoose queries prevent injection
- **Rate limiting** — Groq response capped at 512 tokens

---

## 📊 Assumptions

1. Stadium data is static for demo purposes; real deployment would integrate live stadium APIs
2. Crowd density shown uses simulated data; production would connect to sensor feeds
3. Google OAuth is the only authentication provider (no email/password)
4. The Groq Llama 3.3 70B model is assumed available under the provided API key
5. MongoDB Atlas connection is pre-configured with appropriate network access
6. All 16 FIFA World Cup 2026 venues share the same navigation schema (simplified)

---

## 📁 Project Structure Summary

```
stadiumiq/
├── __tests__/          Unit tests (Jest)
├── app/                Next.js App Router pages & API routes
├── components/         React client components
├── lib/                Shared utilities (DB, AI, Auth, Models)
├── public/             Static assets
├── .env.local          Environment variables (not committed)
├── jest.config.ts      Jest configuration
├── jest.setup.ts       Testing library setup
├── middleware.ts        Auth middleware
├── next.config.ts      Next.js configuration
└── README.md           This file
```

---

## 👨‍💻 Author

Built for the FIFA World Cup 2026 GenAI Challenge.

*Powering the beautiful game with beautiful AI.*
