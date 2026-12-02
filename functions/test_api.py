"""Unit test for the dashboard API Lambda with a fake DynamoDB. Run: python functions/test_api.py"""
import json
import os
import sys
from decimal import Decimal
from pathlib import Path

os.environ.update(OWNER_EMAIL="Owner@Example.com", AWS_DEFAULT_REGION="ap-south-1")
sys.path.insert(0, str(Path(__file__).parent / "api"))
import app  # noqa: E402

S = lambda v: {"S": v}  # noqa: E731
TABLES = {
    "conversations": [
        {"businessId": S("demo-salon"), "id": S("whatsapp:1@s"), "channel": S("whatsapp"), "customerName": S("Sir"),
         "lastMessageAt": S("2026-12-02T10:00:10Z"), "lastMessagePreview": S("Facial price?"), "unread": {"N": "1"}, "route": S("auto_reply")},
        {"businessId": S("demo-salon"), "id": S("whatsapp:2@s"), "channel": S("whatsapp"), "customerName": S("Angry"),
         "lastMessageAt": S("2026-12-02T10:05:00Z"), "lastMessagePreview": S("Terrible service"), "unread": {"N": "0"}}],  # no route yet
    "gate_logs": [
        {"businessId": S("demo-salon"), "id": S("G1"), "conversationId": S("whatsapp:1@s"), "messageId": S("M1"), "channel": S("whatsapp"),
         "intent": S("faq"), "sentiment": S("neutral"), "confidence": {"N": "0.9451"}, "route": S("auto_reply"), "ts": S("2026-12-02T10:00:05Z")}],
    "faqs": [{"businessId": S("demo-salon"), "id": S("faq_1"), "question": S("Facial price?"), "answer": S("Rs 800")}],
    "messages": [
        {"conversationId": S("whatsapp:1@s"), "id": S("M1"), "businessId": S("demo-salon"), "direction": S("in"), "text": S("Facial price?"),
         "ts": S("2026-12-02T10:00:00Z"), "faqMatchId": S("faq_1"), "confidence": {"N": "0.9451"}},
        {"conversationId": S("whatsapp:1@s"), "id": S("M2"), "businessId": S("demo-salon"), "direction": S("out"), "text": S("From Rs 800"),
         "ts": S("2026-12-02T10:00:10Z"), "sentBy": S("auto"), "delivered": {"BOOL": True}}],
}
updates = []


class FakeDdb:
    def query(self, **kw): return {"Items": TABLES[kw["TableName"]]}
    def update_item(self, **kw): updates.append(kw)


app.ddb = FakeDdb()


def call(route, email="owner@example.com", verified="true", conv="whatsapp:1@s"):
    claims = {"email": email, "email_verified": verified}
    ev = {"routeKey": route, "pathParameters": {"id": conv.replace(":", "%3A").replace("@", "%40")},
          "requestContext": {"authorizer": {"jwt": {"claims": claims}}}}
    r = app.handler(ev, None)
    return r["statusCode"], json.loads(r["body"])


assert call("GET /api/conversations", email="someone@else.com")[0] == 403, "only the owner email may read"
assert call("GET /api/conversations", verified="false")[0] == 403, "unverified email is refused"

code, convs = call("GET /api/conversations")
assert code == 200 and [c["id"] for c in convs] == ["whatsapp:2@s", "whatsapp:1@s"], "newest first"
assert convs[0]["route"] == "pending" and convs[1]["route"] == "auto" and convs[1]["intent"] == "faq" and convs[1]["unread"] is True
assert convs[1]["confidence"] == 0.9451 and convs[1]["resolved"] is False

code, logs = call("GET /api/gate-logs")
assert logs[0]["route"] == "auto" and logs[0]["timestamp"] == "2026-12-02T10:00:05Z"

code, msgs = call("GET /api/conversations/{id}/messages")
assert [m["sender"] for m in msgs] == ["customer", "auto"] and msgs[0]["faqMatch"] == "Facial price?" and msgs[1]["delivered"] is True

TABLES["gate_logs"][0]["route"] = S("queue")
code, msgs = call("GET /api/conversations/{id}/messages")
assert "faqMatch" not in msgs[0], "no 'matched FAQ' label unless the gate auto-replied"

assert call("POST /api/conversations/{id}/read")[0] == 200 and updates[-1]["Key"]["id"] == S("whatsapp:1@s"), "path id is URL-decoded"
assert call("POST /api/conversations/{id}/resolve")[0] == 200 and updates[-1]["ExpressionAttributeValues"][":r"] == S("resolved")
print("ok: API serves the dashboard shapes to the owner only")
