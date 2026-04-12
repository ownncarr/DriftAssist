import os
import random
import time

import requests
from dotenv import load_dotenv

load_dotenv()

BASE_URL = os.getenv("SIMULATOR_API_URL", "http://localhost:8000/api")
API_KEY = os.getenv("DRIFTASSIST_API_KEY", "")


def build_headers() -> dict[str, str]:
    headers = {"Content-Type": "application/json"}
    if API_KEY:
        headers["x-api-key"] = API_KEY
    return headers


def send_payload(payload: dict) -> None:
    response = requests.post(
        f"{BASE_URL}/log-metrics",
        json=payload,
        headers=build_headers(),
        timeout=10,
    )
    response.raise_for_status()


def baseline_payload(step: int) -> dict:
    return {
        "model_name": "Model_Alpha_01",
        "model_version": "1.0.0" if step < 8 else "1.1.0",
        "accuracy": round(random.uniform(0.91, 0.97), 4),
        "feature_stats": [
            {"feature_name": "feature_01", "mean": random.uniform(4800, 5200), "std": 1200},
            {"feature_name": "feature_02", "mean": random.uniform(69, 72.5), "std": 6},
        ],
    }


def degraded_payload() -> dict:
    return {
        "model_name": "Model_Alpha_01",
        "model_version": "1.1.0-beta",
        "accuracy": 0.74,
        "feature_stats": [
            {"feature_name": "feature_01", "mean": 7300, "std": 1450},
            {"feature_name": "feature_02", "mean": 64, "std": 7.5},
            {"feature_name": "diagnostic_signal", "mean": 0.62, "std": 0.1},
        ],
    }


def main() -> None:
    print("Sending baseline telemetry...")
    for step in range(12):
        send_payload(baseline_payload(step))
        time.sleep(0.5)

    print("Sending degraded telemetry...")
    send_payload(degraded_payload())
    print("Done. Open the dashboard to inspect the resulting event stream.")


if __name__ == "__main__":
    main()
