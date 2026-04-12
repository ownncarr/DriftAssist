export interface FeatureStat {
  feature_name: string;
  mean: number;
  std: number;
}

export interface Metric {
  id: number;
  model_id: number;
  model_version: string;
  accuracy: number;
  feature_stats: FeatureStat[];
  timestamp: string;
  isAnomaly?: boolean;
  isDrift?: boolean;
}

export interface DriftEvent {
  id: number;
  model_id: number;
  model_version: string;
  event_type: 'accuracy_anomaly' | 'feature_drift' | string;
  severity: 'high' | 'medium' | 'low';
  description: string;
  timestamp: string;
  is_acknowledged?: boolean;
  metadata: {
    ml_confidence_score?: number;
    details?: string;
    [key: string]: any;
  };
}

export interface Webhook {
  id: number;
  name: string;
  url: string;
  is_active: boolean;
}

export interface ModelDef {
  id: number;
  name: string;
  created_at: string;
}

export interface AIExplanationResult {
  explanation: string;
}
