
import os
from dotenv import load_dotenv
from hindsight_client import Hindsight

load_dotenv()

API_URL = os.getenv("HINDSIGHT_API_URL")
API_KEY = os.getenv("HINDSIGHT_API_KEY")

if not API_URL or not API_KEY:
    raise ValueError("Hindsight credentials are missing")

client = Hindsight(
    base_url=API_URL,
    api_key=API_KEY
)

BANK_ID = "premortem-incidents"


async def create_memory_bank():
    return await client.acreate_bank(
        bank_id=BANK_ID,
        name="PreMortem AI Incident Memory"
    )


async def store_incident(content):
    if not content or not content.strip():
        return None

    # Avoid storing generic simulation summaries
    generic_markers = [
        "failure simulation:",
        "failed service:",
        "affected services:",
        "risk level:",
        "impact score:",
        "recommendation:"
    ]

    normalized_content = content.lower()

    if sum(
        marker in normalized_content
        for marker in generic_markers
    ) >= 3:
        print("Generic simulation summary skipped from memory.")
        return None

    return await client.aretain(
        bank_id=BANK_ID,
        content=content
    )


async def recall_incidents(query):
    return await client.arecall(
        bank_id=BANK_ID,
        query=query
    )
