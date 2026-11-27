"""Embed the FAQ questions and write them to the DynamoDB faqs table (docs/SCHEMA.md).
Usage: python data-pipeline/seed_faqs.py   (needs GEMINI_API_KEY in .env and an `aws login` session)
Re-running overwrites the same items.
"""
import json
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).parent
BUSINESS_ID = "demo-salon"
DIMS = 768


def to_item(faq, vec, now):
    """FAQ + embedding -> DynamoDB JSON item for the faqs table."""
    return {
        "businessId": {"S": BUSINESS_ID},
        "id": {"S": faq["id"]},
        "question": {"S": faq["question"]},
        "answer": {"S": faq["answer"]},
        "updatedAt": {"S": now},
        "embedding": {"L": [{"N": f"{x:.8f}"} for x in vec]},
    }


def main():
    faqs = json.loads((HERE / "faqs.json").read_text(encoding="utf-8"))["faqs"]
    sys.path.insert(0, str(HERE.parent / "backend"))
    from classifier import embed

    vecs = embed([f["question"] for f in faqs], dims=DIMS)
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    for faq, vec in zip(faqs, vecs, strict=True):
        assert len(vec) == DIMS, len(vec)
        # aws CLI instead of boto3: no new dependency for a one-off seed
        subprocess.run(["aws", "dynamodb", "put-item", "--table-name", "faqs", "--item", json.dumps(to_item(faq, vec, now))], check=True)
        print("seeded", faq["id"])


if __name__ == "__main__":
    main()
