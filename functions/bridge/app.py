"""Bridge Lambda: how approved WhatsApp replies reach the owner's phone (bridge/ runs on the owner's laptop).
GET /bridge/outbox  -> up to 5 replies waiting in the whatsapp-out queue (the send Lambda put them there after the gate said auto_reply)
POST /bridge/ack    -> the bridge sent one: delete it from the queue and mark the stored message delivered=true
Both use the shared X-Simulator-Secret header, same as the webhook.
"""
import base64
import hmac
import json
import os

import boto3
from botocore.exceptions import ClientError

ddb = boto3.client("dynamodb")
sqs = boto3.client("sqs")


def _resp(code, body):
    return {"statusCode": code, "headers": {"content-type": "application/json"}, "body": json.dumps(body)}


def _str(v, limit=2048):
    return isinstance(v, str) and 0 < len(v) <= limit


def handler(event, context):
    headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}
    if not hmac.compare_digest(headers.get("x-simulator-secret", ""), os.environ["SIMULATOR_SECRET"]):
        return _resp(401, {"error": "bad secret"})
    queue = os.environ["WHATSAPP_OUT_QUEUE_URL"]

    if event.get("routeKey") == "GET /bridge/outbox":
        # VisibilityTimeout 60: a reply that is not acked within a minute is offered again (bridge crashed mid-send)
        got = sqs.receive_message(QueueUrl=queue, MaxNumberOfMessages=5, VisibilityTimeout=60).get("Messages", [])
        return _resp(200, {"messages": [{**json.loads(m["Body"]), "receipt": m["ReceiptHandle"]} for m in got]})

    raw = event.get("body") or ""
    try:
        b = json.loads(base64.b64decode(raw) if event.get("isBase64Encoded") else raw)
    except ValueError:
        return _resp(400, {"error": "body must be JSON"})
    if not isinstance(b, dict) or not all(_str(b.get(k)) for k in ("receipt", "conversationId", "messageId")):
        return _resp(400, {"error": "need receipt, conversationId, messageId"})
    try:  # the condition stops a forged ack from creating a message that never existed
        ddb.update_item(TableName="messages", Key={"conversationId": {"S": b["conversationId"]}, "id": {"S": b["messageId"]}},
                        UpdateExpression="SET delivered = :t", ConditionExpression="attribute_exists(id)",
                        ExpressionAttributeValues={":t": {"BOOL": True}})
    except ClientError as err:
        if err.response["Error"]["Code"] != "ConditionalCheckFailedException":
            raise
        return _resp(404, {"error": "unknown message"})
    sqs.delete_message(QueueUrl=queue, ReceiptHandle=b["receipt"])
    return _resp(200, {"ok": True})
