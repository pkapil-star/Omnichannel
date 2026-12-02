"""Webhook Lambda: validate an incoming channel message, store it in DynamoDB, queue it for the worker.
Channels: simulator (script) and whatsapp (the laptop bridge in bridge/). Both authenticate with the shared X-Simulator-Secret header.
"""
import base64
import hmac
import json
import os
import time
from datetime import datetime, timezone

import boto3

ddb = boto3.client("dynamodb")
sqs = boto3.client("sqs")
BUSINESS_ID = os.environ.get("BUSINESS_ID", "demo-salon")
QUEUES = {"simulator": os.environ.get("SIMULATOR_QUEUE_URL"), "whatsapp": os.environ.get("WHATSAPP_QUEUE_URL")}
_B32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"


def ulid():
    """26-char time-sortable id (docs/SCHEMA.md): 48-bit ms timestamp + 80 random bits."""
    n = (int(time.time() * 1000) << 80) | int.from_bytes(os.urandom(10), "big")
    return "".join(_B32[(n >> s) & 31] for s in range(125, -1, -5))


def _resp(code, body):
    return {"statusCode": code, "headers": {"content-type": "application/json"}, "body": json.dumps(body)}


def _short(v, limit):
    return isinstance(v, str) and 0 < len(v.strip()) <= limit


def handler(event, context):
    channel = (event.get("pathParameters") or {}).get("channel")
    queue_url = QUEUES.get(channel)
    if not queue_url:
        return _resp(404, {"error": "unknown channel"})
    headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}
    if not hmac.compare_digest(headers.get("x-simulator-secret", ""), os.environ["SIMULATOR_SECRET"]):
        return _resp(401, {"error": "bad secret"})

    raw = event.get("body") or ""
    try:
        msg = json.loads(base64.b64decode(raw) if event.get("isBase64Encoded") else raw)
    except ValueError:
        return _resp(400, {"error": "body must be JSON"})
    if not isinstance(msg, dict) or not _short(msg.get("text"), 4096) or not _short(msg.get("from"), 128):
        return _resp(400, {"error": "need text (<= 4096 chars) and from (<= 128 chars)"})

    text, customer = msg["text"].strip(), msg["from"].strip()
    name = msg.get("name") if _short(msg.get("name"), 128) else customer
    conv_id, msg_id = f"{channel}:{customer}", ulid()
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    S = lambda v: {"S": v}  # noqa: E731

    ddb.put_item(TableName="messages", Item={
        "conversationId": S(conv_id), "id": S(msg_id), "businessId": S(BUSINESS_ID), "direction": S("in"),
        "text": S(text), "ts": S(now), "channelMessageId": S(msg_id)})
    ddb.update_item(
        TableName="conversations", Key={"businessId": S(BUSINESS_ID), "id": S(conv_id)},
        UpdateExpression="SET channel = :ch, customerId = :cid, customerName = :cn, lastMessageAt = :t, "
                         "lastMessagePreview = :p, #st = if_not_exists(#st, :open) ADD unread :one",
        ExpressionAttributeNames={"#st": "status"},
        ExpressionAttributeValues={":ch": S(channel), ":cid": S(customer), ":cn": S(name), ":t": S(now),
                                   ":p": S(text[:80]), ":open": S("open"), ":one": {"N": "1"}})
    sqs.send_message(QueueUrl=queue_url, MessageBody=json.dumps(
        {"businessId": BUSINESS_ID, "conversationId": conv_id, "messageId": msg_id, "channel": channel, "text": text}))
    return _resp(200, {"ok": True, "conversationId": conv_id, "messageId": msg_id})
