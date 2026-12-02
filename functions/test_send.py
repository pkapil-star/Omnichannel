"""Unit test for the gated send Lambda with a fake DynamoDB. Run: python functions/test_send.py"""
import json
import os
import sys
from pathlib import Path

os.environ["AWS_DEFAULT_REGION"] = "ap-south-1"
sys.path.insert(0, str(Path(__file__).parent / "send"))
import app  # noqa: E402

LOGS = {"G1": {"route": {"S": "auto_reply"}, "messageId": {"S": "M1"}}, "G2": {"route": {"S": "queue"}, "messageId": {"S": "M2"}}}
calls = []
class FakeDdb:
    def get_item(self, **kw): return {"Item": LOGS[kw["Key"]["id"]["S"]]} if kw["Key"]["id"]["S"] in LOGS else {}
    def put_item(self, **kw): calls.append(("put_item", kw))
    def update_item(self, **kw): calls.append(("update_item", kw))
class FakeSqs:
    def send_message(self, **kw): calls.append(("send_message", kw))
app.ddb = FakeDdb()
app.sqs = FakeSqs()
os.environ["WHATSAPP_OUT_QUEUE_URL"] = "https://sqs.example/whatsapp-out"

base = {"businessId": "demo-salon", "conversationId": "simulator:+911", "channel": "simulator", "reply": "A facial costs Rs 1200."}
assert app.handler({**base, "messageId": "M2", "gateLogId": "G2"}, None) == {"sent": False}, "queue route must not send"
assert app.handler({**base, "messageId": "M1", "gateLogId": "missing"}, None) == {"sent": False}, "no gate log, no send"
assert app.handler({**base, "messageId": "OTHER", "gateLogId": "G1"}, None) == {"sent": False}, "log must belong to this message"
assert app.handler({**base, "messageId": "M1", "gateLogId": "G1", "channel": "telegram"}, None) == {"sent": False}, "no sender for this channel"
assert app.handler({**base, "messageId": "M2", "gateLogId": "G2", "channel": "whatsapp"}, None) == {"sent": False}, "queue route never reaches whatsapp"
assert app.handler({**base, "messageId": "M1", "gateLogId": "G1", "reply": ""}, None) == {"sent": False}
assert not calls, "a blocked send must write nothing"

r = app.handler({**base, "messageId": "M1", "gateLogId": "G1"}, None)
assert r["sent"] and [m for m, _ in calls] == ["put_item", "update_item"], (r, calls)
out = calls[0][1]["Item"]
assert out["direction"] == {"S": "out"} and out["sentBy"] == {"S": "auto"} and out["text"]["S"] == base["reply"]
calls.clear()
wa = {**base, "messageId": "M1", "gateLogId": "G1", "channel": "whatsapp", "conversationId": "whatsapp:919999@s.whatsapp.net"}
assert app.handler(wa, None)["sent"] and [m for m, _ in calls] == ["put_item", "send_message", "update_item"], calls
assert calls[0][1]["Item"]["delivered"] == {"BOOL": False}
q = json.loads(calls[1][1]["MessageBody"])
assert q["to"] == "919999@s.whatsapp.net" and q["text"] == base["reply"] and q["messageId"] == calls[0][1]["Item"]["id"]["S"], q
print("ok: send Lambda refuses anything but this message's auto_reply and stores the outbound reply")
