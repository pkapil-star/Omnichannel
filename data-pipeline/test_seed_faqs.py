"""Unit test for the FAQ item shape, no API calls. Run: python data-pipeline/test_seed_faqs.py"""
from seed_faqs import DIMS, to_item

item = to_item({"id": "hours", "question": "When do you open?", "answer": "10am"}, [0.5, -1e-5] + [0.0] * (DIMS - 2), "2026-01-01T00:00:00Z")
assert set(item) == {"businessId", "id", "question", "answer", "updatedAt", "embedding"}, item.keys()
assert item["businessId"] == {"S": "demo-salon"} and item["id"] == {"S": "hours"}
nums = [float(n["N"]) for n in item["embedding"]["L"]]
assert len(nums) == DIMS and nums[0] == 0.5 and "e" not in item["embedding"]["L"][1]["N"]
print(f"ok: faq item has {DIMS} numbers, no exponent notation")
