# Week 1 Work

Foundation week, branch `backend` (2026-10-21 to 2026-10-28).

## Timeline

| Date | Work | Commit |
|---|---|---|
| 10-21 | Project scaffold docs (PRD, ARCHITECTURE) and CLAUDE.md rules | 4f524b5 |
| 10-21 | Cosmos/Firestore schema proposal, Gemini via AI Studio | 2ab811e |
| 10-21 | Labeled dataset (125 rows), sample FAQs (12), dataset test | 39f8bf9 |
| 10-21 | Message simulator `backend/simulator.py` | af93cf4 |
| 10-22 | Gemini zero-shot intent/sentiment classifier and `evaluate.py` | c8e5d6a |
| 10-22 | Branch workflow rules (`main`, `frontend`, `backend`) | 985b7e2 |
| 10-27 | Trained intent and sentiment classifiers on Gemini embeddings | 5509675 |
| 10-28 | Switched Gemini client back to AI Studio key (no billing) | 1059a16 |
| 10-28 | Cloud moved from GCP to Azure for Students, docs updated | 242be79 |
| 10-28 | Model training rule and Azure plan added to CLAUDE.md | 25a51f7 |
| 11-17 | Refocus: cloud first, ML minimal | a74eaba |
| 11-17 | Cloud moved from Azure to AWS, docs rewritten | (this commit) |

## Deliverables

- **Docs** (`docs/`): PRD, ARCHITECTURE, SCHEMA (proposed), MEMORY.
- **Data** (`data-pipeline/`): `dataset.jsonl` (125 rows: intent, sentiment, FAQ match, expected route), `faqs.json` (12 FAQs, demo salon).
- **Simulator** (`backend/simulator.py`): sends test messages, dry run with `-` as URL.
- **Zero-shot baseline** (`backend/classifier.py`, `data-pipeline/evaluate.py`): `classify()` for intent and sentiment, `embed()` for embeddings.
- **Trained models** (`data-pipeline/train.py`): `gemini-embedding-001` embeddings plus scikit-learn Logistic Regression (`class_weight="balanced"`), scored with 5-fold stratified CV. Saved to `data-pipeline/models/` with `metrics.json`.

## ML results (5-fold CV, 125 rows)

| Task | Accuracy | Macro-F1 | Weakest class |
|---|---|---|---|
| Intent | 92.0% | 0.88 | `other` 0.74 (14 examples) |
| Sentiment | 92.8% | 0.85 | `positive` 0.61 (12 examples) |

The Gemini zero-shot baseline for comparison is not run yet (free tier is about 20 requests/day).

## Decisions

- Cloud moved from GCP to Azure (no GCP billing), then to AWS on 2026-11-17 ($0 budget): API Gateway + Lambda, SQS, DynamoDB (data and `gate_logs`), S3 + CloudFront (dashboard hosting later moved to Vercel on 2026-11-28).
- Firebase kept only for Auth and FCM push.
- Model training stays minimal (updated 2026-11-17): the trained classifiers are offline evidence, no calibrator or dataset growth unless the developer asks. A trained model enters the gate only with developer approval.
- Auto-reply is RAG-only: confident FAQ match and non-negative sentiment. Complaints only notify the owner.
- Dashboard polls an API Gateway + Lambda API every 3-5 s.

## Not done yet

- AWS account on the Free plan, zero-spend budget, IAM user (developer action).
- DynamoDB schema approval (`docs/SCHEMA.md`).
- Gemini zero-shot baseline run (optional now). The gate-confidence calibrator is dropped for the cloud-first focus.
- Trained models are not wired into the live pipeline.

## Update 2026-12-02 (after week 1)

Week 1 items are done and the work went well past them: the whole pipeline is deployed on AWS (webhook, SQS, worker with the gate, gated send, dashboard API) and the Vercel dashboard shows real data. WhatsApp works through the laptop bridge (`bridge/`). See `docs/MEMORY.md` for the state and `docs/RUNBOOK.md` for how to run it.

