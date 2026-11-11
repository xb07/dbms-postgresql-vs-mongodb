import axios, { AxiosError, type AxiosResponse } from 'axios';
import type { ApiHealthResponse, ApiError, Customer, CustomerCreatePayload, CustomerOrderHistory, OrderCreatePayload, OrderCreateResponse, OrderDetail, OrderListResponse, Product, ProductCreatePayload, ProductFilters, ProductListResponse, ProductUpdatePayload, RevenueReportResponse, StockAdjustmentResponse, StockMovementListResponse, StockReceiptResponse, TopCustomersReportResponse } from '../types/api';

const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL || (
  import.meta.env.DEV ? 'http://localhost:8000' : ''
);

if (!import.meta.env.DEV && !API_BASE_URL) {
  throw new Error('VITE_API_BASE_URL must be configured for production builds.');
}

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

export const getProducts = async (filters: ProductFilters): Promise<ProductListResponse> => {
  const response = await apiClient.get<ProductListResponse>('/api/products', { params: filters });
  return response.data;
};

export const createProduct = async (product: ProductCreatePayload): Promise<Product> => {
  const response = await apiClient.post<Product>('/api/products', product);
  return response.data;
};

export const updateProduct = async (productId: number, product: ProductUpdatePayload): Promise<Product> => {
  const response = await apiClient.patch<Product>(`/api/products/${productId}`, product);
  return response.data;
};

export const deleteProduct = async (productId: number): Promise<void> => {
  await apiClient.delete(`/api/products/${productId}`);
};

export const createCustomer = async (customer: CustomerCreatePayload): Promise<Customer> => {
  const response = await apiClient.post<Customer>('/api/customers', customer);
  return response.data;
};

export const getCustomer = async (customerId: number): Promise<Customer> => {
  const response = await apiClient.get<Customer>(`/api/customers/${customerId}`);
  return response.data;
};

export const updateCustomer = async (customerId: number, changes: Partial<CustomerCreatePayload>): Promise<Customer> => {
  const response = await apiClient.patch<Customer>(`/api/customers/${customerId}`, changes);
  return response.data;
};

export const getCustomerOrders = async (customerId: number): Promise<CustomerOrderHistory> => {
  const response = await apiClient.get<CustomerOrderHistory>(`/api/customers/${customerId}/orders`);
  return response.data;
};

export interface OrderFilters {
  page: number;
  page_size: number;
  status?: string;
  customer_id?: number;
  start_date?: string;
  end_date?: string;
}

export const getOrders = async (filters: OrderFilters): Promise<OrderListResponse> => {
  const response = await apiClient.get<OrderListResponse>('/api/orders', { params: filters });
  return response.data;
};

export const getOrder = async (orderId: number): Promise<OrderDetail> => {
  const response = await apiClient.get<OrderDetail>(`/api/orders/${orderId}`);
  return response.data;
};

export const createOrder = async (order: OrderCreatePayload): Promise<OrderCreateResponse> => {
  const response = await apiClient.post<OrderCreateResponse>('/api/orders', order);
  return response.data;
};

export const createStockReceipt = async (productId: number, quantity: number): Promise<StockReceiptResponse> => {
  const response = await apiClient.post<StockReceiptResponse>('/api/stock/receipts', {
    product_id: productId,
    quantity,
  });
  return response.data;
};

export const createStockAdjustment = async (
  productId: number,
  adjustmentType: 'ADJUST_IN' | 'ADJUST_OUT',
  quantity: number,
): Promise<StockAdjustmentResponse> => {
  const response = await apiClient.post<StockAdjustmentResponse>('/api/stock/adjustments', {
    product_id: productId,
    adjustment_type: adjustmentType,
    quantity,
  });
  return response.data;
};

export interface StockMovementFilters {
  page: number;
  page_size: number;
  product_id?: number;
  start_date?: string;
  end_date?: string;
  movement_type?: string;
  reference_code?: string;
}

export const getStockMovements = async (
  filters: StockMovementFilters,
): Promise<StockMovementListResponse> => {
  const response = await apiClient.get<StockMovementListResponse>('/api/stock/movements', {
    params: filters,
  });
  return response.data;
};

export const getRevenueReport = async (startDate: string, endDate: string): Promise<RevenueReportResponse> => {
  const response = await apiClient.get<RevenueReportResponse>('/api/reports/revenue', {
    params: { start_date: startDate, end_date: endDate },
  });
  return response.data;
};

export const getTopCustomersReport = async (
  minTotalVnd: string,
  page: number,
  pageSize: number,
): Promise<TopCustomersReportResponse> => {
  const response = await apiClient.get<TopCustomersReportResponse>('/api/reports/top-customers', {
    params: { min_total_vnd: minTotalVnd, page, page_size: pageSize },
  });
  return response.data;
};

export default apiClient;
