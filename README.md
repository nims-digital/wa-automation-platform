# NSK — WhatsApp Automation & AI Customer Support Platform
**The Winner's Academy** — knowledge • Discipline • Success

A production-oriented WhatsApp Business CRM / shared inbox built on the **official Meta WhatsApp Cloud API**, MongoDB, and a real-time backend + React frontend. No Baileys, no whatsapp-web.js, no QR-code hacks — only Meta's official integration.

## Build status: Phase 1 + Phase 2 complete

**Backend**
- MongoDB models: User, Contact, Conversation, Message, AIConfiguration, WhatsAppConfiguration, AuditLog
- Auth: one-time admin setup wizard, login/logout, bcrypt hashing, JWT in HTTP-only cookies, login rate limiting, account lockout
- Meta WhatsApp Cloud API service layer: text, media, interactive buttons/lists, templates, message status
- Webhook system: `GET/POST /webhook` with signature verification, idempotency, contact/conversation upsert
- AI service abstraction (`generateReply`, `generateSuggestion`, `classifyMessage`, `detectHumanHandoff`) — defaults to Anthropic, OpenAI supported
- AI ↔ Human mode logic and auto-handoff
- Real-time layer (Socket.IO) for message/conversation events
- Full REST API: conversations, messages (text/media/interactive/template), contacts + notes/tags, analytics, Settings (WhatsApp/AI/Database), Users, Templates, Audit Logs, System Status
- Security: helmet, CORS, rate limiting, encrypted secrets at rest, masked settings responses, role-based authorization, audit logging, async error handling (no hanging requests on DB errors)

**Frontend (React + Vite + Tailwind v4)**
- Branded design system: ink-navy/brass/sage palette, Source Serif 4 + Inter type, signature `ModeSwitcher` medallion toggle
- Setup wizard, Login, role-aware Sidebar/Topbar with live connection indicator
- Dashboard with all analytics cards
- Three-column Inbox: conversation list (filters/search/unread), chat window (status ticks, media, date separators), message composer (text, attachments, **voice recording**, **interactive buttons**, **template sending**, AI suggestion accept/edit/dismiss), contact panel (tags, internal notes) — fully wired to Socket.IO for real-time updates
- Contacts (searchable/paginated), Analytics (date-range charts), Settings (AI Agent / WhatsApp / Database / Security), Users, Audit Logs, Templates, Profile

Both were smoke-tested together in this environment: backend boots cleanly, the Vite dev server's `/api` proxy correctly reaches the backend, and every route module resolves and compiles with zero errors. (No live MongoDB or Meta credentials exist in this sandbox, so end-to-end message flow needs to be verified with your own MongoDB instance and Meta app.)

## Quick start

### Option A — Docker Compose (recommended, spins up MongoDB + backend + frontend)
```bash
cp backend/.env.example backend/.env   # fill in real values
docker compose up --build
```
- Backend: http://localhost:5000
- Frontend: http://localhost:8080 (proxies `/api`, `/webhook`, `/socket.io` to the backend container)

### Option B — Run locally
```bash
# Backend
cd backend
cp .env.example .env    # fill in your real values
npm install
npm run dev              # nodemon, or `npm start` for plain node

# Frontend (separate terminal)
cd frontend
npm install
npm run dev               # http://localhost:5173, proxies /api to localhost:5000
```

### Required setup steps
1. Start MongoDB (local, Docker, or Atlas) and set `MONGODB_URI` in `backend/.env`.
2. Set `JWT_SECRET` and `SETTINGS_ENCRYPTION_KEY` in `backend/.env` to long random strings.
3. Open the frontend — since no admin exists yet, it redirects to the **Setup** wizard automatically. Create the first administrator there. Registration is disabled automatically after that.
4. In **Settings → WhatsApp**, enter your Meta Access Token, Verify Token, Phone Number ID, WABA ID, App ID, App Secret, and API version, then **Test connection**.
5. Point your Meta App's webhook at `https://your-domain.com/webhook` using the Verify Token you configured. Meta calls `GET /webhook` to confirm — the Settings page will show "Verified" once it succeeds.
6. In **AI Agent** settings, add your AI provider API key, configure the system prompt/business info, and toggle **Enable AI**.
7. Send a WhatsApp message to your business number — it lands in the webhook, appears live in the Inbox, and (if the conversation is in AI mode) gets an AI-generated reply automatically.

### Getting Meta credentials
You'll need a Meta Business App with the WhatsApp product added, a WhatsApp Business Account (WABA), and a test or production phone number. See Meta's official docs: https://developers.facebook.com/docs/whatsapp/cloud-api/get-started

## Notes on this build
- Sensitive values (Access Token, App Secret, AI API key) are encrypted at rest with AES and never returned in full through the API — only masked previews.
- The webhook validates Meta's `X-Hub-Signature-256` against your App Secret when configured.
- Outbound sends retry transient failures with exponential backoff and stop on permanent (4xx) errors.
- Templates are read live from Meta — the app never claims a template is approved unless Meta's API reports it.
- Async route errors are caught and converted to clean HTTP error responses (via `express-async-errors`) rather than hanging the request — this was caught and fixed during testing.
- The MongoDB reconnect logic registers its event listeners once at startup rather than per retry, avoiding a listener leak under prolonged outages — also caught and fixed during testing.

## What's not built yet
- Voice notes are recorded in-browser as WebM and sent as-is; per the spec's "convert server-side when necessary to a Meta-compatible format" note, add server-side transcoding (e.g. ffmpeg to AAC/OGG) if your target devices need it before going to production.
- No automated test suite yet (see spec §43 for the full test checklist to build against).
