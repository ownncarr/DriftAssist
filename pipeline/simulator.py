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
        "model_name": "CreditScoringAlpha",
        "model_version": "1.0.0" if step < 8 else "1.1.0",
        "accuracy": round(random.uniform(0.91, 0.97), 4),
        "feature_stats": [
            {"feature_name": "income", "mean": random.uniform(48000, 52000), "std": 12000},
            {"feature_name": "credit_score", "mean": random.uniform(690, 725), "std": 60},
        ],
    }


def degraded_payload() -> dict:
    return {
        "model_name": "CreditScoringAlpha",
        "model_version": "1.1.0-beta",
        "accuracy": 0.74,
        "feature_stats": [
            {"feature_name": "income", "mean": 73000, "std": 14500},
            {"feature_name": "credit_score", "mean": 640, "std": 75},
            {"feature_name": "delinquency_risk", "mean": 0.62, "std": 0.1},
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
