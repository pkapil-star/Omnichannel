"""Gated send Lambda (rule 4): the only place a reply leaves the system.
Before sending it re-reads the gate decision from gate_logs and refuses anything that is not auto_reply for that message.
Invoked asynchronously by the worker with {businessId, conversationId, messageId, channel, gateLogId, reply}.
"""
import json
import os
import time
from datetime import datetime, timezone

import boto3

ddb = boto3.client("dynamodb")
_B32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"


def ulid():
    """26-char time-sortable id, same as backend/webhook/app.py."""
    n = (int(time.time() * 1000) << 80) | int.from_bytes(os.urandom(10), "big")
    return "".join(_B32[(n >> s) & 31] for s in range(125, -1, -5))


def _store_outbound(e, now):
    """Simulator channel: there is no outside API, so sending = storing the outbound message for the dashboard."""
    msg_id = ulid()
    ddb.put_item(TableName="messages", Item={
        "conversationId": {"S": e["conversationId"]}, "id": {"S": msg_id}, "businessId": {"S": e["businessId"]},
        "direction": {"S": "out"}, "text": {"S": e["reply"]}, "ts": {"S": now}, "channelMessageId": {"S": msg_id},
        "sentBy": {"S": "auto"}})
    return msg_id


SENDERS = {"simulator": _store_outbound}  # WhatsApp: add a sender that calls the Cloud API with channels.whatsapp.phoneNumberId


def handler(event, context):
    log = ddb.get_item(TableName="gate_logs", ConsistentRead=True,
                       Key={"businessId": {"S": event["businessId"]}, "id": {"S": event["gateLogId"]}}).get("Item")
    ok = (log is not None and log["route"]["S"] == "auto_reply" and log["messageId"]["S"] == event["messageId"]
          and event.get("channel") in SENDERS and isinstance(event.get("reply"), str) and 0 < len(event["reply"]) <= 1000)
    if not ok:
        print(json.dumps({"blocked": True, "messageId": event.get("messageId"), "gateLogId": event.get("gateLogId")}))
        return {"sent": False}

    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    out_id = SENDERS[event["channel"]](event, now)
    ddb.update_item(
        TableName="conversations", Key={"businessId": {"S": event["businessId"]}, "id": {"S": event["conversationId"]}},
        UpdateExpression="SET lastMessageAt = :t, lastMessagePreview = :p",
        ExpressionAttributeValues={":t": {"S": now}, ":p": {"S": event["reply"][:80]}})
    print(json.dumps({"sent": True, "messageId": event["messageId"], "outMessageId": out_id}))
    return {"sent": True, "outMessageId": out_id}
