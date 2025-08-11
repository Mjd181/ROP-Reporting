import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL } from '../config/database';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('authToken');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// CDR Records API
export const cdrAPI = {
  // Get CDR records with pagination and filters
  getRecords: async (params: {
    page?: number;
    limit?: number;
    search?: string;
    callType?: string;
    startDate?: string;
    endDate?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) => {
    const response = await api.get('/cdr/records', { params });
    return response.data;
  },

  // Get CDR record by ID
  getRecordById: async (id: string) => {
    const response = await api.get(`/cdr/records/${id}`);
    return response.data;
  },

  // Create new CDR record
  createRecord: async (record: any) => {
    const response = await api.post('/cdr/records', record);
    return response.data;
  },

  // Update CDR record
  updateRecord: async (id: string, record: any) => {
    const response = await api.put(`/cdr/records/${id}`, record);
    return response.data;
  },

  // Delete CDR record
  deleteRecord: async (id: string) => {
    const response = await api.delete(`/cdr/records/${id}`);
    return response.data;
  },

  // Export CDR records
  exportRecords: async (params: {
    format: 'csv' | 'excel' | 'pdf';
    filters?: any;
  }) => {
    const response = await api.post('/cdr/export', params, {
      responseType: 'blob',
    });
    return response.data;
  },
};

// Analytics API
export const analyticsAPI = {
  // Get dashboard metrics
  getDashboardMetrics: async (dateRange?: { start: string; end: string }) => {
    const response = await api.get('/analytics/dashboard', { params: dateRange });
    return response.data;
  },

  // Get call volume trends
  getCallVolumeTrends: async (period: '7d' | '30d' | '90d') => {
    const response = await api.get('/analytics/call-volume', { params: { period } });
    return response.data;
  },

  // Get call type distribution
  getCallTypeDistribution: async () => {
    const response = await api.get('/analytics/call-types');
    return response.data;
  },

  // Get top called numbers
  getTopNumbers: async (limit: number = 10) => {
    const response = await api.get('/analytics/top-numbers', { params: { limit } });
    return response.data;
  },

  // Get revenue analytics
  getRevenueAnalytics: async (period: '7d' | '30d' | '90d') => {
    const response = await api.get('/analytics/revenue', { params: { period } });
    return response.data;
  },
};

// Reports API
export const reportsAPI = {
  // Get all reports
  getReports: async (params?: {
    type?: string;
    status?: string;
    search?: string;
  }) => {
    const response = await api.get('/reports', { params });
    return response.data;
  },

  // Generate new report
  generateReport: async (reportConfig: {
    type: string;
    dateRange: { start: string; end: string };
    format: 'pdf' | 'csv' | 'excel';
    filters?: any;
  }) => {
    const response = await api.post('/reports/generate', reportConfig);
    return response.data;
  },

  // Download report
  downloadReport: async (reportId: string) => {
    console.log('API: Downloading report:', reportId);
    try {
      const response = await api.get(`/reports/${reportId}/download`, {
        responseType: 'blob',
      });
      console.log('API: Download response:', response);
      return response.data;
    } catch (error) {
      console.error('API: Download error:', error);
      throw error;
    }
  },

  // Delete report
  deleteReport: async (reportId: string) => {
    const response = await api.delete(`/reports/${reportId}`);
    return response.data;
  },

  // Clear reports in bulk with optional filters
  clearReports: async (params?: {
    type?: string;
    status?: string;
    search?: string;
  }) => {
    const response = await api.delete('/reports', { params });
    return response.data as { deleted: number };
  },
};

// Authentication API
export const authAPI = {
  // Login
  login: async (credentials: { username: string; password: string }) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  // Logout
  logout: async () => {
    const response = await api.post('/auth/logout');
    return response.data;
  },

  // Get current user
  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  // Refresh token
  refreshToken: async () => {
    const response = await api.post('/auth/refresh');
    return response.data;
  },
};

export default api;
