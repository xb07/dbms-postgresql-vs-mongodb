import axios, { AxiosError, type AxiosResponse } from 'axios';
import type { ApiHealthResponse, ApiError } from '../types/api';

const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor for unified error formatting
apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError<{ detail?: string }>) => {
    const customError: ApiError = {
      status: error.response?.status || 500,
      message: error.response?.data?.detail || error.message || 'Lỗi kết nối máy chủ',
      raw: error,
    };
    return Promise.reject(customError);
  }
);

export const checkHealth = async (): Promise<ApiHealthResponse> => {
  const response = await apiClient.get<ApiHealthResponse>('/api/health');
  return response.data;
};

export default apiClient;
