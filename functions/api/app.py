"""Dashboard API Lambda: the owner dashboard's data (conversations, messages, gate_logs) plus mark-read and resolve.
API Gateway's JWT authorizer already verified the Firebase ID token (signature, issuer, audience, expiry).
This only checks that the token belongs to the owner's email, so another Google account cannot read the data.
Responses use the same shape as dashboard/mock/*.json, so the pages do not change.
"""
import json
import os
import urllib.parse
from decimal import Decimal

import boto3
from boto3.dynamodb.types import TypeDeserializer
from botocore.exceptions import ClientError

ddb = boto3.client("dynamodb")
BUSINESS_ID = os.environ.get("BUSINESS_ID", "demo-salon")
OWNER_EMAIL = os.environ.get("OWNER_EMAIL", "").strip().lower()
ROUTE = {"auto_reply": "auto", "push": "push", "queue": "queue"}  # gate_logs values -> dashboard route names
_D = TypeDeserializer()
_faq_questions = None  # faqs hold 768-number embeddings (~15 KB each), so read them once per warm Lambda


def _resp(code, body):
    return {"statusCode": code, "headers": {"content-type": "application/json"},
            "body": json.dumps(body, default=lambda o: float(o) if isinstance(o, Decimal) else str(o))}


def _query(table, key, value, extra_values=None, **kw):
    # shortcut: one Query page (1 MB) is plenty at demo scale; paginate if a thread or inbox ever outgrows it
    values = {":k": {"S": value}, **(extra_values or {})}
    items = ddb.query(TableName=table, KeyConditionExpression=f"{key} = :k", ExpressionAttributeValues=values, **kw)["Items"]
    return [{k: _D.deserialize(v) for k, v in item.items()} for item in items]


def _gate_logs():
    """Newest 200 gate decisions, oldest first."""
    return sorted(_query("gate_logs", "businessId", BUSINESS_ID, ScanIndexForward=False, Limit=200), key=lambda g: g["id"])


def _questions():
    global _faq_questions
    if _faq_questions is None:
        try:
            _faq_questions = {f["id"]: f["question"] for f in _query("faqs", "businessId", BUSINESS_ID)}
        except Exception as err:  # the matched-FAQ label is optional: do not fail the whole API, and retry next call
            print(json.dumps({"faq_questions_failed": str(err)}))
            return {}
    return _faq_questions


def _conversation(c, latest):
    g = latest.get(c["id"], {})
    return {"id": c["id"], "customerName": c.get("customerName", c["id"]), "channel": c.get("channel", "whatsapp"),
            "lastMessage": c.get("lastMessagePreview", ""), "timestamp": c.get("lastMessageAt"),
            "unread": c.get("unread", 0) > 0, "route": ROUTE.get(c.get("route"), "pending"),  # pending = worker has not decided yet
            "intent": g.get("intent"), "sentiment": g.get("sentiment"), "confidence": g.get("confidence", 0),
            "resolved": c.get("status") == "resolved"}


def _message(m, auto_ids):
    out = m.get("direction") == "out"
    r = {"id": m["id"], "conversationId": m["conversationId"], "sender": m.get("sentBy", "owner") if out else "customer",
         "text": m["text"], "timestamp": m["ts"]}
    for k in ("intent", "sentiment", "confidence", "delivered"):
        if k in m:
            r[k] = m[k]
    if m.get("faqMatchId") and m["id"] in auto_ids:  # only show "Matched FAQ" when the gate really auto-replied
        r["faqMatch"] = _questions().get(m["faqMatchId"])
    return r


def _update(conv_id, expr, values, names=None):
    try:
        ddb.update_item(TableName="conversations", Key={"businessId": {"S": BUSINESS_ID}, "id": {"S": conv_id}},
                        UpdateExpression=expr, ConditionExpression="attribute_exists(id)", ExpressionAttributeValues=values,
                        **({"ExpressionAttributeNames": names} if names else {}))
    except ClientError as err:
        if err.response["Error"]["Code"] != "ConditionalCheckFailedException":
            raise
        return _resp(404, {"error": "unknown conversation"})
    return _resp(200, {"ok": True})


def handler(event, context):
    claims = event["requestContext"]["authorizer"]["jwt"]["claims"]
    if not OWNER_EMAIL or str(claims.get("email", "")).lower() != OWNER_EMAIL or str(claims.get("email_verified")).lower() != "true":
        return _resp(403, {"error": "owner only"})

    route = event["routeKey"]
    conv_id = urllib.parse.unquote((event.get("pathParameters") or {}).get("id", ""))

    if route == "GET /api/conversations":
        latest = {g["conversationId"]: g for g in _gate_logs()}  # ascending, so the newest decision wins
        convs = sorted(_query("conversations", "businessId", BUSINESS_ID), key=lambda c: c.get("lastMessageAt", ""), reverse=True)
        return _resp(200, [_conversation(c, latest) for c in convs])
    if route == "GET /api/gate-logs":
        return _resp(200, [{"id": g["id"], "conversationId": g["conversationId"], "intent": g["intent"], "sentiment": g["sentiment"],
                            "confidence": g["confidence"], "route": ROUTE.get(g["route"], g["route"]), "channel": g["channel"],
                            "timestamp": g["ts"]} for g in _gate_logs()])
    if route == "GET /api/conversations/{id}/messages":
        auto_ids = {g["messageId"] for g in _gate_logs() if g["conversationId"] == conv_id and g["route"] == "auto_reply"}
        msgs = _query("messages", "conversationId", conv_id, extra_values={":b": {"S": BUSINESS_ID}}, FilterExpression="businessId = :b")
        return _resp(200, [_message(m, auto_ids) for m in msgs])
    if route == "POST /api/conversations/{id}/read":
        return _update(conv_id, "SET unread = :z", {":z": {"N": "0"}})
    if route == "POST /api/conversations/{id}/resolve":
        return _update(conv_id, "SET #st = :r", {":r": {"S": "resolved"}}, {"#st": "status"})
    return _resp(404, {"error": "unknown route"})
