import pytest
from server.services.conversion import parse_logs_heuristically

def test_parse_csv_heuristics():
    csv_content = """model_name,accuracy,age_mean,age_std
Model_A,0.92,34.5,5.2
Model_A,0.91,35.1,5.0
"""
    # Note: parse_logs_heuristically uses regex and state, not a CSV parser
    # But it should find these key-value pairs
    metrics = parse_logs_heuristically(csv_content)
    assert len(metrics) >= 1
    assert metrics[0].accuracy == 0.92
    assert any(f.feature_name == "age" for f in metrics[0].feature_stats)

def test_parse_messy_log():
    log_content = """
    [INFO] Model: Credit_Scorer_v2
    Epoch 1: Starting at 14:00
    Accuracy is 0.88, Loss = 0.45
    Feature income: mean=50000, std=1200
    [WARNING] Epoch 2:
    Accuracy -> 0.89, loss: 0.42
    income: mean~51000, std: 1150
    """
    metrics = parse_logs_heuristically(log_content)
    assert len(metrics) == 2
    assert metrics[0].accuracy == 0.88
    assert metrics[1].accuracy == 0.89
    assert any(f.feature_name == "income" and f.mean == 50000 for f in metrics[0].feature_stats)
    assert any(f.feature_name == "income" and f.mean == 51000 for f in metrics[1].feature_stats)

def test_parse_nan_values():
    log_content = "Epoch 1: accuracy=NaN, loss=0.5"
    metrics = parse_logs_heuristically(log_content)
    assert len(metrics) == 1
    assert metrics[0].accuracy == 0.0 # Heuristic cleans NaN to 0.0
