<!-- Omnichannel AI Support Agent for Local Businesses — DynamoDB schema (PROPOSED for AWS, pending developer approval) -->

# Schema

Multi-tenant from the start. Every conversation belongs to a business. Only one demo business is seeded.

Changing any attribute or key below needs developer approval (CLAUDE.md rule 2).

**Status: proposed.** The earlier Firestore schema was approved, and the Cosmos DB version was never approved. This is the same data on DynamoDB. Every attribute name is unchanged. The only additions are the ones DynamoDB needs: table keys, and `businessId` / `conversationId` on child items because DynamoDB has no subcollections.

## DynamoDB

Five tables in `ap-south-1`. Provisioned capacity of 5 RCU and 5 WCU each (25/25 total) stays inside the always-free limit. No global secondary indexes, so no extra capacity is used.

```
businesses            partition key id
  id (= bid), name, ownerUid, createdAt
  channels: { whatsapp: { phoneNumberId } }
  fcmTokens: [string]

faqs                  partition key businessId, sort key id
  id, businessId, question, answer, updatedAt
  embedding: list of 768 numbers

conversations         partition key businessId, sort key id
  id, businessId
  channel: "whatsapp" | "simulator"
  customerId, customerName
  status: "open" | "resolved"
  route: "auto_reply" | "push" | "queue"    latest gate result
  lastMessageAt, lastMessagePreview, unread

messages              partition key conversationId, sort key id
  id, conversationId, businessId
  direction: "in" | "out"
  text, ts, channelMessageId
  intent, sentiment, faqMatchId, confidence    inbound only
  sentBy: "auto" | "owner"                     outbound only
  delivered: boolean                           outbound WhatsApp only: false until the laptop bridge sends it, then true

gate_logs             partition key businessId, sort key id
  id, businessId, conversationId, messageId, channel
  intent, sentiment, confidence, route, ts
```

### Notes

- `id` on `messages`, `conversations` and `gate_logs` is a time-sortable ULID, so a query returns items in time order and `ts` stays a plain attribute.
- `embedding` stays 768 dimensions: the Gemini embedding model defaults to 3072, so the request sets `output_dimensionality=768`. As a list of numbers it is about 15 KB per item, far under the 400 KB item limit.
- boto3 does not accept Python floats. Write `confidence` and embedding values as `Decimal`.
- The confidence threshold is not stored in the database. It lives in config or env, so changing it stays a deliberate gate change (CLAUDE.md rule 1).
- New channels (Gmail, Instagram) add values to the `channel` enum. No attribute is renamed.
- `gate_logs` is one item per gate evaluation, pass or fail (CLAUDE.md rule 10).

### Access patterns

- Inbox: `Query conversations` by `businessId`, then sort by `lastMessageAt` and filter by `status` in the Lambda. shortcut: sorted in code instead of a global secondary index, fine at demo scale, add a GSI if a business has thousands of conversations.
- Conversation thread: `Query messages` by `conversationId`.
- FAQ match: `Query faqs` by `businessId` (12 items), cosine similarity in memory.
- Analytics: `Query gate_logs` by `businessId`, aggregated in the Lambda.
