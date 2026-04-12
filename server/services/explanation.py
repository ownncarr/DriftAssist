import json
from functools import lru_cache
from typing import Any, Dict, Optional

from fastapi import HTTPException, status
from langchain_core.prompts import ChatPromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI

from server.config import get_settings
from server.db.supabase_client import get_supabase


@lru_cache
def get_llm() -> ChatGoogleGenerativeAI:
    settings = get_settings()
    if not settings.google_api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI explanations are disabled because GOOGLE_API_KEY is not configured.",
        )

    return ChatGoogleGenerativeAI(
        model="gemini-3-flash-preview",
        google_api_key=settings.google_api_key,
        temperature=0,
    )


async def build_event_context(event_id: int) -> Optional[Dict[str, Any]]:
    supabase = get_supabase()

    event_res = (
        supabase.table("events").select("*").eq("id", event_id).limit(1).execute()
    )
    if not event_res.data:
        return None
    event = event_res.data[0]

    summary = {
        "event_type": event["event_type"],
        "severity": event["severity"],
        "description": event["description"],
        "timestamp": event["timestamp"],
        "verified_metadata": event.get("metadata", {}),
    }

    return summary


async def get_explanation(event_id: int) -> dict[str, str]:
    supabase = get_supabase()

    # Check cache first
    res = (
        supabase.table("events")
        .select("metadata")
        .eq("id", event_id)
        .limit(1)
        .execute()
    )
    if res.data and res.data[0].get("metadata", {}).get("ai_explanation"):
        return {"explanation": res.data[0]["metadata"]["ai_explanation"]}

    context = await build_event_context(event_id)
    if not context:
        raise HTTPException(status_code=404, detail=f"Event {event_id} not found.")

    prompt = ChatPromptTemplate.from_messages(
        [
            (
                "system",
                """Lead MLOps Forensic Auditor. Provide a high-density, professional investigative report. 

STRICT FORMATTING RULES:
1. NO MARKDOWN SYMBOLS: Do not use the characters '#', '*', '_', or '`' in any part of the output. Use only alphanumeric characters and standard punctuation.
2. SECTION TITLES: Use Roman Numerals for main sections (e.g., I. Signal Summary, II. Telemetric Evidence, III. Investigative Hypotheses, IV. Recommended Engineering Response).
3. LIST ELEMENTS: Use standard numbering (1., 2., 3.) for all lists and sub-items.
4. TYPOGRAPHY: Use Title Case for headers. Do not use bolding or italic markers.
5. NO ALARMISM: Avoid repetitive terms like 'SUDDEN', 'SHOCK', 'BURST'. 

STRUCTURE:
I. Signal Summary
Provide a technical abstract identifying the event (Anomaly vs. Drift) and the primary divergence.

II. Telemetric Evidence
1. Accuracy Deviation: Specify Z-score and absolute delta.
2. Feature Volatility: Detail significant shifts.
3. Consistency Analysis: Note alignment between signals.

III. Investigative Hypotheses
Outline possible explanations starting with the phrase 'The observed data suggests potential issues in...'.

IV. Recommended Engineering Response
List specific, prioritized investigative steps.
""",
            ),
            ("user", "RCA on: {context_json}"),
        ]
    )

    try:
        response = await (prompt | get_llm()).ainvoke(
            {"context_json": json.dumps(context)}
        )
        explanation = response.content

        # Save to cache
        meta = context.get("verified_metadata", {})
        meta["ai_explanation"] = explanation
        supabase.table("events").update({"metadata": meta}).eq("id", event_id).execute()

        return {"explanation": explanation}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"RCA Failed: {exc}")
