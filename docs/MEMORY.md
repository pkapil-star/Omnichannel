<!-- Omnichannel AI Support Agent for Local Businesses — Living project state tracker (read and update as work progresses) -->

# Project Memory

## Current Phase

Phase 1 and Phase 2 are deployed and demoable (2026-12-02): WhatsApp (via the laptop bridge) and the simulator -> AWS webhook -> SQS -> worker + gate -> gated auto-reply, with the Vercel dashboard reading real data. Focus is Cloud first on AWS ($0 Free plan), ML minimal. How to run, deploy and demo it: `docs/RUNBOOK.md`.

## What's Built

- **Live system (2026-12-02):** AWS stack `omnichannel` in `ap-south-1` (SAM, `infra/template.yaml`): webhook Lambda, worker Lambda (SQS triggers on `whatsapp` and `simulator`), gated send Lambda, bridge Lambda (`/bridge/outbox`, `/bridge/ack`), dashboard API Lambda (`/api/...` behind a Firebase JWT authorizer), 5 DynamoDB tables, SQS queues `whatsapp`, `simulator` (+DLQs) and `whatsapp-out`, SSM parameters, zero-spend budget. `bridge/` (Node, Baileys) links the developer's WhatsApp. Verified end to end: a real WhatsApp message through the bridge, FAQ auto-reply, complaint shown as Urgent without a reply. Run/deploy/demo steps and secrets map: `docs/RUNBOOK.md`
- Docs: PRD, ARCHITECTURE, SCHEMA, MEMORY, WEEK1 in `docs/`, all rewritten for AWS
- Labeled dataset (125 rows) and sample FAQ file (12 FAQs) in `data-pipeline/`
- Simulator script `backend/simulator.py`
- Repo with 3 branches on GitHub
- Gemini zero-shot classifier `backend/classifier.py` (`classify()` for intent + sentiment, `embed()` for embeddings) and `data-pipeline/evaluate.py` (scores it on the dataset, a full run writes `baseline.json`)
- **Trained models (2026-10-27, commit 5509675)**: `data-pipeline/train.py` embeds the 125 rows with `gemini-embedding-001` (cached in `embeddings.npz`, gitignored), trains scikit-learn Logistic Regression (`class_weight="balanced"`), and scores it with 5-fold stratified CV. Saves `data-pipeline/models/{intent,sent}.joblib` and `metrics.json`. Unit test `test_train.py` needs no API
  - Intent: 92.0% accuracy, macro-F1 0.88 (weakest: `other` 0.74, 14 examples)
  - Sentiment: 92.8% accuracy, macro-F1 0.85 (negative 1.00, weakest: `positive` 0.61, 12 examples)
  - Free tier embeds 100 texts/minute, so `train.py` waits 61 s between batches of 50
- Local Python venv `.venv/` (gitignored), deps: `backend/requirements.txt` (`google-genai`, packaged into the worker Lambda) and `data-pipeline/requirements.txt` (adds `scikit-learn` for training; install with `pip install -r data-pipeline/requirements.txt`)
- Root `package.json` with three.js, GSAP, framer-motion, lenis, motion (for landing page / 3D, not the dashboard)
- **Frontend Dashboard Scaffolded, Redesigned & Verified (2026-11-27, branch: `frontend`)**:
  - Full Next.js 14 App Router project in `dashboard/` with static export (`output: 'export'`)
  - **Aesthetic Warm Palette**: Deep Espresso Brown (`#3B2418`), Warm Cream (`#F2E8DA` / `#FAF5EE`), Baby Blue highlights (`#8EC5FF`), and warm semantic tags
  - **Platform-Dedicated Left Navigation**: Dedicated views for Unified Inbox, WhatsApp, Instagram, Gmail, and SMS with real-time unread counter pills
  - **Glass / 3D redesign (2026-12-01, `dashboard/FRONTEND_GUIDE.md` has the full rebuild guide)**: mesh background, glass panels, sliding nav pill, 3D hover tilt, platform-coloured avatars (WhatsApp green, Instagram gradient, Gmail, SMS). Inbox list (search, sliding route filter: All / Auto-replied / Urgent / Needs you) and thread (route pill with confidence, AI vs owner bubbles, `delivered` marker). Data comes from `hooks/useData.js`: polls the API when `NEXT_PUBLIC_API_BASE_URL` is set, else mock data. In live mode the reply box is disabled (no owner reply path yet)
  - **Dynamic Login Experience** (`app/login/page.js`): Dual-panel login with real Firebase Auth (email/password and Google), owner email only; `components/AuthGuard.js` redirects everyone else to `/login`. The false "End-to-End Encryption" badge was replaced with "Secured with Firebase Authentication"
  - **Analytics Screen** (`app/analytics/page.js`): auto-reply ring, route cards, per-platform bars, computed from the real gate logs (sample FAQ-hit card only in mock mode)
  - Build passes cleanly with 19/19 static pages generated

## What's In Progress

- AWS: everything above is live. Left: IAM user and root MFA, FCM push for complaints, owner reply from the dashboard
- Trained models stay offline; the backend classifies with the Gemini prompt
- Frontend: login, glass redesign and live API polling are done and deployed. Left: owner reply, FCM, lint setup. Login needs the owner user in Firebase Authentication > Users (email/password) or Google sign-in with the owner email; the Vercel domain must be in Firebase Authorized domains
- Dropped for now (optional if time is left): Gemini zero-shot baseline run, gate-confidence calibrator, more labeled rows

## Decisions Made

- Confidence threshold: **0.75** (developer decision 2026-11-28, was 0.85). From `data-pipeline/sweep.py` on the labeled set with live FAQ vectors: zero false auto-replies, recall 63% (0.85 gave 30%, 0.72 gave 73% but the nearest false match was at 0.716). FAQ top-1 match 96.8%. Results in `data-pipeline/sweep.json`; re-tune from `gate_logs`. Live check after deploy: "What time do you open on Sunday?" scored 0.7458 on AWS, identical to the sweep, so it went to queue (expected: 37% of FAQ questions still queue at 0.75). Caveat for the report: some labeled rows are word-for-word FAQ questions (score 1.000), which flatters recall. Good auto-reply demo input: "How much does a facial cost?" (0.945)
- Initial channels: WhatsApp + Gmail (Instagram added in Phase 2)
- Dashboard: React/Next.js (not Vue, not plain HTML)
- **Focus shift (2026-11-17): Cloud first, ML minimal.** The trained intent/sentiment classifiers already built (`data-pipeline/train.py`) are the ML-training evidence. No calibrator, no dataset growth, no new models unless the developer asks. A trained model enters the live gate only with developer approval (rule 1)
- **Cloud moved to AWS (2026-11-17), $0 budget.** History: GCP (no billing available), then Azure for Students (2026-10-27), then AWS. The project PDF will be updated to match. Mapping: API Gateway + webhook Lambda, SQS queue per channel, worker Lambda (SQS trigger), gated send Lambda, dashboard API Lambda, DynamoDB (data + `gate_logs`), Vercel for dashboard hosting (changed 2026-11-28, see below), CloudWatch, IAM roles, SSM Parameter Store, AWS SAM in `infra/`. Region `ap-south-1` (to confirm)
- **Dashboard hosting = Vercel (2026-11-28, developer decision).** Project `omnidesk-dashboard` (Hobby, free) linked to GitHub `pkapil-star/Omnichannel`, root `dashboard/`, Node 22, production URL https://omnidesk-dashboard.vercel.app, auto-deploy on push to `main`. Firebase web config and `NEXT_PUBLIC_OWNER_EMAIL` are Vercel env vars. Long `*-kapilpranshu7-4406s-projects.vercel.app` URLs sit behind Vercel login; share only the short one. Cloudflare was tried first but the connector lacked Pages/Workers permission. Developer action: add the Vercel domain to Firebase Authentication > Authorized domains for Google sign-in
- **Why not Azure:** it worked (CLI logged in) but the developer chose AWS. Azure needed Service Bus Standard (~$10/month) for topics, which breaks the $0 rule
- **FAQ matching without a vector database:** DynamoDB has no vector search, so FAQ embeddings sit on the FAQ items and the worker computes cosine similarity in memory (12 FAQs). Paid vector options only if the FAQ set grows
- **Free-tier guardrails:** DynamoDB provisioned 5 RCU/WCU per table (25/25 total, the always-free limit, on-demand is not free); SQS and Lambda stay under 1 million requests a month; AWS Budgets zero-spend alert on any charge. The Free plan closes after 6 months or when credits run out
- Firebase kept only for Auth (Google sign-in) and FCM web push, on the free Spark plan. Firestore and BigQuery are no longer used
- Dashboard polls an API Gateway + Lambda API every 3-5 s instead of realtime listeners. API Gateway WebSocket is the upgrade path
- Gate log is the DynamoDB `gate_logs` table (replaces BigQuery); analytics charts come from it, no Looker Studio
- Gemini via AI Studio key (`GEMINI_API_KEY`) through `google-genai`, behind one function. Back to the key from Vertex because there is no billing. Free tier is about 20 requests/day per model, enough for the demo but not for running all 125 rows at once; spread the evaluation over days or use a model with a higher limit
- DynamoDB schema is proposed in `docs/SCHEMA.md` (same attributes as the approved Firestore schema plus table keys, `businessId`, `conversationId`). Needs developer approval before use
- Branches: `main`, `frontend`, `backend`. Functions and data-pipeline live on `backend`
- Initial channels for the 4-week demo: WhatsApp (through the laptop bridge, see the 2026-12-02 decision below) + simulator script. Gmail and Instagram are future work

- Auto-reply stays on, RAG-only: confident FAQ + non-negative sentiment gets a reply; complaints and negative sentiment only notify the owner. This extends the project PDF, which says the agent never sends replies. State this in the report and demo
- Plan: 4 weeks, dashboard has Inbox and Conversation screens plus Analytics from `gate_logs` (Looker Studio dropped with BigQuery). Frontend prompt written, mock data from `data-pipeline/dataset.jsonl`
- Pending developer OK ("apply"): web chat widget as the real channel instead of WhatsApp (avoids Meta approval delay), Gemini one-line owner summary on every message, one Gemini call for intent + sentiment + summary. Not yet in PRD/ARCHITECTURE
- Chart library: TBD (recharts or CSS bars)
- Chart library? -> **Decided: Recharts**.
- FAQ editing screen — in scope for demo or skip? (Skip for now, keep demo focused on inbox/analytics).
- **WhatsApp via a laptop bridge, not the Meta Cloud API (2026-12-02, developer decision).** Goal: the professor texts the developer's own number from any phone with no registration, and it shows on the dashboard. The Cloud API test number only talks to pre-registered recipients, and a real number would have to leave the WhatsApp app. So `bridge/` links the personal WhatsApp by QR (WhatsApp Web protocol through Baileys). Trade-offs: unofficial (small ban risk, demo use only), laptop must stay online, anyone who messages the number while demo mode is ON gets handled. Demo mode starts OFF; type `on` / `off` / `status` in the bridge terminal. Rule 4 holds: replies leave AWS only via the gated send Lambda; the bridge only delivers the outbox. `bridge/auth/` holds the WhatsApp login and is gitignored (the repo is public). Replies expire from the outbox after 10 minutes
- **Worker model = `gemini-3.5-flash-lite` (2026-12-03, developer approved).** Auto-replies took minutes: `gemini-3.5-flash` allows only 20 generate requests/day on the free tier (2 per auto-reply: classify + reply). After that every call retried ~20 s, failed, and SQS redelivered after 180 s. Flash-lite answers in ~0.7 s; sample of 14 labeled rows: intent 13/14, sentiment 13/14, negatives 14/14 (full 125-row run was cut short by its per-minute limit). Set by `GEMINI_MODEL` on the worker in `infra/template.yaml`; embeddings unchanged (`gemini-embedding-001`, ~0.5 s). Gate and threshold unchanged. Deployed 2026-12-03 and measured live: FAQ auto-reply stored 8.5 s after the webhook call (was minutes); complaint still routed to push with no reply

## Open Questions

- Should the trained intent/sentiment models replace the Gemini prompt in the live classifier (cheaper, no daily limit), or stay offline evidence only? Gate change, needs developer approval
- Working-tree files were converted to CRLF by another tool, while the repo uses LF. Add a `.gitattributes` (`* text=auto eol=lf`) to stop the noise?
- How to handle conversation truncation for long threads passed to Gemini?
- Rate limit handling for WhatsApp Cloud API (429 → exponential backoff strategy?)
- Does AWS signup need a card? Do the credits last 6 or 12 months? Sources disagreed (Brave AI summary vs AWS FAQ snippet); confirm on `aws.amazon.com/free`
- Leftover Azure state, no cost: empty resource group `omnichannel-rg` (centralindia) and 5 registered resource providers. Delete the group, or keep Azure as a fallback?
- Keep Firebase Auth, or switch owner login to Cognito (AWS-native, JWT authorizer needs no code)? Kept Firebase for now to avoid rework

## Blockers

- None. AWS services were blocked until a payment method was added (2026-11-27): the AWS India (AISPL) account had none, so sign-up was incomplete. UPI AutoPay (GooglePay) was added and all services opened. Free plan, so nothing is charged; never click "Upgrade plan"

## Next Steps

1. Done: AWS account on the Free plan ($100 credit; the console showed 182 days remaining on both 2026-11-17 and 2026-11-27, so the free-period clock has not started, another sign the account is not activated). Zero-spend budget `zero-spend` ($0.01/month, email alert) created. CLI login with `aws login` (root, temporary credentials); default region `ap-south-1`
2. Done (2026-11-27): DynamoDB schema approved; `infra/create_tables.sh` created the 5 tables in `ap-south-1` (all ACTIVE, provisioned 5/5 each = 25/25). Demo business `demo-salon` ("Glow Salon (demo)") seeded with `ownerUid` and WhatsApp `phoneNumberId` set to "unset" until Firebase and Meta are set up. Credits now $120 (an onboarding task added $20)
3. Done (2026-11-27): 12 FAQs seeded into `faqs` by `data-pipeline/seed_faqs.py` (question embeddings, 768 dims via `embed(texts, dims=768)`, written with the aws CLI, no boto3). Worker notes: the 768-dim vectors are not normalized (norm ~0.59), so use full cosine similarity; reading all 12 FAQs costs 7.5 RCU against 5 provisioned, so cache FAQs in Lambda memory instead of reading them per message (binary embeddings would be ~4x smaller but are a schema change)
4. Developer: add MFA to the root user and create an IAM user for daily CLI work
5. Done (2026-11-27): `infra/create_queues.sh` created SQS queues `whatsapp` and `simulator` (visibility 180 s = 6x the planned 30 s worker timeout), each with a dead-letter queue (`*-dlq`, 14-day retention) after 3 failed receives. Verified with a send/receive/delete round trip
6. Done (2026-11-28): webhook Lambda (`backend/webhook/app.py`, python3.12 arm64) behind an API Gateway HTTP API, deployed with SAM (`infra/template.yaml`, `infra/samconfig.toml`, stack `omnichannel`; run `sam deploy` from `infra/`, no `sam build` needed while it has no dependencies). Route `POST /webhook/{channel}`, only `simulator` so far, guarded by the `X-Simulator-Secret` header (secret in `.env` and SSM `/omnichannel/simulator-secret`, a plain String parameter). It writes `messages`, upserts `conversations` (`unread` is a number) and sends to the channel's SQS queue. Tested: 401 without secret, 404 for other channels, 3 simulator messages stored and queued. SAM CLI lives in `.venv` (`.venv/bin/sam`)
7. Done (2026-11-28): worker Lambda (`backend/worker/app.py`, SQS trigger on `simulator`, batch 1, max concurrency 2, timeout 90 s) classifies with Gemini, embeds (768), matches FAQs by full cosine (FAQs cached in memory), runs the gate, writes `gate_logs`, and updates `messages` and `conversations.route`. Gate rule = `data-pipeline/test_dataset.py`: negative -> push, faq and confidence >= 0.85 -> auto_reply, else queue (`backend/test_worker.py` checks all 125 labeled rows). Built with `sam build` using `.venv312` (python3.12 + pip) first on PATH; functions are x86_64 so local wheels match. Gemini key is an SSM SecureString `/omnichannel/gemini-api-key`, read at cold start. `scikit-learn` moved to `data-pipeline/requirements.txt` so the worker package stays 39 MB. Gemini classify takes ~7-12 s per message, hence the 90 s timeout
   - Real FAQ questions scored 0.75-0.83, under the old 0.85 threshold, so the threshold sweep was run and the developer set 0.75. False auto-replies near the boundary are FAQ-like questions with no FAQ ("Do you do nails?" -> kids 0.677). Task-typed embeddings (RETRIEVAL_QUERY / RETRIEVAL_DOCUMENT) remain an option
8. Done (2026-11-28): gated send. On auto_reply the worker writes a grounded reply with `generate_reply()` (Gemini, FAQ answer only, temperature 0.2) and invokes the send Lambda asynchronously. `functions/send/app.py` (rule 4, the only sender) re-reads that message's `gate_logs` row and refuses anything that is not auto_reply for the same messageId; for `simulator` "sending" = storing the outbound message (`direction: out`, `sentBy: auto`) and updating the conversation preview. WhatsApp = one more entry in `SENDERS` calling the Cloud API. Live test: "How much does a facial cost?" (0.945) got "Our facials start at Rs 800 for a cleanup and go up to Rs 2,500 for a gold facial", matching the FAQ. Tests: `functions/test_send.py`, `backend/test_worker.py`
9. Done (2026-12-02): dashboard API Lambda (`functions/api/app.py`: conversations, messages, gate-logs, mark read, resolve) behind an API Gateway JWT authorizer for Firebase project `omnichannel-9ff67`; the Lambda also requires the owner email (SSM `/omnichannel/owner-email`). Stack redeployed with one explicit HTTP API (`ApiUrl` output; CORS for the Vercel domain and localhost; throttled to 20 req/s). Vercel env `NEXT_PUBLIC_API_BASE_URL` points at it, and the dashboard polls it (mock data only when that variable is empty). WhatsApp: `bridge/` (Node, Baileys) runs on the developer's laptop as a linked device, forwards messages to `/webhook/whatsapp` and delivers approved replies from `/bridge/outbox` (bridge Lambda, `whatsapp-out` queue, `delivered` flag on outbound messages, approved 2026-12-02). Verified on AWS with curl standing in for the bridge: FAQ -> auto_reply 0.9448 -> grounded reply in the outbox -> ack -> delivered=true; angry message -> push, no reply. Not yet verified: a real WhatsApp message through the bridge (needs the developer's QR scan)
10. Done (2026-11-27, branch `frontend`, merged into `main` 2026-11-28): dashboard scaffolded on mock data (Next.js 14, Tailwind, Recharts; Inbox, Analytics, Login). Firebase Auth login added (owner email only, page guard) and deployed on Vercel. Mock data was swapped for the dashboard API on 2026-12-02. Next: FCM
9. ML minimal: one gate results table on the labeled set
10. Developer: reply "apply" for the web widget, summary and one-call classification (still pending)
