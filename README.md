# OmniDesk: Omnichannel AI Support Agent for Local Businesses

One inbox for a small business's customer messages (WhatsApp now; Instagram and Gmail planned), with an AI gate that auto-replies only when it is confident and grounded in the business's own FAQs. Complaints are never auto-answered; they are flagged as urgent for the owner.

Built as a cloud-first student project on **AWS (Free plan, $0)**, with a small ML component. Demo business: *Glow Salon (demo)*.

**Live dashboard:** https://omnidesk-dashboard.vercel.app (owner login only)

## How it works

```
Customer WhatsApp ─▶ laptop bridge ─▶ API Gateway ─▶ Webhook Lambda ─▶ DynamoDB + SQS (one queue per channel)
                                                                              │
                                                                              ▼
                                                    Worker Lambda: Gemini intent + sentiment,
                                                    FAQ embeddings + cosine similarity, confidence gate
                                                                              │
                          ┌───────────────────────────────┬──────────────────┴───────────┐
                   negative sentiment            FAQ and confidence ≥ 0.75          everything else
                          │                               │                              │
                    push (Urgent)              Gemini reply from the FAQ          queue (Needs you)
                   no auto-reply               ─▶ gated Send Lambda ─▶ bridge     no auto-reply
                          └──────────── every decision is logged to gate_logs ───────────┘
                                                                              │
                                    Next.js dashboard on Vercel polls the API (Firebase login, owner only)
```

| Route | When | Result |
|---|---|---|
| `auto_reply` | intent is FAQ **and** confidence ≥ 0.75 | Grounded reply sent on WhatsApp |
| `push` | negative sentiment (checked first) | No reply, shown as **Urgent** |
| `queue` | anything else (booking, vague, low confidence) | No reply, shown as **Needs you** |

## Tech stack

| Area | Tools |
|---|---|
| Cloud (AWS, `ap-south-1`) | API Gateway HTTP API, Lambda (Python 3.12), SQS + DLQs, DynamoDB, SSM Parameter Store, IAM, CloudWatch, SAM / CloudFormation, AWS Budgets |
| AI / ML | Gemini (`gemini-3.5-flash-lite` for classify + reply, `gemini-embedding-001` for 768-dim embeddings), cosine-similarity FAQ matching (RAG), scikit-learn Logistic Regression (offline) |
| Dashboard | Next.js 14 (static export), Tailwind CSS, framer-motion, Firebase Auth, Vercel |
| WhatsApp | `bridge/`: Node.js + Baileys linked device (demo only) |

## Results

- **Threshold 0.75** chosen with a sweep over 125 labeled messages: **0 false auto-replies**, 63% of FAQ questions auto-answered, 82% route accuracy (0.85 caught only 30%; 0.60 sent 12 wrong replies).
- FAQ top-1 match accuracy: 96.8%.
- Trained classifiers (Logistic Regression on Gemini embeddings, 5-fold stratified CV): **intent 92.0%** (macro-F1 0.88), **sentiment 92.8%** (macro-F1 0.85). Kept offline; the live gate uses Gemini.
- Live: an FAQ auto-reply is ready about 3-10 s after the message arrives.

## Repository layout

```
backend/        webhook Lambda, worker Lambda (classify + gate), Gemini client, simulator
functions/      gated send Lambda, bridge API Lambda (outbox/ack), dashboard API Lambda
bridge/         laptop WhatsApp bridge (QR link, demo on/off)
dashboard/      Next.js owner dashboard
data-pipeline/  labeled dataset, FAQs, FAQ seeding, training, evaluation, threshold sweep
infra/          SAM template and AWS CLI scripts (tables, queues)
docs/           PRD, architecture, schema, memory (project state), runbook
```

## Run it

Full steps (setup, tests, deploy, live demo, troubleshooting, where each secret lives) are in **[docs/RUNBOOK.md](docs/RUNBOOK.md)**. In short:

```bash
# backend (needs aws login and the SSM parameters listed in the runbook)
bash infra/create_queues.sh
cd infra && sam build && sam deploy

# dashboard (mock data unless NEXT_PUBLIC_API_BASE_URL is set)
cd dashboard && npm install && npm run dev

# WhatsApp bridge (scan the QR, then type "on")
cd bridge && npm install && npm start
```

## Docs

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): system design, gate logic, design decisions
- [docs/SCHEMA.md](docs/SCHEMA.md): DynamoDB tables
- [docs/MEMORY.md](docs/MEMORY.md): project state and decisions
- [docs/RUNBOOK.md](docs/RUNBOOK.md): run, deploy, demo
- [dashboard/FRONTEND_GUIDE.md](dashboard/FRONTEND_GUIDE.md): frontend design system and rebuild guide
- [bridge/README.md](bridge/README.md): WhatsApp bridge
- [CLAUDE.md](CLAUDE.md): project rules

## Security and limits

- No secrets in this repo: keys live in SSM Parameter Store and local `.env` files. The dashboard API checks a Firebase ID token (API Gateway JWT authorizer) and the owner email; the webhook and bridge routes need a shared secret.
- Replies leave AWS only through the gated Send Lambda, which re-checks the logged gate decision.
- The WhatsApp bridge is **unofficial** (WhatsApp Web protocol) and for demos only; production should use the WhatsApp Cloud API.
- Known gaps: owner replies from the dashboard, FCM push for urgent messages, Instagram and Gmail channels, a larger dataset with a separate test set.
