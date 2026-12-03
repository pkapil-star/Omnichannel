<!-- Omnichannel AI Support Agent: how to run, deploy, demo and fix it. Written 2026-12-02 so a new session can continue without the chat history. -->

# Runbook

Read `CLAUDE.md` first (rules), then this file. State of the project is in `docs/MEMORY.md`.

## What runs where

| Part | Where | Notes |
|---|---|---|
| Webhook, worker, gated send, bridge API, dashboard API | AWS Lambda, API Gateway HTTP API, SQS, DynamoDB, SSM (`ap-south-1`, Free plan, $0) | One SAM stack `omnichannel` from `infra/template.yaml` |
| AI (classify, embed, reply) | Gemini API (AI Studio key in SSM) | Worker uses `gemini-3.5-flash-lite` (~1 s; `gemini-3.5-flash` free tier is only 20 requests/day). Embeddings `gemini-embedding-001`, 100/min. A 429 in the worker log means a quota is used up |
| Owner login | Firebase Auth, project `omnichannel-9ff67` (public id) | Owner email only |
| Dashboard | Vercel (`omnidesk-dashboard`, https://omnidesk-dashboard.vercel.app), static Next.js from `dashboard/` | Auto-deploys on push to `main` |
| WhatsApp | `bridge/` on the developer's laptop (Baileys, linked device) | Demo only, starts with demo mode OFF |

Flow: customer WhatsApp -> bridge -> `POST /webhook/whatsapp` -> SQS `whatsapp` -> worker (Gemini classify + FAQ cosine + gate) -> `gate_logs` -> if `auto_reply`: Gemini reply -> send Lambda (re-checks `gate_logs`, rule 4) -> `messages` (`delivered=false`) + SQS `whatsapp-out` -> bridge polls `GET /bridge/outbox`, sends, `POST /bridge/ack` -> `delivered=true`. Dashboard polls `GET /api/...` with the Firebase token.

## Secrets and config (never in git, the repo is public)

| Name | Where | What |
|---|---|---|
| `/omnichannel/gemini-api-key` | SSM SecureString | Gemini key, read by the worker at runtime |
| `/omnichannel/simulator-secret` | SSM String | Shared secret for `X-Simulator-Secret` (webhook and bridge routes); `backend/simulator.py` and `bridge/.env` use the same value |
| `/omnichannel/owner-email` | SSM String | The one email the dashboard API accepts |
| `.env` (repo root) | local | `GEMINI_API_KEY`, `SIMULATOR_SECRET` for scripts |
| `dashboard/.env.local` | local | `NEXT_PUBLIC_FIREBASE_*`, `NEXT_PUBLIC_OWNER_EMAIL`, optional `NEXT_PUBLIC_API_BASE_URL` (empty = mock data) |
| `bridge/.env` | local | `API_URL`, `SIMULATOR_SECRET`, `DEMO_MODE` |
| `bridge/auth/` | local | The WhatsApp login (full account access). Gitignored, never commit |
| Vercel env | Vercel project | `NEXT_PUBLIC_FIREBASE_*`, `NEXT_PUBLIC_OWNER_EMAIL`, `NEXT_PUBLIC_API_BASE_URL` |

Get the live API URL (do not commit it): `aws cloudformation describe-stacks --stack-name omnichannel --query "Stacks[0].Outputs[?OutputKey=='ApiUrl'].OutputValue" --output text`

## Local setup

```bash
python3 -m venv .venv && source .venv/bin/activate && pip install -r data-pipeline/requirements.txt boto3 aws-sam-cli
cd dashboard && npm install        # dashboard
cd ../bridge && npm install        # WhatsApp bridge
```
`sam build` needs Python 3.12 with pip: use `.venv312` (python3.12) first on PATH: `export PATH="$PWD/.venv312/bin:$PATH"` from `infra/`. Functions are x86_64 so locally built wheels match.

AWS login: `aws login` (browser; expires within hours, redo when a command says "session has expired"). Default region `ap-south-1`.

## Tests (run before every push, rule 8)

```bash
source .venv/bin/activate
for t in backend/test_webhook.py backend/test_worker.py backend/test_classifier.py functions/test_send.py functions/test_bridge.py functions/test_api.py data-pipeline/test_dataset.py; do python $t; done
(cd bridge && npm test)
cd infra && sam validate --lint --region ap-south-1
```
Dashboard has no lint config yet; check with a production build in a COPY (see gotchas).

## Deploy the backend

```bash
bash infra/create_queues.sh                 # idempotent: whatsapp, simulator (+DLQs), whatsapp-out
cd infra && export PATH="$PWD/../.venv312/bin:$PATH"
sam build && sam deploy --no-confirm-changeset
```
Needs the three SSM parameters above to exist first (the template resolves two of them). Tables come from `infra/create_tables.sh` (once). FAQs from `data-pipeline/seed_faqs.py` (once). After a deploy that recreates the API the URL changes: update Vercel `NEXT_PUBLIC_API_BASE_URL` and `bridge/.env`, then redeploy Vercel (push to `main`).

## Deploy the dashboard

Push to `main`; Vercel builds `dashboard/`. Check live: the page chunk should contain the API host. Hard refresh (Ctrl+Shift+R) after. Firebase Authorized domains must include the Vercel domain. Login is kept per tab only (`lib/firebase.js`), `/` redirects to `/login`.

## Run the live demo

```bash
cd bridge && npm start          # first run prints a QR: WhatsApp > Linked devices > Link a device
```
In the same terminal: `on` start, `off` stop, `status`. It starts OFF. Test from ANOTHER phone to the linked number:
- `How much does a facial cost?` -> auto-reply on WhatsApp, dashboard "Auto-replied"
- `This is absolutely unacceptable, worst service ever!` -> no reply, dashboard "Urgent"
- vague or booking text -> no reply, dashboard "Needs you"

Send one warm-up message 5-10 minutes before the demo: the first reply can take 2-3 minutes (cold Lambda + Gemini). Afterwards `off` and Ctrl+C: otherwise anyone texting the personal number gets handled. Logged out of WhatsApp? Delete `bridge/auth/` and scan again.

## Check the deployed backend without WhatsApp (curl as the bridge)

```bash
U=<ApiUrl>; SEC=$(aws ssm get-parameter --name /omnichannel/simulator-secret --with-decryption --query Parameter.Value --output text)
curl -s -X POST -H "x-simulator-secret: $SEC" -H 'content-type: application/json' \
  -d '{"from":"910000000001@s.whatsapp.net","name":"Test","text":"How much does a facial cost?"}' $U/webhook/whatsapp
curl -s -H "x-simulator-secret: $SEC" $U/bridge/outbox      # the reply appears after the worker finishes; ack it with POST /bridge/ack
curl -s -o /dev/null -w '%{http_code}\n' $U/api/conversations   # 401 without a Firebase token
```
Delete test conversations afterwards (query `messages` by `conversationId`, delete items, then the `conversations` item). Keep `gate_logs` (rule 10).

## Gotchas

- Never run `npm run build` inside `dashboard/` while `npm run dev` runs (breaks `.next`). Build in a copy outside the repo with `node_modules` symlinked, and use the project's own `./node_modules/.bin/next` (plain `npx next` can pull another major version).
- The in-app browser pane can pause animations and `requestAnimationFrame` when hidden, so bars show 0 there; real browsers are fine.
- SQS visibility 180 s must stay above the worker timeout (90 s). Gemini classify can be slow; DLQ after 3 receives.
- API Gateway throttle is 20 req/s; the webhook rejects without the secret (401).
- Branches: dashboard work on `frontend`, everything else on `backend`, fast-forward `main`, push all three. Commit before every checkout (rule 14). Never add Claude attribution (rule 15). Scan diffs for secrets before pushing.

## Known gaps / next work

- Owner reply from the dashboard (new send path, needs a rule 1/4 discussion), FCM phone push for complaints, real FAQ hit counts on Analytics.
- Official WhatsApp Cloud API (needs a spare number, Meta Live mode) is the production path; the bridge is unofficial and demo-only.
- IAM user for daily CLI work and MFA on root (the CLI still logs in as root).
- Dashboard lint setup; `/conversation/[id]` is an unlinked old page.
