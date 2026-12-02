#!/usr/bin/env bash
# One SQS queue per channel (CLAUDE.md rule 5), each with a dead-letter queue after 3 failed receives.
# SQS is always free up to 1M requests/month. Safe to re-run with the same settings.
set -euo pipefail
REGION=${AWS_REGION:-ap-south-1}

for ch in whatsapp simulator; do
  dlq_url=$(aws sqs create-queue --region "$REGION" --queue-name "$ch-dlq" \
    --attributes MessageRetentionPeriod=1209600 --query QueueUrl --output text)
  dlq_arn=$(aws sqs get-queue-attributes --region "$REGION" --queue-url "$dlq_url" \
    --attribute-names QueueArn --query Attributes.QueueArn --output text)
  # VisibilityTimeout 180 s must stay above the worker Lambda timeout (90 s in infra/template.yaml)
  attrs=$(printf '{"VisibilityTimeout":"180","RedrivePolicy":"{\\"deadLetterTargetArn\\":\\"%s\\",\\"maxReceiveCount\\":\\"3\\"}"}' "$dlq_arn")
  aws sqs create-queue --region "$REGION" --queue-name "$ch" --attributes "$attrs" --query QueueUrl --output text >/dev/null
  echo "$ch: ready (dead-letter queue $ch-dlq)"
done

# Outbound WhatsApp replies waiting for the laptop bridge (functions/bridge). 10-minute retention: a reply that old is stale, so it must not go out in a later demo.
aws sqs create-queue --region "$REGION" --queue-name whatsapp-out \
  --attributes MessageRetentionPeriod=600,VisibilityTimeout=60 --query QueueUrl --output text >/dev/null
echo "whatsapp-out: ready (replies for the bridge)"
