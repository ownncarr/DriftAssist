export interface FeatureStat {
  feature_name: string;
  mean: number;
  std: number;
}

export interface Metric {
  id: string;
  model_id: string;
  model_version: string;
  accuracy: number;
  feature_stats: FeatureStat[];
  timestamp: string;
  isAnomaly?: boolean; // Added in dashboard for UI logic
  isDrift?: boolean;   // Added in dashboard for UI logic
}

export interface DriftEvent {
  id: string;
  model_id: string;
  model_version: string;
  event_type: 'accuracy_anomaly' | 'feature_drift' | string;
  severity: 'high' | 'medium' | 'low';
  description: string;
  timestamp: string;
}

export interface ModelDef {
  id: string;
  name: string;
  created_at: string;
}

export interface AIExplanationResult {
  explanation: string;
}
