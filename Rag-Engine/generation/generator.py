import os

from pathlib import Path
from groq import Groq
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent

load_dotenv(BASE_DIR / ".env")

MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
REWRITE_MODEL = os.getenv("GROQ_REWRITE_MODEL") or MODEL

client = Groq(
    api_key= os.getenv("GROQ_API_KEY"),
    max_retries= 3,
    timeout=30.0
)

def generate_answer(messages, model=MODEL):

    response = client.chat.completions.create(
        model=model,
        messages= messages,
        temperature=0.1,
        max_completion_tokens= 2048
    )

    return response.choices[0].message.content
