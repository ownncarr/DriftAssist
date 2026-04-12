import logging
import math
import re
from typing import Any, List, Optional

from langchain_core.prompts import ChatPromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI
from pydantic import BaseModel, Field

from server.config import get_settings
from server.schemas.metrics import FeatureStatCreate, MetricCreate

logger = logging.getLogger("uvicorn.error")


class PermissiveFeatureStat(BaseModel):
    feature_name: str
    mean: Any  # Allow string to handle "NaN" or "N/A"
    std: Any = 0.0


class PermissiveMetric(BaseModel):
    """Intermediary model for LLM extraction to handle 'messy' data."""

    model_name: Optional[str] = None
    model_version: Optional[str] = None
    accuracy: Any = 0.0
    feature_stats: List[PermissiveFeatureStat] = Field(default_factory=list)


class MultiMetricExtraction(BaseModel):
    """Extraction of multiple telemetry snapshots from a log file."""

    metrics: List[PermissiveMetric] = Field(
        description="A list of telemetry snapshots found in the log."
    )


def _clean_float(val: Any, default: float = 0.0) -> float:
    try:
        if val is None:
            return default
        f_val = float(val)
        if math.isnan(f_val) or math.isinf(f_val):
            return default
        return f_val
    except (ValueError, TypeError):
        return default


def sanitize_telemetry(
    permissive: PermissiveMetric, global_model_name: str = "Unknown_Model"
) -> MetricCreate:
    # Accuracy logic (priority extraction)
    acc = _clean_float(permissive.accuracy)
    if acc > 1.0:
        acc = acc / 100.0
    acc = max(0.0, min(1.0, acc))  # Clamp

    # Map features
    cleaned_features = []
    seen_features = set()
    for f in permissive.feature_stats:
        if not f.feature_name or f.feature_name in seen_features:
            continue
        cleaned_features.append(
            FeatureStatCreate(
                feature_name=f.feature_name,
                mean=_clean_float(f.mean),
                std=max(0.0, _clean_float(f.std, 0.0)),
            )
        )
        seen_features.add(f.feature_name)

    return MetricCreate(
        model_name=permissive.model_name or global_model_name,
        model_version=permissive.model_version or "1.0.0",
        accuracy=acc,
        feature_stats=cleaned_features,
    )


def parse_logs_heuristically(content: str) -> List[MetricCreate]:
    """
    Robust stateful parser that extracts telemetry from diverse log formats.
    Groups data by 'Epoch' or significant text blocks.
    """
    metrics = []

    # 1. Extract Global Model Name
    model_name = "Log_Import"
    model_match = re.search(r"Model:\s*([a-zA-Z0-9_\-\.]+)", content)
    if model_match:
        model_name = model_match.group(1)

    # 2. Stateful Loop
    lines = content.split("\n")
    buffer_acc = 0.0
    buffer_simple_features = {}  # for global metrics like accuracy/loss
    buffer_complex_features = {}  # feature_name -> { mean: X, std: Y }

    def flush_buffer():
        nonlocal buffer_acc, buffer_simple_features, buffer_complex_features
        if (
            not buffer_simple_features
            and not buffer_complex_features
            and buffer_acc == 0.0
        ):
            return

        # Merge simple features into complex ones if they aren't already there
        # but filter out accuracy labels
        final_stats = []

        # 1. Process complex features (attributed)
        for fname, stats in buffer_complex_features.items():
            final_stats.append(
                FeatureStatCreate(
                    feature_name=fname,
                    mean=stats.get("mean", 0.0),
                    std=stats.get("std", 0.0),
                )
            )

        # 2. Add simple features that aren't 'accuracy' or 'acc'
        for k, v in buffer_simple_features.items():
            if k in ["accuracy", "acc", "val_acc", "val_accuracy"]:
                continue
            # If it's already in complex stats, simple might be a duplicate or partial
            if not any(fs.feature_name == k for fs in final_stats):
                final_stats.append(FeatureStatCreate(feature_name=k, mean=v, std=0.0))

        metrics.append(
            MetricCreate(
                model_name=model_name,
                model_version="1.0.0",
                accuracy=buffer_acc,
                feature_stats=final_stats,
            )
        )

        # Reset
        buffer_acc = 0.0
        buffer_simple_features = {}
        buffer_complex_features = {}

    for line in lines:
        line_clean = line.strip()
        if not line_clean:
            continue

        # Check for Epoch Boundary
        if re.search(
            r"(?:Epoch \d+|Starting|Completed|Warning:|Error:)",
            line_clean,
            re.IGNORECASE,
        ):
            if buffer_acc > 0 or buffer_simple_features or buffer_complex_features:
                flush_buffer()

        # Context detection: Does the line start with a feature name?
        # e.g. "age mean=34 std=5"
        context_match = re.match(
            r"^([a-zA-Z_][a-zA-Z0-9_]*)\s+(?:stats|drift|warning)?",
            line_clean,
            re.IGNORECASE,
        )
        line_context = context_match.group(1).lower() if context_match else None
        # Don't treat "Epoch" or "Accuracy" as a feature context
        if line_context in ["epoch", "accuracy", "acc", "val", "loss", "model"]:
            line_context = None

        # Extract all key-value pairs
        matches = re.findall(
            r"([a-zA-Z_]+)\s*(?::|=|-+>|~)\s*([0-9\.]+)", line_clean, re.IGNORECASE
        )

        for key, val in matches:
            key_low = key.lower()
            val_float = _clean_float(val)

            if key_low in ["accuracy", "acc", "val_acc", "val_accuracy"]:
                if val_float > 1.0:
                    val_float /= 100.0
                if buffer_acc == 0 or not key_low.startswith("val"):
                    buffer_acc = val_float
                buffer_simple_features[key_low] = val_float
            elif line_context and key_low in ["mean", "std", "avg", "stddev"]:
                if line_context not in buffer_complex_features:
                    buffer_complex_features[line_context] = {}
                # Map 'avg' to 'mean', 'stddev' to 'std'
                target_key = "mean" if key_low in ["mean", "avg"] else "std"
                buffer_complex_features[line_context][target_key] = val_float
            else:
                buffer_simple_features[key_low] = val_float

    # Final flush
    flush_buffer()
    return metrics


async def convert_logs_with_ai(content: str) -> List[MetricCreate]:
    """High-efficiency ingestion: Heuristic-First -> AI Fallback."""
    settings = get_settings()

    # 1. OPTIMIZATION: Try Heuristic Parser first to save tokens
    heuristic_results = parse_logs_heuristically(content)
    if len(heuristic_results) >= 1:
        logger.info(f"AI Bypass: Extracted {len(heuristic_results)} snapshots via heuristics.")
        return heuristic_results

    if not settings.google_api_key:
        return heuristic_results

    try:
        # Minified Prompt for Token Efficiency
        llm = ChatGoogleGenerativeAI(
            model="gemini-3-flash-preview",
            google_api_key=settings.google_api_key,
            temperature=0,
        )
        structured_llm = llm.with_structured_output(MultiMetricExtraction)

        prompt = ChatPromptTemplate.from_messages(
            [
                (
                    "system",
                    "Log Parser. Extract telemetry snapshots. RULES: 1. Model: Name 2. Epoch: Separate snapshots 3. Group multi-line epochs 4. Map 'acc', 'val_acc' to accuracy 5. Map everything else to feature_stats.",
                ),
                ("human", "Log:\n{content}"),
            ]
        )

        result = await (prompt | structured_llm).ainvoke({"content": content[:150000]})

        if not result or not result.metrics:
            return heuristic_results

        # Extract name for sanitization
        global_name = "Log_Import"
        name_match = re.search(r"Model:\s*([a-zA-Z0-9_\-\.]+)", content[:1000])
        if name_match:
            global_name = name_match.group(1)

        return [sanitize_telemetry(m, global_name) for m in result.metrics]
    except Exception as e:
        logger.error(f"AI Failed: {e}. Falling back.")
        return heuristic_results
