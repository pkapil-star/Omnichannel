"""Unit test for the webhook Lambda with fake AWS clients, no network. Run: python backend/test_webhook.py"""
import json
import os
import sys
from pathlib import Path

os.environ.update(SIMULATOR_SECRET="s3cret", SIMULATOR_QUEUE_URL="https://sqs.example/simulator", WHATSAPP_QUEUE_URL="https://sqs.example/whatsapp", AWS_DEFAULT_REGION="ap-south-1")
sys.path.insert(0, str(Path(__file__).parent / "webhook"))
import app  # noqa: E402

calls = []
fake = type("Fake", (), {m: (lambda self, m=m, **kw: calls.append((m, kw))) for m in ("put_item", "update_item", "send_message")})()
app.ddb = app.sqs = fake


def call(channel="simulator", secret="s3cret", body='{"from": "+911", "text": "When do you open?"}'):
    return app.handler({"pathParameters": {"channel": channel}, "headers": {"X-Simulator-Secret": secret}, "body": body}, None)


assert call(channel="telegram")["statusCode"] == 404
assert call(secret="wrong")["statusCode"] == 401
assert call(body="not json")["statusCode"] == 400
assert call(body='{"from": "+911", "text": "   "}')["statusCode"] == 400
assert not calls, "nothing may be written for a rejected request"

r = call()
assert r["statusCode"] == 200, r
assert [m for m, _ in calls] == ["put_item", "update_item", "send_message"]
queued = json.loads(calls[2][1]["MessageBody"])
assert queued["conversationId"] == "simulator:+911" and queued["text"] == "When do you open?"
assert calls[0][1]["Item"]["id"]["S"] == queued["messageId"]

calls.clear()
wa = call(channel="whatsapp", body=json.dumps({"from": "919999@s.whatsapp.net", "name": "Sir", "text": "Facial price?"}))
assert wa["statusCode"] == 200 and json.loads(wa["body"])["conversationId"] == "whatsapp:919999@s.whatsapp.net"
assert calls[2][1]["QueueUrl"].endswith("/whatsapp"), "whatsapp messages go to the whatsapp queue (rule 5)"

ids = [app.ulid() for _ in range(3)]
assert all(len(i) == 26 for i in ids) and ids[0][:10] <= ids[2][:10], ids
print("ok: webhook rejects bad requests and stores + queues a good one")
