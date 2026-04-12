import pytest
from server.services.detection import run_detection, calculate_stats

def test_calculate_stats_basic():
    mean, std = calculate_stats([1, 2, 3, 4, 5])
    assert mean == 3.0
    assert std == pytest.approx(1.414, 0.01)

def test_calculate_stats_empty():
    mean, std = calculate_stats([])
    assert mean == 0.0
    assert std == 0.0

def test_detection_no_history():
    # Should return empty events if history < 3
    events = run_detection(1, {"accuracy": 0.5}, [])
    assert len(events) == 0

def test_detection_sudden_shock():
    history = [
        {"accuracy": 0.95, "feature_stats": []},
        {"accuracy": 0.94, "feature_stats": []},
        {"accuracy": 0.96, "feature_stats": []},
        {"accuracy": 0.95, "feature_stats": []},
        {"accuracy": 0.95, "feature_stats": []},
    ]
    # Current accuracy drops from ~0.95 to 0.70
    current = {"accuracy": 0.70, "feature_stats": []}
    
    events = run_detection(1, current, history)
    assert len(events) == 1
    assert events[0]["metadata"]["anomaly_type"] == "sudden_shock"
    assert "Sudden" in events[0]["description"]

def test_detection_gradual_drift():
    # Baseline accuracy is high (0.95)
    # History shows a slow decline
    history = []
    for _ in range(30):
        history.append({"accuracy": 0.95, "feature_stats": []})
    
    # Current accuracy is 0.88, which is > 1.75 sigma away from 0.95 if std is tiny
    # We need a small std for it to trigger
    # Let's mock a high-fidelity baseline
    current = {"accuracy": 0.85, "feature_stats": []}
    
    # In detection.py, it needs len(static_history) >= 5
    events = run_detection(1, current, history)
    assert len(events) == 1
    assert events[0]["metadata"]["anomaly_type"] == "gradual_drift"
    assert "Gradual" in events[0]["description"]

def test_metric_conflict_detection():
    # History shows stable high accuracy and stable validation
    history = [
        {"accuracy": 0.95, "feature_stats": [{"feature_name": "val_acc", "mean": 0.92, "std": 0.01}]},
        {"accuracy": 0.95, "feature_stats": [{"feature_name": "val_acc", "mean": 0.92, "std": 0.01}]},
        {"accuracy": 0.95, "feature_stats": [{"feature_name": "val_acc", "mean": 0.92, "std": 0.01}]},
        {"accuracy": 0.95, "feature_stats": [{"feature_name": "val_acc", "mean": 0.92, "std": 0.01}]},
        {"accuracy": 0.95, "feature_stats": [{"feature_name": "val_acc", "mean": 0.92, "std": 0.01}]},
    ]
    
    # CONFLICT: Accuracy drops to 0.80, but val_acc RISES to 0.96
    current = {
        "accuracy": 0.80, 
        "feature_stats": [{"feature_name": "val_acc", "mean": 0.96, "std": 0.01}]
    }
    
    events = run_detection(1, current, history)
    assert len(events) == 1
    assert events[0]["metadata"]["consistency"] == "inconsistent_metrics"
    assert events[0]["metadata"]["pattern_type"] == "metric_conflict"
    assert "AMBIGUOUS" in events[0]["description"].upper()
