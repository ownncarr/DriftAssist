import math
from sklearn.ensemble import IsolationForest
from typing import List, Dict


def calculate_stats(values: List[float]):
    if not values:
        return 0.0, 0.0
    mean = sum(values) / len(values)
    variance = sum((x - mean) ** 2 for x in values) / len(values)
    return mean, math.sqrt(variance)


def build_feature_space(history_metrics: List[Dict], current_metrics: Dict) -> tuple[list[str], dict[str, float]]:
    feature_names = set()
    feature_defaults: dict[str, list[float]] = {}

    for metric in [*history_metrics, current_metrics]:
        for stat in metric.get("feature_stats", []):
            feature_names.add(stat["feature_name"])
            feature_defaults.setdefault(stat["feature_name"], []).append(stat["mean"])

    default_means = {
        name: (sum(values) / len(values) if values else 0.0)
        for name, values in feature_defaults.items()
    }
    return sorted(feature_names), default_means


def extract_vector(metrics_obj: Dict, feature_names: list[str], default_means: dict[str, float]) -> List[float]:
    vec = [metrics_obj.get("accuracy", 0.0)]
    stats = {stat["feature_name"]: stat["mean"] for stat in metrics_obj.get("feature_stats", [])}
    for name in feature_names:
        vec.append(stats.get(name, default_means.get(name, 0.0)))
    return vec

def run_detection(model_id: int, current_metrics: Dict, history_metrics: List[Dict]) -> List[Dict]:
    events = []
    
    # We define 'stable' history as metrics with accuracy > 0.85
    stable_history = [m for m in history_metrics if m["accuracy"] > 0.85]
    backup_history = history_metrics[-20:] if not stable_history else stable_history[-20:]
    
    if len(backup_history) < 5:
        return events
    
    # -------------------------------------------------------------
    # 🥇 LAYER 1: Statistical Gate
    # -------------------------------------------------------------
    stat_anomaly = False
    anomaly_details = []
    
    # 1. Accuracy Check
    acc_values = [m["accuracy"] for m in backup_history]
    baseline_mean, baseline_std = calculate_stats(acc_values)
    current_acc = current_metrics["accuracy"]
    
    if baseline_std > 0:
        z_score = (current_acc - baseline_mean) / baseline_std
        if z_score < -2.0:
            stat_anomaly = True
            anomaly_details.append(f"Accuracy Z-Score: {z_score:.2f}")
            
    if current_acc < 0.8:
        stat_anomaly = True
        anomaly_details.append(f"Critical accuracy floor: {current_acc:.1%}")

    # 2. Features Check
    feature_history = {}
    for m in backup_history:
        for stat in m.get("feature_stats", []):
            fname = stat["feature_name"]
            if fname not in feature_history: feature_history[fname] = []
            feature_history[fname].append(stat["mean"])

    for stat in current_metrics.get("feature_stats", []):
        fname = stat["feature_name"]
        curr_val = stat["mean"]
        if fname in feature_history and len(feature_history[fname]) >= 5:
            f_mean, f_std = calculate_stats(feature_history[fname])
            if f_std > 0:
                fz_score = abs(curr_val - f_mean) / f_std
                if fz_score > 3.0:
                    stat_anomaly = True
                    anomaly_details.append(f"'{fname}' Z-Score: {fz_score:.2f}")
            elif f_mean != 0:
                drift_pct = abs(curr_val - f_mean) / abs(f_mean)
                if drift_pct > 0.3:
                    stat_anomaly = True
                    anomaly_details.append(f"'{fname}' Shift: +{drift_pct:.1%}")

    # ❌ Fast Exit
    if not stat_anomaly:
        return events

    # -------------------------------------------------------------
    # 🥈 LAYER 2: Isolation Forest Validator
    # -------------------------------------------------------------
    ml_anomaly = False
    ml_status = "skipped"
    
    if len(backup_history) >= 10:
        feature_names, default_means = build_feature_space(backup_history, current_metrics)
        X_train = [extract_vector(m, feature_names, default_means) for m in backup_history]
        X_current = [extract_vector(current_metrics, feature_names, default_means)]

        clf = IsolationForest(contamination=0.1, random_state=42)
        clf.fit(X_train)
        prediction = clf.predict(X_current)[0]
        ml_status = "verified" if prediction == -1 else "passed"
        if prediction == -1:
            ml_anomaly = True

    # -------------------------------------------------------------
    # 🧠 Final Decision Logic
    # -------------------------------------------------------------
    event_type = "accuracy_anomaly" if "Accuracy" in " ".join(anomaly_details) else "feature_drift"
    
    # ✅ Strong Anomaly
    if stat_anomaly and ml_anomaly:
        events.append({
            "model_id": model_id,
            "event_type": event_type,
            "severity": "high",
            "description": "VERIFIED ML ANOMALY: " + " | ".join(anomaly_details),
            "metadata": {
                "confidence": "high",
                "ml_verified": True,
                "ml_status": ml_status,
                "details": " ".join(anomaly_details),
            }
        })
    # ⚠️ Weak Anomaly
    elif stat_anomaly and not ml_anomaly:
        events.append({
            "model_id": model_id,
            "event_type": event_type,
            "severity": "medium",
            "description": "SUSPECTED SHIFT: " + " | ".join(anomaly_details) + f" (ML validator {ml_status})",
            "metadata": {
                "confidence": "medium",
                "ml_verified": False,
                "ml_status": ml_status,
                "details": " ".join(anomaly_details),
            }
        })

    return events
