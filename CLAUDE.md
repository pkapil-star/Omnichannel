<!-- Omnichannel AI Support Agent for Local Businesses — Rules for Claude Code -->

# CLAUDE.md

## Project Context

- Unifies WhatsApp, Instagram, and Gmail messages for small local businesses into one owner dashboard on AWS (Free plan, $0 budget). Firebase is used only for owner login (Auth) and web push (FCM).
- Classifies intent and sentiment, scores FAQ-match confidence (cosine similarity over FAQ embeddings stored in DynamoDB), and routes via a 3-branch gate: auto-reply (Gemini), FCM push, or dashboard queue.
- **Focus: Cloud first, ML minimal.** The AWS deployment is the main deliverable. ML is kept to the minimum: Gemini (AI Studio key) for classification, embeddings and replies, plus the one small trained intent/sentiment classifier already built in `data-pipeline/` as ML evidence. See `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/MEMORY.md`.
- **Cost rule: $0.** Use only the AWS Free plan and always-free services. Never create a resource outside the free limits without asking the developer. Cloud history: GCP, then Azure, now AWS (decided 2026-11-17).

## Rules

1. **Never change the auto-reply gate without explicit test** — Before any change to the confidence threshold or gate logic, ask the developer. This is the most sensitive part of the system.

2. **DynamoDB schema changes need discussion first** — Don't add or rename attributes in conversation items or change table keys without checking. Migrations are manual here.

3. **Env vars only via .env files** — Never hardcode API keys, account IDs, or secrets. Locally use `.env` / `process.env` / dotenv. Deployed Lambdas read them from environment variables set by the infra template, with secrets in SSM Parameter Store. Remind the developer if you see a hardcoded secret.

4. **Channel send APIs are gated** — The outbound Lambda must check the confidence gate result before calling any channel send API. Never add a direct send API call outside the gated Lambda.

5. **One queue per channel in SQS** — Do not combine channels into a single queue. Routing is intentionally separate per channel.

6. **Commit style** — Use Conventional Commits: `feat:`, `fix:`, `refactor:`, `chore:`, `docs:`. Keep commits small and focused.

7. **Training stays minimal** — Cloud is the main focus now. The trained intent/sentiment classifiers in `data-pipeline/` (scikit-learn on Gemini embeddings, 5-fold CV) are the project's ML-training evidence; keep them working but do not expand ML work (no gate-confidence calibrator, no dataset growth, no new models) unless the developer asks. No GPU or fine-tuning jobs. A trained model enters the live gate only after explicit developer approval (rule 1); until then it is offline evidence.

8. **Test before PR** — Always run available tests and lint before pushing. If no test exists for a new feature, write at least one unit test for the critical path.

9. **Dashboard and backend are separate** — Keep the React/Next.js dashboard (Vercel) and the Lambda backend as separate services. Do not mix frontend code into backend folders.

10. **Log everything to `gate_logs`** — Every gate decision (pass/fail, confidence score, intent, channel) must be logged to the DynamoDB `gate_logs` table. Never skip logging for a gate evaluation.

11. **Use the ponytail skill for all code** — Invoke the `ponytail:ponytail` skill before writing, changing, or reviewing any code. Simplest working solution first.

12. **Update MEMORY.md only after major changes** — Major = new service/module, architecture or stack decision, schema change, gate change, phase completed. Skip for small edits, typos, minor fixes.

13. **Cloud first, minimal ML** — The project is still graded in two subjects, but Cloud is the main deliverable and gets the time.
    - Cloud (main): API Gateway, Lambda, SQS, DynamoDB, IAM roles, CloudWatch, SSM Parameter Store, FCM, AWS SAM deploy config, zero-spend budget. Dashboard hosting: Vercel (Hobby, free), auto-deployed from GitHub `main`.
    - ML (minimal): Gemini intent/sentiment classification, embeddings + cosine-similarity FAQ matching, Gemini reply generation, the existing trained classifier with its CV metrics, and one simple gate results table on the labeled set.
    - Keep both subjects working end to end, but spend time on Cloud first. Flag ML gaps to the developer instead of expanding ML.

14. **Branch workflow** — Three branches: `main`, `frontend`, `backend`. Dashboard work goes on `frontend`, backend/functions/data-pipeline work on `backend`. Merge to `main` via PR only after tests and lint pass. Never commit directly to `main`.
    - One folder. `backend` touches only `backend/`, `functions/`, `bridge/`, `data-pipeline/`, `infra/`, `docs/`. `frontend` touches only `dashboard/`. Branches never edit the same files, so merges to `main` do not conflict.
    - Before every `git checkout`, commit (`git add -A && git commit -m "wip: ..."`). Never use `git stash` to switch branches.
    - Close or pause other tools (Antigravity etc.) before switching branches. Never run two agents on different branches in the same folder.

15. **No Claude attribution** — Never add `Co-Authored-By: Claude` or "Generated with Claude Code" lines to commits or PRs.

## Folder Structure (expected)

```
/backend        → Lambda handlers: webhook receiver, SQS classifier worker, shared gate/classify code
/functions      → Lambda: gated outbound send, dashboard HTTP API
/bridge         → Node program on the owner's laptop: links their WhatsApp (QR, linked device) to the AWS webhook and delivers approved replies; demo on/off
/dashboard      → React/Next.js owner dashboard (branch: frontend)
/data-pipeline  → FAQ embedding/seeding scripts, trained classifier (`train.py`)
/docs           → PRD, ARCHITECTURE, SCHEMA, MEMORY, WEEK1
/infra          → AWS SAM template (`template.yaml`) and aws CLI scripts (main part of the cloud focus)
```

## 4-Week Plan (demo for professors)

Goal: a deployed, demoable cloud system (main) plus a small piece of ML evidence. $0: AWS Free plan and always-free services, Gemini AI Studio key, Firebase Spark. Channels: WhatsApp (Meta test number) + simulator script. Instagram and Gmail are future work unless time remains.

Decided: AWS replaces Azure (2026-11-17). FAQ matching is cosine similarity over embeddings stored in DynamoDB (12 FAQs, computed inside Lambda, no vector database). Gemini via AI Studio API key, kept behind one function so the provider can change later. Dashboard polls an API Gateway + Lambda API (no realtime listeners).

Cloud build order: AWS account on the Free plan + zero-spend budget + IAM → DynamoDB tables → SQS queue per channel → webhook Lambda behind API Gateway → classifier worker Lambda (SQS trigger) → gated send Lambda + dashboard API → dashboard on Vercel, Firebase Auth/FCM. Backend deploys with AWS SAM.

| Week | Goal | Cloud | ML | Branch |
|---|---|---|---|---|
| 1 | Foundation | AWS account (Free plan), zero-spend budget, DynamoDB schema (discuss first), simulator script | Labeled dataset (125 messages), sample FAQ file, trained classifier (done) | `backend` |
| 2 | Phase 1 pipeline | API Gateway + webhook Lambda → SQS → worker Lambda → DynamoDB, FCM push, `gate_logs` | Gemini classify inside the worker (trained model stays offline) | `backend` |
| 3 | Dashboard + Phase 2 | Dashboard on Vercel (done), reply-from-dashboard | Embeddings, cosine-similarity match, confidence score, Gemini reply, gated send Lambda | `frontend` + `backend` |
| 4 | Prove it | Real WhatsApp hookup, Analytics screen from `gate_logs`, deploy check | Simple gate results table on the labeled set (route accuracy, false auto-reply count) | both |

Week 4 also: slides, screen-recorded backup demo, short report.

Demo script (5 min): FAQ message auto-replies; angry complaint triggers push, no auto-reply; vague message lands in dashboard queue; show `gate_logs` and evaluation table.

Priority if time runs short: (1) Phase 1 deployed end to end on AWS, (2) RAG + gated auto-reply, (3) dashboard + `gate_logs` analytics, (4) gate results table, (5) Gmail, then Instagram.

Week 1 checklist:
- [x] Labeled dataset in `data-pipeline/dataset.jsonl` (125 rows: intent, sentiment, FAQ match, expected route)
- [x] Sample FAQ file `data-pipeline/faqs.json` (12 FAQs, demo salon)
- [x] Simulator script `backend/simulator.py` (dry run with `-` as URL)
- [x] Trained intent/sentiment classifiers (offline, 5-fold CV: 92.0% intent, 92.8% sentiment)
- [x] DynamoDB schema agreed; 5 tables created by `infra/create_tables.sh`, demo business seeded
- [x] AWS account on the Free plan (needed a payment method: UPI AutoPay added)
- [x] Zero-spend budget
- [ ] IAM user for daily CLI work and MFA on root (CLI currently logs in as root via `aws login`)

## Frontend Plan (`dashboard/`, branch `frontend`)

Stack: Next.js (static export, `output: 'export'`) + Tailwind, Firebase web SDK (Auth, FCM only), hosted on Vercel (Hobby, free): project `omnidesk-dashboard`, https://omnidesk-dashboard.vercel.app, root directory `dashboard/`, auto-deploys on every push to `main`. Firebase values are Vercel env vars. Data comes from an API Gateway HTTP API backed by Lambda, polled every 3-5 s (no realtime listeners). No SSR, no server for the dashboard, so it stays free. Single owner login (Google sign-in, one allowed email); the API verifies the Firebase ID token. Firebase and API config only via `.env.local` (rule 3). Dashboard never calls a channel send API; owner replies go to the gated Lambda (rule 4).

### Design Theme (Updated 2026-11-27)

Warm luxury aesthetic based on espresso brown, warm cream, and baby blue:

| Name | Hex | Role |
|---|---|---|
| **Brown** | `#3B2418` | Primary navigation sidebar, active card outlines, owner chat bubbles |
| **Cream** | `#F2E8DA` | Canvas background, soft warm feel |
| **Cream Light** | `#FAF5EE` | Card panels, middle pane conversation cards |
| **Baby Blue** | `#8EC5FF` | Accent highlights, unread counter pills, action buttons |

Derived tokens:
- `app-brown-dark: #29180F` (deep border contrast)
- `app-cream-muted: #D4C2AA` (subtle dividers)
- `app-blue-soft: #E6F1FE` (selected item background)
- `app-text-main: #28170E` (deep readable espresso text)
- `app-text-muted: #7A6458` (warm secondary text)

### Layout & Screens

1. **Inbox (`/inbox`)**: 2-pane split view. 
   - Left Navigation: Channel options for Unified Inbox, WhatsApp, Instagram, Gmail, SMS with unread counters.
   - Middle List: Search, route filters (Auto, Push, Queue), customer avatars, timestamps, and last message previews.
   - Right Pane: Active thread viewer with AI Gate Decision explanation, message history, and live reply box.
2. **Analytics (`/analytics`)**: Performance overview with 6 stat cards, decision route donut chart, channel volume bar chart, and FAQ knowledge base match frequency.
3. **Login (`/login`)**: Dynamic dual-pane login screen featuring editorial branding on the left and interactive Google Workspace / Email sign-in on the right.

### Frontend Weekly Plan

| Week | Frontend goal | Depends on backend | Status |
|---|---|---|---|
| 1 | Scaffold `dashboard/`, Tailwind, `.env.local.example`. Inbox + Conversation screens on mock data built from `data-pipeline/dataset.jsonl` | Nothing (mock data) | **Completed** (Next.js 14, Tailwind v3, Recharts, 3 screens built & verified) |
| 2 | Swap mock for polling the API. Google sign-in (Firebase Auth). FCM web push: service worker, save device token | DynamoDB schema agreed; messages carry intent, sentiment, confidence, route; read API | Sign-in done (Firebase Auth, owner-only guard); API polling and FCM next |
| 3 | Reply box wired to the gated Lambda. Gate badges and "auto-replied by AI" marker in threads. Deploy to Vercel (done 2026-11-28). KPI cards | Reply endpoint; FCM tokens stored on the business item | Pending |
| 4 | Gate-log charts on Analytics screen, mobile-responsive pass, seeded demo data, screenshots for the report | `gate_logs` read API | Pending |

Rules for this track:
- Frontend can start in Week 1 with no backend, using mock data. Mock shape must match the agreed DynamoDB schema, so agree the schema first.
- Reply path: dashboard calls the gated Lambda over HTTPS (with Firebase ID token), not a database-triggered send.
- Skip for demo: multi-user, settings pages, dark mode toggle, i18n, SSR.
- Run `lint` and `build` before every PR to `main` (rule 8).
