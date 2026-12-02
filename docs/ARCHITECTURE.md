<!-- Omnichannel AI Support Agent for Local Businesses — Tech stack and workflow architecture -->

# Architecture

## System Architecture Overview

Hybrid 3-branch decision flow:

1. **Message In** → API Gateway → webhook Lambda → SQS (one queue per channel) → worker Lambda (classify + FAQ match)
2. **Branch A** (FAQ + high confidence + non-negative sentiment): Gemini → gated send Lambda → Auto-reply
3. **Branch B** (urgent / negative): FCM push notify → Owner replies
4. **Branch C** (low confidence / complex): Dashboard queue → Owner reviews and replies

## Tech Stack

AWS Free plan is the cloud, with a $0 budget: only the Free plan credits and always-free services are used. Cloud is the main focus and ML is kept minimal. Gemini (AI Studio key) is the ML API. Firebase is used only for owner login and web push, both on the free Spark plan. Region: `ap-south-1` (Mumbai), to be confirmed when the account is created.

| Layer | Technology |
|---|---|
| Channel webhooks (WhatsApp, Instagram, Gmail) | API Gateway (HTTP API) → webhook Lambda — receives and validates incoming webhook pushes |
| Message routing | Amazon SQS standard queues — one queue per channel (always-free tier) |
| Conversation state & message history | Amazon DynamoDB, provisioned capacity inside the always-free limit (25 GB, 25 RCU/WCU) |
| Intent & sentiment classification | Gemini via the `google-genai` SDK, structured JSON output, run in the worker Lambda |
| Trained classifier (offline ML evidence) | scikit-learn Logistic Regression on Gemini embeddings, `data-pipeline/train.py`, 5-fold CV. Not in the live path; the worker uses the Gemini call above |
| RAG match + confidence score | Gemini embeddings (768 dims) stored on the FAQ items in DynamoDB; the worker computes cosine similarity in memory (12 FAQs). No vector database |
| LLM reply/summary generation | Gemini via the `google-genai` SDK, AI Studio API key (`GEMINI_API_KEY`), behind one function so the provider can be swapped |
| Outbound auto-reply — gated | Lambda → `whatsapp-out` queue → laptop bridge → WhatsApp (demo); WhatsApp Cloud API / Instagram Graph API / Gmail API are the production options |
| Owner notifications (urgent/low-confidence) | Firebase Cloud Messaging (web push) |
| Owner login | Firebase Auth (Google sign-in, one allowed email); the API Lambdas verify the Firebase ID token. Cognito is the AWS-native alternative |
| Owner dashboard | React/Next.js static export on Vercel (Hobby, free), auto-deployed from GitHub `main`; polls an API Gateway + Lambda API every 3–5 s |
| Gate log & analytics | DynamoDB `gate_logs` table; KPIs and charts in the dashboard Analytics screen and the evaluation script |
| Secrets and config | `.env` locally; Lambda environment variables from the template, secrets in SSM Parameter Store (standard parameters are free) |
| Logs, IAM, cost guard | CloudWatch Logs, one IAM role per Lambda (least privilege), AWS Budgets zero-spend budget |
| Deploy | AWS SAM template in `infra/` |

## Confidence Gate Logic

Evaluated in order; the first match decides. Same rule as `gate()` in `backend/worker/app.py` and the labeled set (`data-pipeline/test_dataset.py`).

| # | Condition | Route |
|---|---|---|
| 1 | Sentiment = negative | → FCM push notify (never auto-reply) |
| 2 | Intent = FAQ and confidence ≥ 0.75 | → Auto-reply |
| 3 | Anything else | → Dashboard queue |

Threshold 0.75 was chosen on 2026-11-28 by `data-pipeline/sweep.py` (labeled set, live FAQ vectors): zero false auto-replies, 63% of expected auto-replies sent. The nearest false match scored 0.716, so 0.72 had no safety margin; 0.85 sent only 30%.

Every evaluation (pass or fail) is logged to the DynamoDB `gate_logs` table with intent, confidence, sentiment, and channel.

## Data Flow Walkthrough

### Walkthrough A: High-confidence FAQ (all gates pass) → auto-reply

1. Customer sends "What time do you open on Sunday?" on WhatsApp.
2. WhatsApp pushes webhook to API Gateway, which invokes the webhook Lambda; signature validated.
3. The webhook Lambda writes the message to DynamoDB and sends it to the `whatsapp` SQS queue.
4. The worker Lambda (SQS trigger) classifies: intent = FAQ, sentiment = neutral.
5. RAG embeds the query and compares it with the FAQ embeddings; top match has confidence 0.92.
6. Gate: sentiment not negative, FAQ ✓, 0.92 ≥ 0.75 ✓ → auto-reply.
7. Gemini generates a reply grounded in the matched FAQ.
8. The gated send Lambda stores the reply (`delivered=false`) and queues it in `whatsapp-out`; the laptop bridge sends it on WhatsApp and acks (`delivered=true`). DynamoDB and `gate_logs` updated.

### Walkthrough B: Complaint / negative → FCM push notify → owner replies

1. Customer sends "My order is wrong and nobody is answering!" on Gmail.
2. The webhook Lambda ingests, sends to the `gmail` queue, stores in DynamoDB.
3. The worker classifies: intent = complaint, sentiment = negative.
4. Gate fails (intent ≠ FAQ, sentiment = negative). No Gemini reply call, no auto-reply.
5. FCM push sent to owner's phone (target < 5 s).
6. Owner opens the dashboard, sees the conversation, replies personally.
7. Gate decision logged to `gate_logs`.

### Walkthrough C: Ambiguous / low-confidence → dashboard queue → owner reviews

1. Customer sends "Do you do the thing from last time?" on WhatsApp.
2. Ingested and classified: intent = FAQ, sentiment = neutral.
3. RAG best match confidence = 0.41.
4. Gate fails on condition 2 → message placed in the dashboard queue.
5. Owner reviews at their convenience and replies from the dashboard.
6. Gate decision logged to `gate_logs` (useful for tuning the threshold and finding FAQ gaps).

## AWS Services Diagram

```
 WhatsApp        Instagram         Gmail
    │                │               │
    └───────┬────────┴───────┬───────┘
            ▼                ▼
   ┌──────────────────────────────┐
   │ API Gateway → webhook Lambda │── validate ──► DynamoDB (messages)
   └──────────────┬───────────────┘
                  ▼
   ┌──────────────────────────────┐
   │ SQS (1 queue per channel)    │
   └──────────────┬───────────────┘
                  ▼
   ┌──────────────────────────────┐
   │ Worker Lambda (SQS trigger)  │
   │  • Gemini intent + sentiment │
   │  • Gemini embeddings         │
   │  • cosine similarity (FAQs)  │ FAQ match + confidence
   └──────────────┬───────────────┘
                  ▼
        ┌───────────────────┐        every decision
        │  CONFIDENCE GATE  │──────────────────────────► DynamoDB gate_logs
        └───┬───────┬───────┘
   all pass │       │ negative / urgent          low confidence / complex
            ▼       ▼                                   ▼
   ┌────────────┐ ┌──────────────┐          ┌──────────────────────┐
   │ Gemini     │ │ FCM push     │          │ Dashboard queue      │
   │ reply      │ │ to owner     │          │ (DynamoDB)           │
   └─────┬──────┘ └──────┬───────┘          └──────────┬───────────┘
         ▼               └──────────────┬──────────────┘
   ┌────────────┐                       ▼
   │ Send Lambda│            ┌─────────────────────┐
   │ (gated     │            │ Owner dashboard     │
   │  send)     │◄───────────│ React/Next.js       │
   └─────┬──────┘ owner reply│ (Vercel)            │
         ▼                   └─────────────────────┘
  WhatsApp Cloud API / Instagram Graph API / Gmail API
```

## Key Design Decisions

- **Lambda for everything** — webhook, worker, gated send and dashboard API are all Lambdas. Pay-per-use, scales to zero, and 1 million requests a month are always free. Fits bursty webhook traffic from small businesses.
- **SQS, one queue per channel** — decouples ingestion from processing so webhooks return fast; per-channel queues keep routing, retries and failure isolation separate. SQS is always free up to 1 million requests a month. A dead-letter queue per channel catches poison messages.
- **DynamoDB** — JSON-like items map onto conversation threads and varied channel payloads, and the always-free tier covers it. Capacity is provisioned (5 RCU / 5 WCU per table, five tables = 25/25) because on-demand mode is not part of the always-free limit.
- **No vector database** — shortcut: FAQ embeddings live on the FAQ items and the worker computes cosine similarity in memory. Fine for 12 FAQs; upgrade to OpenSearch, Aurora pgvector or S3 Vectors only if the FAQ set grows into the thousands (those are not free).
- **Dashboard on Vercel, not S3 + CloudFront** — decided 2026-11-28. Vercel's free Hobby plan builds the Next.js app straight from the GitHub repo and redeploys on every push to `main`, with HTTPS and no extra AWS setup. A Cloudflare Pages attempt was dropped because the connector had no Pages/Workers permission. The backend stays on AWS; S3 + CloudFront remains a free-tier option if an all-AWS deployment is required.
- **Polling instead of realtime listeners** — the dashboard polls every 3–5 s, which is enough for the demo. API Gateway WebSocket is the upgrade path.
- **Firebase kept for Auth and FCM only** — both are free on Spark without a card, and web push has no simpler AWS equivalent.
- **WhatsApp through a laptop bridge** — decided 2026-12-02. `bridge/` (Baileys, linked device) forwards inbound messages to `POST /webhook/whatsapp` (same queue-per-channel pipeline) and delivers replies: the gated send Lambda stores the approved reply with `delivered=false` and queues it in `whatsapp-out`; the bridge polls `GET /bridge/outbox`, sends, then `POST /bridge/ack` marks it delivered. AWS cannot reach the phone, so the bridge pulls; the gate is unchanged and nothing leaves AWS without an auto_reply decision. Official Cloud API stays the production path.
- **Dashboard API behind a Firebase JWT authorizer** — the HTTP API verifies the Firebase ID token (issuer/audience = the Firebase project) with no custom code; the API Lambda additionally requires the owner email.
- **Tunable confidence gate** — threshold lives in configuration, not code. Set to 0.75 from the threshold sweep; re-tune from `gate_logs` data.
- **Gemini reply only after the gate passes** — messages routed to push or the dashboard never incur a reply-generation call, which controls cost and avoids generating replies that will never be sent.
- **One LLM call site** — the provider stays behind one function, so Gemini can move to Amazon Bedrock later.
- **$0 guard** — an AWS Budgets zero-spend budget alerts on any charge. The Free plan closes by itself after 6 months or when credits run out, so it cannot bill silently.
