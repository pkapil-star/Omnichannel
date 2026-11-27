<!-- Omnichannel AI Support Agent for Local Businesses — Living project state tracker (read and update as work progresses) -->

# Project Memory

## Current Phase

Phase 1 — Ingest + Classify + Notify (in progress). Since 2026-11-17 the focus is Cloud first on AWS ($0 Free plan), ML minimal.

## What's Built

- Docs: PRD, ARCHITECTURE, SCHEMA, MEMORY, WEEK1 in `docs/`, all rewritten for AWS
- Labeled dataset (125 rows) and sample FAQ file (12 FAQs) in `data-pipeline/`
- Simulator script `backend/simulator.py`
- Repo with 3 branches on GitHub
- Gemini zero-shot classifier `backend/classifier.py` (`classify()` for intent + sentiment, `embed()` for embeddings) and `data-pipeline/evaluate.py` (scores it on the dataset, a full run writes `baseline.json`)
- **Trained models (2026-10-27, commit 5509675)**: `data-pipeline/train.py` embeds the 125 rows with `gemini-embedding-001` (cached in `embeddings.npz`, gitignored), trains scikit-learn Logistic Regression (`class_weight="balanced"`), and scores it with 5-fold stratified CV. Saves `data-pipeline/models/{intent,sent}.joblib` and `metrics.json`. Unit test `test_train.py` needs no API
  - Intent: 92.0% accuracy, macro-F1 0.88 (weakest: `other` 0.74, 14 examples)
  - Sentiment: 92.8% accuracy, macro-F1 0.85 (negative 1.00, weakest: `positive` 0.61, 12 examples)
  - Free tier embeds 100 texts/minute, so `train.py` waits 61 s between batches of 50
- Local Python venv `.venv/` (gitignored), deps in `backend/requirements.txt` (`google-genai`, `scikit-learn`)
- DynamoDB table creation script `infra/create_tables.sh` (5 tables, provisioned 5/5 each)
- Root `package.json` with three.js, GSAP, framer-motion, lenis, motion (for landing page / 3D, not the dashboard)
- **Frontend Dashboard Scaffolded, Redesigned & Verified (2026-11-27, branch: `frontend`)**:
  - Full Next.js 14 App Router project in `dashboard/` with static export (`output: 'export'`)
  - **Aesthetic Warm Palette**: Deep Espresso Brown (`#3B2418`), Warm Cream (`#F2E8DA` / `#FAF5EE`), Baby Blue highlights (`#8EC5FF`), and warm semantic tags
  - **Platform-Dedicated Left Navigation**: Dedicated views for Unified Inbox, WhatsApp, Instagram, Gmail, and SMS with real-time unread counter pills
  - **Dynamic 2-Pane Split Layout**:
    1. **Inbox Pane (Left)**: Compact customer list with platform badges, route pills, search bar, and decision filter chips
    2. **Active Thread (Right)**: Full conversation history, AI decision reasoning bar, interactive reply box (press Enter to send), and resolve toggle
  - **Dynamic Login Experience** (`app/login/page.js`): Dual-panel login with editorial branding, Google sign-in simulation, password reveal, loading states, and secure Firebase badging
  - **Analytics Screen** (`app/analytics/page.js`): Updated to the cream/brown/blue aesthetic with 6 stat cards, route donut chart, channel volume bar chart, and knowledge base hits chart
  - Build passes cleanly with 19/19 static pages generated

## What's In Progress

- AWS setup: create the account on the Free plan (developer action, card requirement unconfirmed), zero-spend budget, IAM user for the CLI
- Trained models stay offline; the backend classifies with the Gemini prompt
- Frontend Week 1 complete; ready for Week 2 (connecting Firebase Auth & live polling API)
- Dropped for now (optional if time is left): Gemini zero-shot baseline run, gate-confidence calibrator, more labeled rows

## Decisions Made

- Confidence threshold: starting at 0.85 (to be tuned via `gate_logs` data)
- Initial channels: WhatsApp + Gmail (Instagram added in Phase 2)
- Dashboard: React/Next.js (not Vue, not plain HTML)
- **Focus shift (2026-11-17): Cloud first, ML minimal.** The trained intent/sentiment classifiers already built (`data-pipeline/train.py`) are the ML-training evidence. No calibrator, no dataset growth, no new models unless the developer asks. A trained model enters the live gate only with developer approval (rule 1)
- **Cloud moved to AWS (2026-11-17), $0 budget.** History: GCP (no billing available), then Azure for Students (2026-10-27), then AWS. The project PDF will be updated to match. Mapping: API Gateway + webhook Lambda, SQS queue per channel, worker Lambda (SQS trigger), gated send Lambda, dashboard API Lambda, DynamoDB (data + `gate_logs`), S3 + CloudFront (dashboard hosting), CloudWatch, IAM roles, SSM Parameter Store, AWS SAM in `infra/`. Region `ap-south-1` (to confirm)
- **Why not Azure:** it worked (CLI logged in) but the developer chose AWS. Azure needed Service Bus Standard (~$10/month) for topics, which breaks the $0 rule
- **FAQ matching without a vector database:** DynamoDB has no vector search, so FAQ embeddings sit on the FAQ items and the worker computes cosine similarity in memory (12 FAQs). Paid vector options only if the FAQ set grows
- **Free-tier guardrails:** DynamoDB provisioned 5 RCU/WCU per table (25/25 total, the always-free limit, on-demand is not free); SQS and Lambda stay under 1 million requests a month; AWS Budgets zero-spend alert on any charge. The Free plan closes after 6 months or when credits run out
- Firebase kept only for Auth (Google sign-in) and FCM web push, on the free Spark plan. Firestore and BigQuery are no longer used
- Dashboard polls an API Gateway + Lambda API every 3-5 s instead of realtime listeners. API Gateway WebSocket is the upgrade path
- Gate log is the DynamoDB `gate_logs` table (replaces BigQuery); analytics charts come from it, no Looker Studio
- Gemini via AI Studio key (`GEMINI_API_KEY`) through `google-genai`, behind one function. Back to the key from Vertex because there is no billing. Free tier is about 20 requests/day per model, enough for the demo but not for running all 125 rows at once; spread the evaluation over days or use a model with a higher limit
- DynamoDB schema is proposed in `docs/SCHEMA.md` (same attributes as the approved Firestore schema plus table keys, `businessId`, `conversationId`). Needs developer approval before use
- Branches: `main`, `frontend`, `backend`. Functions and data-pipeline live on `backend`
- Initial channels for the 4-week demo: WhatsApp (Meta test number) + simulator script. Gmail and Instagram are future work
- Auto-reply stays on, RAG-only: confident FAQ + non-negative sentiment gets a reply; complaints and negative sentiment only notify the owner. This extends the project PDF, which says the agent never sends replies. State this in the report and demo
- Plan: 4 weeks, dashboard has Inbox and Conversation screens plus Analytics from `gate_logs` (Looker Studio dropped with BigQuery). Frontend prompt written, mock data from `data-pipeline/dataset.jsonl`
- Pending developer OK ("apply"): web chat widget as the real channel instead of WhatsApp (avoids Meta approval delay), Gemini one-line owner summary on every message, one Gemini call for intent + sentiment + summary. Not yet in PRD/ARCHITECTURE

## Frontend Design Decisions (Updated 2026-11-27)

### Color Palette — Warm Luxury Palette (Brown, Cream & Baby Blue)

Primary anchor colors:

| Name | Hex | Role |
|---|---|---|
| **Brown** | `#3B2418` | Deep rich espresso brown for navigation sidebar, active cards, text headers |
| **Cream** | `#F2E8DA` | Canvas background, soft warm feel |
| **Cream Light** | `#FAF5EE` | Card panels, chat container |
| **Baby Blue** | `#8EC5FF` | Highlight accent, unread indicators, active tab selection |

Derived tokens:
- `app-brown-dark: #29180F` (borders & deepest contrast)
- `app-cream-muted: #D4C2AA` (subtle dividers)
- `app-blue-soft: #E6F1FE` (active selection tint)
- `app-text-main: #28170E` (warm readable espresso text)
- `app-text-muted: #7A6458` (soft cocoa metadata)

### Layout & Navigation Architecture

- **Dedicated Channel Tabs**: Left sidebar features distinct platform navigation (Unified Inbox, WhatsApp, Instagram, Gmail, SMS) with live unread badge counters.
- **2-Pane Split View**:
  - Left: Compact conversation list with search, route badges (Auto, Push, Queue), and customer snippets.
  - Right: Dedicated thread viewer with AI gate decision inspection bar, chat bubbles (Customer vs Auto vs Owner), and quick reply input.
- **Authentication**: Dedicated dual-pane Login Page (`/login`) with Google sign-in and email/password authentication.
- **Performance**: Analytics dashboard (`/analytics`) with Recharts visual graphs.

### Tech Stack

- Next.js (static export `output: 'export'`) + Tailwind CSS
- Chart library: TBD (recharts or CSS bars)
- State: React Context + useState (or zustand)
- Routing: Next.js App Router (`/app`)
- Icons: lucide-react
- Polling: custom hook with setInterval + fetch
- Separate `dashboard/package.json` (not root)

### Mock Data (Week 1)

- `mock/conversations.json`, `mock/messages.json`, `mock/gateLogs.json`, `mock/faqs.json`
- Generated from `data-pipeline/dataset.jsonl` and `data-pipeline/faqs.json`
- `useMockAPI()` hook returns same interface as future real API hook

### Decisions Made (Frontend)

- **Layout**: Separate pages chosen (Inbox → click conversation card → Conversation view), keeping it responsive and clean on both mobile and desktop.
- **Charts**: Recharts chosen for rich, responsive visualizations on the Analytics dashboard.
- **Animations**: Framer-motion used for transition effects and interactive feedback across components.
- **Tailwind Version**: Tailwind CSS v3 pinned with custom PostCSS config to support seamless `@apply` / utility class workflows without v4 post-processing overhead.
- **Static Export**: Conversation view uses server pre-rendering with `generateStaticParams()` matching mock conversations alongside client interaction components for full SSG static export capability.

### Open Frontend Questions (Status)

- Side-by-side inbox+thread vs separate pages? -> **Decided: Separate pages** (simpler, mobile-friendly).
- Root package.json 3D/animation packages vs dashboard? -> **Decided: Dashboard uses its own scoped dependencies in `dashboard/package.json`**.
- Chart library? -> **Decided: Recharts**.
- FAQ editing screen — in scope for demo or skip? (Skip for now, keep demo focused on inbox/analytics).

## Open Questions

- Should the trained intent/sentiment models replace the Gemini prompt in the live classifier (cheaper, no daily limit), or stay offline evidence only? Gate change, needs developer approval
- Working-tree files were converted to CRLF by another tool, while the repo uses LF. Add a `.gitattributes` (`* text=auto eol=lf`) to stop the noise?
- How to handle conversation truncation for long threads passed to Gemini?
- Rate limit handling for WhatsApp Cloud API (429 → exponential backoff strategy?)
- Does AWS signup need a card? Do the credits last 6 or 12 months? Sources disagreed (Brave AI summary vs AWS FAQ snippet); confirm on `aws.amazon.com/free`
- Leftover Azure state, no cost: empty resource group `omnichannel-rg` (centralindia) and 5 registered resource providers. Delete the group, or keep Azure as a fallback?
- Keep Firebase Auth, or switch owner login to Cognito (AWS-native, JWT authorizer needs no code)? Kept Firebase for now to avoid rework

## Blockers

- AWS account not created yet (developer action). Whether a card is needed is unconfirmed

## Next Steps

1. Developer: create the AWS account on the Free plan, confirm whether a card is needed and the credit expiry
2. Developer: OK to create the zero-spend budget and an IAM user for the CLI, then `aws configure`
3. Developer: approve or change the DynamoDB schema in `docs/SCHEMA.md`
4. Create the five DynamoDB tables (provisioned 5/5) and seed the demo business and 12 FAQ embeddings
5. SQS queue per channel (`whatsapp`, `simulator`) with a dead-letter queue
6. Webhook Lambda behind API Gateway, then the worker Lambda (SQS trigger, Gemini classify, cosine match, gate, `gate_logs`). Install AWS CLI and SAM CLI locally
7. Gated send Lambda and the dashboard API Lambda
8. **Frontend (branch `frontend`)**: [COMPLETED] scaffolded `dashboard/` with Next.js 14 + Tailwind v3, dark theme (#2B2D31 / #D9DADC / #FFC93C), mock data, Inbox + Conversation + Analytics screens, build passing (14/14 static pages generated)
9. ML minimal: one gate results table on the labeled set
10. Developer: reply "apply" for the web widget, summary and one-call classification (still pending)
