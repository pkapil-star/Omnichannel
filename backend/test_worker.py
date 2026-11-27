"""Unit test for the worker Lambda: the gate on all labeled rows, and the handler with fakes. Run: python backend/test_worker.py"""
import json
import os
import sys
from pathlib import Path

HERE = Path(__file__).parent
os.environ.update(AWS_DEFAULT_REGION="ap-south-1", GEMINI_API_KEY="test", SEND_FUNCTION_NAME="send-fn")
sys.path[:0] = [str(HERE), str(HERE / "worker")]
import app  # noqa: E402

# Gate (rule 1): every labeled row must route as expected when a matched FAQ scores high and an unmatched one low
rows = [json.loads(l) for l in (HERE.parent / "data-pipeline" / "dataset.jsonl").read_text(encoding="utf-8").splitlines() if l.strip()]
bad = [r for r in rows if app.gate(r["intent"], r["sent"], 0.9 if r["faq"] else 0.3) != r["route"]]
assert not bad, bad[:3]
assert app.THRESHOLD == 0.75, app.THRESHOLD
assert app.gate("faq", "neutral", 0.75) == "auto_reply" and app.gate("faq", "neutral", 0.7499) == "queue"
assert app.gate("faq", "negative", 0.99) == "push", "negative must never auto-reply"

assert abs(app.cosine([2, 0], [5, 0]) - 1) < 1e-9 and app.cosine([1, 0], [0, 1]) == 0 and app.cosine([0, 0], [1, 1]) == 0

calls = []
class FakeDdb:
    def query(self, **kw):
        calls.append(("query", kw))
        return {"Items": [{"id": {"S": "hours"}, "answer": {"S": "Open 10am-8pm."}, "embedding": {"L": [{"N": "1"}, {"N": "0"}]}},
                          {"id": {"S": "parking"}, "answer": {"S": "Free parking."}, "embedding": {"L": [{"N": "0"}, {"N": "1"}]}}]}
    def put_item(self, **kw): calls.append(("put_item", kw))
    def update_item(self, **kw): calls.append(("update_item", kw))

app.ddb, app._faqs = FakeDdb(), {}
app.lam = type("FakeLambda", (), {"invoke": lambda self, **kw: calls.append(("invoke", kw))})()
app.generate_reply = lambda text, answer: f"reply using: {answer}"
app.classify = lambda text: ("faq", "neutral")
app.embed = lambda texts, dims: [[0.9, 0.1]]
body = {"businessId": "demo-salon", "conversationId": "simulator:+911", "messageId": "M1", "channel": "simulator", "text": "hours?"}
app.handler({"Records": [{"body": json.dumps(body)}, {"body": json.dumps(body)}]}, None)

log = next(kw["Item"] for m, kw in calls if m == "put_item")
assert log["route"] == {"S": "auto_reply"} and log["intent"] == {"S": "faq"} and float(log["confidence"]["N"]) > 0.99, log
assert [m for m, _ in calls].count("query") == 1, "FAQs must be cached across messages"
assert [m for m, _ in calls].count("put_item") == 2, "one gate_logs row per message"
inv = [json.loads(kw["Payload"]) for m, kw in calls if m == "invoke"]
assert len(inv) == 2 and inv[0]["reply"] == "reply using: Open 10am-8pm." and inv[0]["gateLogId"] == log["id"]["S"], inv
assert all(kw["InvocationType"] == "Event" and kw["FunctionName"] == "send-fn" for m, kw in calls if m == "invoke")

calls.clear()
app.classify = lambda text: ("complaint", "negative")
app.handler({"Records": [{"body": json.dumps(body)}]}, None)
assert "invoke" not in [m for m, _ in calls], "push/queue routes must never reach the send Lambda"
print(f"ok: gate matches all {len(rows)} labeled rows; worker logs, routes, and only auto_reply reaches send")
