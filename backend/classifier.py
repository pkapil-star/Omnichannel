"""Gemini (AI Studio key): classify(), embed(), generate_reply(). All calls go through _client(), so the provider can change in one place."""
import functools
import json
import os
from pathlib import Path

from google import genai
from google.genai import types

_env = Path(__file__).parent.parent / ".env"
if _env.exists():
    for line in _env.read_text(encoding="utf-8").splitlines():
        k, _, v = line.partition("=")
        if v.strip() and not k.startswith("#"):
            os.environ.setdefault(k.strip(), v.strip())

MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash")
PROMPT = """Classify this customer message sent to a small local business.
intent: faq (general question about hours, location, prices, services, policies), booking (wants to book, change or cancel an appointment), complaint (unhappy about something that already happened), other (anything else).
sentiment: positive, neutral or negative (tone of the customer).
Message: """
SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "intent": {"type": "STRING", "enum": ["faq", "booking", "complaint", "other"]},
        "sentiment": {"type": "STRING", "enum": ["positive", "neutral", "negative"]},
    },
    "required": ["intent", "sentiment"],
}


@functools.cache
def _client():
    return genai.Client(
        api_key=os.environ["GEMINI_API_KEY"],
        http_options=types.HttpOptions(retry_options=types.HttpRetryOptions(attempts=5)),
    )


def _call(text):
    return _client().models.generate_content(
        model=MODEL,
        contents=PROMPT + text,
        config=types.GenerateContentConfig(response_mime_type="application/json", response_schema=SCHEMA, temperature=0),
    )


EMBED_MODEL = os.environ.get("GEMINI_EMBED_MODEL", "gemini-embedding-001")


def embed(texts, dims=None):
    """List of strings -> list of vectors. dims=None keeps the model default (training features); FAQ matching uses 768."""
    config = types.EmbedContentConfig(output_dimensionality=dims) if dims else None
    r = _client().models.embed_content(model=EMBED_MODEL, contents=texts, config=config)
    return [e.values for e in r.embeddings]


def classify(text):
    r = json.loads(_call(text).text)
    return r["intent"], r["sentiment"]


REPLY_PROMPT = """You reply on behalf of a small local business to a customer message.
Answer in one or two short, friendly sentences using only the facts in the FAQ answer below. Do not invent prices, times or offers.
FAQ answer: {answer}
Customer message: {text}
Reply:"""


def generate_reply(text, faq_answer):
    """Grounded auto-reply: only called after the gate chose auto_reply (docs/ARCHITECTURE.md)."""
    r = _client().models.generate_content(
        model=MODEL,
        contents=REPLY_PROMPT.format(answer=faq_answer, text=text),
        config=types.GenerateContentConfig(temperature=0.2),
    )
    return r.text.strip()
