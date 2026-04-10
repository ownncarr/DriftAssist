import axios from 'axios';
import type { Metric, ModelDef, DriftEvent, AIExplanationResult, FeatureStat } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';
const API_KEY = import.meta.env.VITE_API_KEY;

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  if (API_KEY) {
    config.headers['x-api-key'] = API_KEY;
  }
  return config;
});

export interface LogMetricPayload {
  model_name: string;
  model_version: string;
  accuracy: number;
  feature_stats: FeatureStat[];
}

export const metricsService = {
  getMetrics: async (modelName?: string): Promise<Metric[]> => {
    const response = await api.get('/metrics', {
      params: { model_name: modelName },
    });
    return response.data;
  },

  getModels: async (): Promise<ModelDef[]> => {
    const response = await api.get('/models');
    return response.data;
  },

  getEvents: async (): Promise<DriftEvent[]> => {
    const response = await api.get('/events');
    return response.data;
  },

  explainEvent: async (eventId: string | number): Promise<AIExplanationResult> => {
    const response = await api.post(`/events/${eventId}/explain`);
    return response.data;
  },

  logMetrics: async (data: LogMetricPayload): Promise<void> => {
    const response = await api.post('/log-metrics', data);
    return response.data;
  },
};

export default api;
