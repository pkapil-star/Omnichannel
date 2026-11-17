<!-- Omnichannel AI Support Agent for Local Businesses — Rules for Claude Code -->

# CLAUDE.md

## Project Context

- Unifies WhatsApp, Instagram, and Gmail messages for small local businesses into one owner dashboard on Azure (Azure for Students). Firebase is used only for owner login (Auth) and web push (FCM).
- Classifies intent and sentiment, scores FAQ-match confidence (Cosmos DB vector search), and routes via a 3-branch gate: auto-reply (Gemini), FCM push, or dashboard queue.
- **Focus: Cloud first, ML minimal.** The Azure deployment is the main deliverable. ML is kept to the minimum: Gemini (AI Studio key) for classification, embeddings and replies, plus the one small trained intent/sentiment classifier already built in `data-pipeline/` as ML evidence. See `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/MEMORY.md`.

## Rules

1. **Never change the auto-reply gate without explicit test** — Before any change to the confidence threshold or gate logic, ask the developer. This is the most sensitive part of the system.

2. **Cosmos DB schema changes need discussion first** — Don't add or rename fields in conversation documents without checking. Migrations are manual here.

3. **Env vars only via .env files** — Never hardcode API keys, project IDs, or secrets. Always use `process.env` / dotenv. Remind the developer if you see a hardcoded secret.

4. **Channel send APIs are gated** — The outbound Azure Function must check the confidence gate result before calling any channel send API. Never add a direct send API call outside the gated Azure Function.

5. **One topic per channel in Service Bus** — Do not combine channels into a single topic. Routing is intentionally separate per channel.

6. **Commit style** — Use Conventional Commits: `feat:`, `fix:`, `refactor:`, `chore:`, `docs:`. Keep commits small and focused.

7. **Training stays minimal** — Cloud is the main focus now. The trained intent/sentiment classifiers in `data-pipeline/` (scikit-learn on Gemini embeddings, 5-fold CV) are the project's ML-training evidence; keep them working but do not expand ML work (no gate-confidence calibrator, no dataset growth, no new models) unless the developer asks. No GPU or fine-tuning jobs. A trained model enters the live gate only after explicit developer approval (rule 1); until then it is offline evidence.

8. **Test before PR** — Always run available tests and lint before pushing. If no test exists for a new feature, write at least one unit test for the critical path.

9. **Dashboard and backend are separate** — Keep the React/Next.js dashboard and Container Apps backend as separate services. Do not mix frontend code into backend folders.

10. **Log everything to `gate_logs`** — Every gate decision (pass/fail, confidence score, intent, channel) must be logged to the Cosmos DB `gate_logs` container. Never skip logging for a gate evaluation.

11. **Use the ponytail skill for all code** — Invoke the `ponytail:ponytail` skill before writing, changing, or reviewing any code. Simplest working solution first.

12. **Update MEMORY.md only after major changes** — Major = new service/module, architecture or stack decision, schema change, gate change, phase completed. Skip for small edits, typos, minor fixes.

13. **Cloud first, minimal ML** — The project is still graded in two subjects, but Cloud is the main deliverable and gets the time.
    - Cloud (main): Container Apps, Azure Functions, Service Bus, Cosmos DB, Static Web Apps, FCM, IAM/RBAC, deploy config, budget alert.
    - ML (minimal): Gemini intent/sentiment classification, embeddings + Cosmos DB vector search FAQ matching, Gemini reply generation, the existing trained classifier with its CV metrics, and one simple gate results table on the labeled set.
    - Keep both subjects working end to end, but spend time on Cloud first. Flag ML gaps to the developer instead of expanding ML.

14. **Branch workflow** — Three branches: `main`, `frontend`, `backend`. Dashboard work goes on `frontend`, backend/functions/data-pipeline work on `backend`. Merge to `main` via PR only after tests and lint pass. Never commit directly to `main`.
    - One folder. `backend` touches only `backend/`, `functions/`, `data-pipeline/`, `docs/`. `frontend` touches only `dashboard/`. Branches never edit the same files, so merges to `main` do not conflict.
    - Before every `git checkout`, commit (`git add -A && git commit -m "wip: ..."`). Never use `git stash` to switch branches.
    - Close or pause other tools (Antigravity etc.) before switching branches. Never run two agents on different branches in the same folder.

15. **No Claude attribution** — Never add `Co-Authored-By: Claude` or "Generated with Claude Code" lines to commits or PRs.

## Folder Structure (expected)

```
/backend        → Container Apps webhook receivers, Service Bus handlers, classification pipeline
/functions      → Azure Functions (gated outbound send, dashboard API)
/dashboard      → React/Next.js owner dashboard
/data-pipeline  → FAQ embedding/indexing scripts, FAQ seeding, trained classifier (`train.py`)
/docs           → PRD, ARCHITECTURE, SCHEMA, MEMORY, WEEK1
/infra          → Bicep / az CLI scripts (main part of the cloud focus)
```

## 4-Week Plan (demo for professors)

Goal: a deployed, demoable cloud system (main) plus a small piece of ML evidence. Free tier only (Azure for Students credit, Gemini AI Studio key, Firebase Spark). Channels: WhatsApp (Meta test number) + simulator script. Instagram and Gmail are future work unless time remains.

Decided: Azure replaces GCP (the project PDF will be updated). Cosmos DB vector search for FAQ matching; Gemini via AI Studio API key, kept behind one function so the provider can change later. Dashboard polls an Azure Functions API (no realtime listeners).

| Week | Goal | Cloud | ML | Branch |
|---|---|---|---|---|
| 1 | Foundation | Azure for Students account, budget alert, resource group, Cosmos schema (discuss first), simulator script | Labeled dataset (125 messages), sample FAQ file, trained classifier (done) | `backend` |
| 2 | Phase 1 pipeline | Container Apps webhook → Service Bus → classifier worker → Cosmos DB, FCM push, `gate_logs` | Gemini classify inside the worker (trained model stays offline) | `backend` |
| 3 | Dashboard + Phase 2 | Dashboard on Static Web Apps, reply-from-dashboard | Embeddings, vector search, confidence score, Gemini reply, gated send function | `frontend` + `backend` |
| 4 | Prove it | Real WhatsApp hookup, Analytics screen from `gate_logs`, deploy check | Simple gate results table on the labeled set (route accuracy, false auto-reply count) | both |

Cloud build order: resource group + budget alert → Cosmos DB (free tier) → Service Bus topics → Container Apps (webhook, then classifier worker) → Azure Functions (gated send, dashboard API) → Static Web Apps + Firebase Auth/FCM. Docker and Azure Functions Core Tools are needed locally.

Week 4 also: slides, screen-recorded backup demo, short report.

Demo script (5 min): FAQ message auto-replies; angry complaint triggers push, no auto-reply; vague message lands in dashboard queue; show `gate_logs` and evaluation table.

Priority if time runs short: (1) Phase 1 deployed end to end on Azure, (2) RAG + gated auto-reply, (3) dashboard + `gate_logs` analytics, (4) gate results table, (5) Gmail, then Instagram.

Week 1 checklist:
- [x] Labeled dataset in `data-pipeline/dataset.jsonl` (125 rows: intent, sentiment, FAQ match, expected route)
- [x] Sample FAQ file `data-pipeline/faqs.json` (12 FAQs, demo salon)
- [x] Simulator script `backend/simulator.py` (dry run with `-` as URL)
- [x] Trained intent/sentiment classifiers (offline, 5-fold CV: 92.0% intent, 92.8% sentiment)
- [x] Azure for Students activated (`az account show` works, state Enabled)
- [ ] Cosmos DB schema agreed with developer (proposal in `docs/SCHEMA.md`)
- [ ] Budget alert + resource group created (needs developer OK, check allowed regions first)

## Frontend Plan (`dashboard/`, branch `frontend`)

Stack: Next.js (static export, `output: 'export'`) + Tailwind, Firebase web SDK (Auth, FCM only) on Azure Static Web Apps. Data comes from an Azure Functions HTTP API, polled every 3-5 s (no realtime listeners). No SSR, no container for the dashboard, so it stays free. Single owner login (Google sign-in, one allowed email); the API verifies the Firebase ID token. Firebase and API config only via `.env.local` (rule 3). Dashboard never calls a channel send API; owner replies go to the gated Azure Function (rule 4).

Screens (keep to three):
1. **Inbox**: live message queue, filter by route (queue / push / auto-replied) and channel, unread badge.
2. **Conversation**: thread, chips for intent, sentiment, confidence and gate route, reply box.
3. **Analytics**: KPI cards (volume, auto-reply rate, per-channel split) plus gate-decision charts built from `gate_logs`.

| Week | Frontend goal | Depends on backend |
|---|---|---|
| 1 | Scaffold `dashboard/`, Tailwind, `.env.local.example`. Inbox + Conversation screens on mock data built from `data-pipeline/dataset.jsonl` | Nothing (mock data) |
| 2 | Swap mock for polling the Functions API. Google sign-in (Firebase Auth). FCM web push: service worker, save device token | Cosmos schema agreed; messages carry intent, sentiment, confidence, route; read API |
| 3 | Reply box wired to the gated Azure Function. Gate badges and "auto-replied by AI" marker in threads. Deploy to Static Web Apps. KPI cards | Reply endpoint; FCM tokens stored on the business document |
| 4 | Gate-log charts on Analytics screen, mobile-responsive pass, seeded demo data, screenshots for the report | `gate_logs` read API |

Rules for this track:
- Frontend can start in Week 1 with no backend, using mock data. Mock shape must match the agreed Cosmos schema, so agree the schema first.
- Reply path: dashboard calls the Azure Function over HTTPS (with Firebase ID token), not a database-triggered send.
- Skip for demo: multi-user, settings pages, dark mode, i18n, SSR.
- Run `lint` and `build` before every PR to `main` (rule 8).
