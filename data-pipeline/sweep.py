"""Threshold sweep for the confidence gate on the labeled set. Evidence only: it does not change the threshold (rule 1).
Uses the labeled intent and sentiment, so only the FAQ-match confidence varies. Message embeddings are 768 dims like the
worker; FAQ vectors come from the live DynamoDB faqs table through the worker's own best_faq() and gate().
Usage: python data-pipeline/sweep.py   (needs GEMINI_API_KEY in .env and an `aws login` session)
Writes data-pipeline/sweep.json and prints a markdown table.
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).parent
sys.path[:0] = [str(HERE.parent / "backend"), str(HERE.parent / "backend" / "worker")]
import app as worker  # noqa: E402
from train import load_embeddings  # noqa: E402

rows = [json.loads(l) for l in (HERE / "dataset.jsonl").read_text(encoding="utf-8").splitlines() if l.strip()]
X = load_embeddings(rows, dims=768)
matches = [worker.best_faq("demo-salon", list(map(float, v))) for v in X]
faq_rows = [(r, m) for r, m in zip(rows, matches) if r["faq"]]
top1 = sum(m[0] == r["faq"] for r, m in faq_rows) / len(faq_rows)
expected = sum(r["route"] == "auto_reply" for r in rows)

results = []
for t in [round(0.60 + 0.01 * i, 2) for i in range(36)]:
    worker.THRESHOLD = t
    routes = [worker.gate(r["intent"], r["sent"], conf) for r, (_, conf) in zip(rows, matches)]
    auto = [(r, faq) for r, (faq, _), route in zip(rows, matches, routes) if route == "auto_reply"]
    correct = sum(r["route"] == "auto_reply" and faq == r["faq"] for r, faq in auto)
    results.append({"threshold": t, "route_accuracy": round(sum(a == r["route"] for a, r in zip(routes, rows)) / len(rows), 3),
                    "auto_replies": len(auto), "correct": correct, "false": len(auto) - correct,
                    "recall": round(correct / expected, 3), "precision": round(correct / len(auto), 3) if auto else 1.0})
assert all(a["auto_replies"] >= b["auto_replies"] for a, b in zip(results, results[1:])), "higher threshold must not add auto-replies"

safe = [r for r in results if r["false"] == 0]
best = max(safe, key=lambda r: (r["recall"], -r["threshold"])) if safe else None
(HERE / "sweep.json").write_text(json.dumps({"faq_top1_accuracy": round(top1, 3), "expected_auto_replies": expected,
                                             "recommended_zero_false": best, "results": results}, indent=2))

print(f"FAQ top-1 match on {len(faq_rows)} FAQ rows: {top1:.1%} | expected auto-replies: {expected}\n")
print("| threshold | route accuracy | auto-replies | correct | false | recall | precision |\n|---|---|---|---|---|---|---|")
for r in results:
    if round(r["threshold"] * 100) % 5 == 0 or r is best:
        print(f"| {r['threshold']:.2f} | {r['route_accuracy']:.1%} | {r['auto_replies']} | {r['correct']} | {r['false']} | {r['recall']:.1%} | {r['precision']:.1%} |")
print(f"\nHighest recall with zero false auto-replies: {best}")
