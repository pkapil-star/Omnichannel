#!/usr/bin/env bash
# Creates the 5 DynamoDB tables from docs/SCHEMA.md. Provisioned 5/5 each = 25/25, the always-free limit
# (on-demand is not free). Safe to re-run: existing tables are skipped.
set -euo pipefail
REGION=${AWS_REGION:-ap-south-1}

make() { # make <table> <hash key> [range key]
  if aws dynamodb describe-table --table-name "$1" --region "$REGION" >/dev/null 2>&1; then echo "$1: exists"; return; fi
  attrs="AttributeName=$2,AttributeType=S"; keys="AttributeName=$2,KeyType=HASH"
  if [ -n "${3:-}" ]; then attrs+=" AttributeName=$3,AttributeType=S"; keys+=" AttributeName=$3,KeyType=RANGE"; fi
  aws dynamodb create-table --table-name "$1" --region "$REGION" --attribute-definitions $attrs --key-schema $keys \
    --provisioned-throughput ReadCapacityUnits=5,WriteCapacityUnits=5 --query TableDescription.TableStatus --output text
  aws dynamodb wait table-exists --table-name "$1" --region "$REGION"
  echo "$1: created"
}

make businesses id
make faqs businessId id
make conversations businessId id
make messages conversationId id
make gate_logs businessId id
