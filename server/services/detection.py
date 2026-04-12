import math
from typing import Dict, List, Optional

from sklearn.ensemble import IsolationForest


def calculate_stats(values: List[float]):
    if not values:
        return 0.0, 0.0
    mean = sum(values) / len(values)
    variance = sum((x - mean) ** 2 for x in values) / len(values)
    return mean, math.sqrt(variance)


def build_feature_space(
    history_metrics: List[Dict], current_metrics: Dict
) -> tuple[List[str], Dict[str, float]]:
    feature_names = set()
    feature_defaults: Dict[str, List[float]] = {}

    for metric in [*history_metrics, current_metrics]:
        for stat in metric.get("feature_stats", []):
            feature_names.add(stat["feature_name"])
            feature_defaults.setdefault(stat["feature_name"], []).append(stat["mean"])

    default_means = {
        name: (sum(values) / len(values) if values else 0.0)
        for name, values in feature_defaults.items()
    }
    return sorted(feature_names), default_means


def extract_vector(
    metrics_obj: Dict, feature_names: List[str], default_means: Dict[str, float]
) -> List[float]:
    vec = [metrics_obj.get("accuracy", 0.0)]
    stats = {
        stat["feature_name"]: stat["mean"]
        for stat in metrics_obj.get("feature_stats", [])
    }
    for name in feature_names:
        vec.append(stats.get(name, default_means.get(name, 0.0)))
    return vec


def run_detection(
    model_id: int, current_metrics: Dict, history_metrics: List[Dict], config: Dict = None
) -> List[Dict]:
    """
    Analyzes telemetry snapshots using a forensic layered system:
    1. TRIGGER: SUDDEN SHOCK (Rolling) vs SUSTAINED DECAY (Static)
    2. CONTEXT: METRIC CONSISTENCY (Acc vs ValAcc directional alignment)
    3. DIAGNOSIS: SYMPTOMS (Feature Drift vs Pattern Type)
    """
    events = []
    config = config or {"isHighSensitivity": False, "isMLValidated": True}

    # -------------------------------------------------------------
    # 🎛️ CALIBRATION
    # -------------------------------------------------------------
    base_sensitivity = 1.25 if config.get("isHighSensitivity") else 1.75
    ANOMALY_Z = 3.0
    MIN_SHOCK_JUMP = 0.10

    ROLLING_WINDOW = 5
    STATIC_WINDOW = config.get("rollingWindowSize", 30)

    # -------------------------------------------------------------
    # 🏗️ BASELINES
    # -------------------------------------------------------------
    rolling_history = history_metrics[-ROLLING_WINDOW:]
    static_history = [m for m in history_metrics if m["accuracy"] > 0.85]
    static_history = static_history[-STATIC_WINDOW:]

    if len(history_metrics) < 3:
        return events

    # -------------------------------------------------------------
    # ⚡ STAGE 1: TRIGGER IDENTIFICATION
    # -------------------------------------------------------------
    trigger_layer = None
    trigger_details = []
    curr_acc = current_metrics["accuracy"]
    acc_sigma = 0

    # 1. Shock Test (Rolling 5)
    rmean, rstd = 0.0, 0.0
    if len(rolling_history) >= 3:
        r_acc_vals = [m["accuracy"] for m in rolling_history]
        rmean, rstd = calculate_stats(r_acc_vals)
        if rstd > 0:
            acc_sigma = (curr_acc - rmean) / rstd
            if acc_sigma < -ANOMALY_Z and abs(curr_acc - rmean) > MIN_SHOCK_JUMP:
                trigger_layer = "rolling"
                trigger_details.append(f"Sudden Performance Break (Sigma={acc_sigma:.2f})")

    # 2. Decay Test (Static / Gold Standard)
    smean, sstd = 0.0, 0.0
    if not trigger_layer and len(static_history) >= 5:
        s_acc_vals = [m["accuracy"] for m in static_history]
        smean, sstd = calculate_stats(s_acc_vals)
        if sstd > 0:
            acc_sigma = (curr_acc - smean) / sstd
            if acc_sigma < -base_sensitivity:
                trigger_layer = "static"
                trigger_details.append(
                    f"Gradual Performance Decay (Sigma={acc_sigma:.2f})"
                )

    # Feature Triggers
    for stat in current_metrics.get("feature_stats", []):
        fname = stat["feature_name"]
        curr_val = stat["mean"]
        s_feat_vals = [
            s["mean"]
            for h in static_history
            for s in h.get("feature_stats", [])
            if s["feature_name"] == fname
        ]
        if len(s_feat_vals) >= 5:
            fmean, fstd = calculate_stats(s_feat_vals)
            if fstd > 0:
                zf = abs(curr_val - fmean) / fstd
                if zf > base_sensitivity + 1.5:  # Harder trigger for features
                    if not trigger_layer:
                        trigger_layer = "aux_feature"
                    trigger_details.append(f"'{fname}' Mean Shift (Sigma={zf:.2f})")

    if not trigger_layer:
        return events

    # -------------------------------------------------------------
    # 🧠 STAGE 2: CONSISTENCY & PATTERN ANALYSIS
    # -------------------------------------------------------------
    pattern_type = "monotonic_decay"
    consistency = "consistent_metrics"

    # Look for Inconsistency (Acc down vs Val up)
    val_acc_stat = [
        s
        for s in current_metrics.get("feature_stats", [])
        if "val_acc" in s["feature_name"].lower()
    ]
    if val_acc_stat:
        v_curr = val_acc_stat[0]["mean"]
        fname = val_acc_stat[0]["feature_name"]
        v_hist = [
            s["mean"]
            for h in rolling_history
            for s in h.get("feature_stats", [])
            if s["feature_name"] == fname
        ]
        if v_hist:
            v_mean, v_std = calculate_stats(v_hist)
            # DIRECTIONAL CONFLICT: Primary Accuracy down, but Validation improves
            acc_delta = curr_acc - (rmean or smean or 0)
            v_delta = v_curr - v_mean

            if acc_delta < -0.05 and v_delta > 0.02:
                consistency = "inconsistent_metrics"
                pattern_type = "metric_conflict"
                trigger_details.append("ANALYSIS: Contradictory Metric Signals Detected")

    # -------------------------------------------------------------
    # 📝 OUTPUT GENERATION
    # -------------------------------------------------------------
    anomaly_type = "sudden_shock" if trigger_layer == "rolling" else "gradual_drift"

    # Header Branding
    label = "SUDDEN SHOCK" if anomaly_type == "sudden_shock" else "STRUCTURAL DRIFT"
    if consistency == "inconsistent_metrics":
        label = f"AMBIGUOUS {label}"
    else:
        label = f"CONFIRMED {label}"

    events.append(
        {
            "model_id": model_id,
            "event_type": "accuracy_anomaly"
            if trigger_layer == "rolling"
            else "feature_drift",
            "severity": "critical" if consistency == "inconsistent_metrics" else "high",
            "description": f"{label}: {' | '.join(trigger_details)}",
            "metadata": {
                "anomaly_type": anomaly_type,
                "pattern_type": pattern_type,
                "consistency": consistency,
                "trigger_layer": trigger_layer,
                "sigma": acc_sigma,
                "details": " ".join(trigger_details),
                "governance": config,
            },
        }
    )

    return events
