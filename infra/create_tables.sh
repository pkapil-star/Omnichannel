#!/usr/bin/env bash
# Creates the 5 DynamoDB tables from docs/SCHEMA.md. Provisioned 5/5 each = 25/25 total,
# the always-free limit. Never switch to on-demand (not free). Safe to re-run: existing tables are skipped.
set -euo pipefail
export AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION:-ap-south-1}"

# name  partition-key  [sort-key]
create() {
  local name=$1 pk=$2 sk=${3:-}
  if aws dynamodb describe-table --table-name "$name" >/dev/null 2>&1; then
    echo "exists: $name"; return
  fi
  local attrs="AttributeName=$pk,AttributeType=S" keys="AttributeName=$pk,KeyType=HASH"
  if [ -n "$sk" ]; then
    attrs+=" AttributeName=$sk,AttributeType=S"
    keys+=" AttributeName=$sk,KeyType=RANGE"
  fi
  aws dynamodb create-table --table-name "$name" \
    --attribute-definitions $attrs --key-schema $keys \
    --provisioned-throughput ReadCapacityUnits=5,WriteCapacityUnits=5 >/dev/null
  echo "created: $name"
}

create businesses id
create faqs businessId id
create conversations businessId id
create messages conversationId id
create gate_logs businessId id
