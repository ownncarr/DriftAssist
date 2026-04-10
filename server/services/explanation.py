import json
from functools import lru_cache
from typing import Dict, Any, Optional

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
        model="gemini-2.5-flash",
        google_api_key=settings.google_api_key,
        temperature=0,
    )

async def build_event_context(event_id: int) -> Optional[Dict[str, Any]]:
    supabase = get_supabase()

    event_res = supabase.table("events").select("*").eq("id", event_id).limit(1).execute()
    if not event_res.data:
        return None
    event = event_res.data[0]

    summary = {
        "event_type": event["event_type"],
        "severity": event["severity"],
        "description": event["description"],
        "timestamp": event["timestamp"],
        "verified_metadata": event.get("metadata", {})
    }
    
    return summary

async def get_explanation(event_id: int) -> dict[str, str]:
    context = await build_event_context(event_id)
    if not context:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event {event_id} was not found.",
        )

    prompt = ChatPromptTemplate.from_messages([
        ("system", """You are an articulate technical intern. Your job is ONLY to explain facts given to you. 
You are NOT the intelligence engine. You DO NOT detect anomalies. You strictly translate the detection engine's output.

Analyze the provided detection event JSON.

Your output must consist of EXACTLY these three sections, formatted using ALL CAPS headers:

EXPLANATION:
A human-readable summary of WHAT happened (based on the `event_type` and `description`).

REASONING:
A breakdown of the evidence based STRICTLY on the `verified_metadata` block provided. State the confidence level of the detection engine. Do not guess, invent, or hallucinate metrics.

SUGGESTED ACTION:
What an ML Operations engineer should do next to investigate or resolve this.

Constraint:
- Be concise, professional, and grounded ONLY in the provided JSON. 
"""),
        ("user", "Translate this event into the required format: \n\n {context_json}")
    ])

    chain = prompt | get_llm()

    try:
        response = await chain.ainvoke({"context_json": json.dumps(context, indent=2)})
        return {"explanation": response.content}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Explanation generation failed: {exc}",
        ) from exc
