import axios from 'axios';
import type { Metric, ModelDef, DriftEvent, AIExplanationResult, FeatureStat, Webhook } from '../types';

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || '/api';
const API_KEY = process.env.REACT_APP_API_KEY;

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

export interface UploadMetricsResult {
  processed: number;
  failed: number;
  errors: string[] | null;
}

export interface PlatformSettings {
  isHighSensitivity: boolean;
  isMLValidated: boolean;
  baseliningStrategy: string;
  rollingWindowSize: number;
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

  acknowledgeEvent: async (eventId: string | number): Promise<{ status: string }> => {
    const response = await api.post(`/events/${eventId}/acknowledge`);
    return response.data;
  },

  registerModel: async (name: string): Promise<ModelDef> => {
    const response = await api.post('/models', null, { params: { name } });
    return response.data;
  },
  
  deleteModel: async (id: number): Promise<void> => {
    await api.delete(`/models/${id}`);
  },

  async getPlatformSettings(): Promise<PlatformSettings> {
    const response = await api.get('/platform');
    return response.data;
  },

  async updatePlatformSettings(settings: PlatformSettings): Promise<void> {
    await api.post('/platform', settings);
  },

  getWebhooks: async (): Promise<Webhook[]> => {
    const response = await api.get('/webhooks');
    return response.data;
  },

  addWebhook: async (name: string, url: string): Promise<Webhook> => {
    const response = await api.post('/webhooks', { name, url });
    return response.data;
  },

  deleteWebhook: async (id: number): Promise<void> => {
    await api.delete(`/webhooks/${id}`);
  },

  toggleWebhook: async (id: number, active: boolean): Promise<Webhook> => {
    const response = await api.post(`/webhooks/${id}/toggle`, null, { 
      params: { active } 
    });
    return response.data;
  },

  logMetrics: async (data: LogMetricPayload): Promise<void> => {
    const response = await api.post('/log-metrics', data);
    return response.data;
  },

  uploadMetrics: async (file: File): Promise<UploadMetricsResult> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/upload-metrics', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  startSimulation: async (): Promise<{ status: string; message: string }> => {
    const response = await api.post("/simulation/start");
    return response.data;
  },
};

export default api;
