import os
import time
import requests
from typing import List, Dict, Any, Optional

class DriftAssistLogger:
    """
    Automated telemetry logger for DriftAssist.
    Stream training metrics directly from your Python scripts or notebooks.
    """
    
    def __init__(
        self, 
        model_id: str, 
        model_version: str = "1.0.0",
        api_url: Optional[str] = None, 
        api_key: Optional[str] = None
    ):
        self.model_id = model_id
        self.model_version = model_version
        
        # Load from arguments or environment variables
        self.api_url = api_url or os.getenv("DRIFTASSIST_URL", "http://localhost:3000/api")
        self.api_key = api_key or os.getenv("DRIFTASSIST_KEY", "")
        
        self._session = requests.Session()
        if self.api_key:
            self._session.headers.update({"x-api-key": self.api_key})
        
        print(f"🚀 DriftAssist Logger Initialized | Model: {model_id} ({model_version})")
        print(f"📡 Streaming to: {self.api_url}")

    def push(self, accuracy: float, features: List[Dict[str, Any]]):
        """
        Push a telemetry payload to the dashboard.
        
        :param accuracy: Current model accuracy (0.0 to 1.0)
        :param features: List of feature stats, e.g. [{"feature_name": "age", "mean": 30, "std": 5}]
        """
        payload = {
            "model_name": self.model_id,
            "model_version": self.model_version,
            "accuracy": accuracy,
            "feature_stats": features
        }
        
        try:
            response = self._session.post(
                f"{self.api_url}/log-metrics", 
                json=payload,
                timeout=10
            )
            response.raise_for_status()
            print(f"✅ Telemetry Pushed | Accuracy: {accuracy:.4f}")
            return response.json()
        except Exception as e:
            print(f"❌ Failed to push telemetry: {e}")
            return None

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self._session.close()

# Usage Example:
# logger = DriftAssistLogger("Model_Alpha_01", "v1.1")
# logger.push(accuracy=0.92, features=[{"feature_name": "feature_01", "mean": 500, "std": 50}])
