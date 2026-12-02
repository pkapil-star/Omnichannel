"""Unit test for the bridge Lambda with fake AWS clients. Run: python functions/test_bridge.py"""
import json
import os
import sys
from pathlib import Path

from botocore.exceptions import ClientError

os.environ.update(SIMULATOR_SECRET="s3cret", WHATSAPP_OUT_QUEUE_URL="https://sqs.example/whatsapp-out", AWS_DEFAULT_REGION="ap-south-1")
sys.path.insert(0, str(Path(__file__).parent / "bridge"))
import app  # noqa: E402

calls = []
known = {("whatsapp:1@s", "M1")}


class FakeSqs:
    def receive_message(self, **kw):
        calls.append(("receive_message", kw))
        return {"Messages": [{"Body": json.dumps({"conversationId": "whatsapp:1@s", "messageId": "M1", "to": "1@s", "text": "hi"}), "ReceiptHandle": "R1"}]}

    def delete_message(self, **kw): calls.append(("delete_message", kw))


class FakeDdb:
    def update_item(self, **kw):
        calls.append(("update_item", kw))
        if (kw["Key"]["conversationId"]["S"], kw["Key"]["id"]["S"]) not in known:
            raise ClientError({"Error": {"Code": "ConditionalCheckFailedException"}}, "UpdateItem")


app.sqs, app.ddb = FakeSqs(), FakeDdb()


def call(route, secret="s3cret", body=None):
    return app.handler({"routeKey": route, "headers": {"X-Simulator-Secret": secret}, "body": json.dumps(body) if body else ""}, None)


assert call("GET /bridge/outbox", secret="wrong")["statusCode"] == 401
assert not calls, "a bad secret must touch nothing"

out = json.loads(call("GET /bridge/outbox")["body"])["messages"]
assert out == [{"conversationId": "whatsapp:1@s", "messageId": "M1", "to": "1@s", "text": "hi", "receipt": "R1"}], out

assert call("POST /bridge/ack", body={"receipt": "R1"})["statusCode"] == 400
calls.clear()
assert call("POST /bridge/ack", body={"receipt": "R9", "conversationId": "whatsapp:1@s", "messageId": "FAKE"})["statusCode"] == 404
assert [m for m, _ in calls] == ["update_item"], "an unknown message must not be deleted from the queue"

calls.clear()
assert call("POST /bridge/ack", body={"receipt": "R1", "conversationId": "whatsapp:1@s", "messageId": "M1"})["statusCode"] == 200
assert [m for m, _ in calls] == ["update_item", "delete_message"] and calls[0][1]["ExpressionAttributeValues"][":t"] == {"BOOL": True}
print("ok: bridge Lambda hands out queued replies and marks them delivered")
