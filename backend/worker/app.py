"""Worker Lambda (SQS trigger): classify a message, match it to an FAQ, run the confidence gate, log the decision.
On auto_reply it writes a grounded Gemini reply and hands it to the gated send Lambda (rule 4). FCM push comes later.
"""
import json
import math
import os
import time
from datetime import datetime, timezone

import boto3

from classifier import classify, embed, generate_reply

ddb = boto3.client("dynamodb")
lam = boto3.client("lambda")
THRESHOLD = float(os.environ.get("CONFIDENCE_THRESHOLD", "0.75"))
_faqs = {}  # businessId -> [(faqId, vector)], cached per warm Lambda: reading all FAQs costs 7.5 RCU of the 5 provisioned
_answers = {}  # (businessId, faqId) -> answer text, filled by the same query
_B32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"


def ulid():
    """26-char time-sortable id, same as webhook/app.py."""
    n = (int(time.time() * 1000) << 80) | int.from_bytes(os.urandom(10), "big")
    return "".join(_B32[(n >> s) & 31] for s in range(125, -1, -5))


def gate(intent, sentiment, confidence):
    """Confidence gate (rule 1), same rule as data-pipeline/test_dataset.py: negative -> push, confident FAQ -> auto_reply, else queue."""
    if sentiment == "negative":
        return "push"
    if intent == "faq" and confidence >= THRESHOLD:
        return "auto_reply"
    return "queue"


def cosine(a, b):
    """Full cosine: 768-dim Gemini vectors are not unit length, so a plain dot product would be wrong."""
    na, nb = math.sqrt(sum(x * x for x in a)), math.sqrt(sum(x * x for x in b))
    return sum(x * y for x, y in zip(a, b)) / (na * nb) if na and nb else 0.0


def best_faq(business_id, vec):
    if business_id not in _faqs:
        # shortcut: one Query page holds the 12 FAQs (~200 KB); paginate if the FAQ set grows past 1 MB
        items = ddb.query(TableName="faqs", KeyConditionExpression="businessId = :b",
                          ExpressionAttributeValues={":b": {"S": business_id}})["Items"]
        _faqs[business_id] = [(i["id"]["S"], [float(n["N"]) for n in i["embedding"]["L"]]) for i in items]
        _answers.update({(business_id, i["id"]["S"]): i["answer"]["S"] for i in items})
    return max(((fid, cosine(vec, v)) for fid, v in _faqs[business_id]), key=lambda p: p[1], default=(None, 0.0))


def handler(event, context):
    if "GEMINI_API_KEY" not in os.environ:  # SecureString in SSM, read once per cold start (rule 3)
        os.environ["GEMINI_API_KEY"] = boto3.client("ssm").get_parameter(
            Name=os.environ["GEMINI_KEY_PARAM"], WithDecryption=True)["Parameter"]["Value"]
    for record in event["Records"]:
        m = json.loads(record["body"])
        intent, sentiment = classify(m["text"])
        faq_id, conf = best_faq(m["businessId"], embed([m["text"]], dims=768)[0])
        route = gate(intent, sentiment, conf)
        now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        S, N = (lambda v: {"S": v}), (lambda v: {"N": str(round(v, 4))})  # noqa: E731
        faq = S(faq_id) if faq_id else {"NULL": True}

        log_id = ulid()
        ddb.put_item(TableName="gate_logs", Item={  # rule 10: every decision is logged, pass or fail
            "businessId": S(m["businessId"]), "id": S(log_id), "conversationId": S(m["conversationId"]),
            "messageId": S(m["messageId"]), "channel": S(m["channel"]), "intent": S(intent),
            "sentiment": S(sentiment), "confidence": N(conf), "route": S(route), "ts": S(now)})
        ddb.update_item(
            TableName="messages", Key={"conversationId": S(m["conversationId"]), "id": S(m["messageId"])},
            UpdateExpression="SET intent = :i, sentiment = :s, faqMatchId = :f, confidence = :c",
            ExpressionAttributeValues={":i": S(intent), ":s": S(sentiment), ":f": faq, ":c": N(conf)})
        ddb.update_item(
            TableName="conversations", Key={"businessId": S(m["businessId"]), "id": S(m["conversationId"])},
            UpdateExpression="SET #r = :r", ExpressionAttributeNames={"#r": "route"}, ExpressionAttributeValues={":r": S(route)})
        print(json.dumps({"messageId": m["messageId"], "intent": intent, "sentiment": sentiment,
                          "faq": faq_id, "confidence": round(conf, 4), "route": route}))
        if route == "auto_reply":  # the send Lambda re-checks this gate_logs row before sending (rule 4)
            reply = generate_reply(m["text"], _answers[(m["businessId"], faq_id)])
            lam.invoke(FunctionName=os.environ["SEND_FUNCTION_NAME"], InvocationType="Event", Payload=json.dumps(
                {**{k: m[k] for k in ("businessId", "conversationId", "messageId", "channel")}, "gateLogId": log_id, "reply": reply}))
