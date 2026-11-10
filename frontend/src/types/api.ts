import type { ComponentType } from 'react';

export interface ApiHealthResponse {
  status: string;
  service: string;
  version: string;
  details: string;
}

export interface ApiError {
  status: number;
  message: string;
  raw?: unknown;
}

export interface Product {
  product_id: number;
  sku: string;
  name: string;
  price_vnd: number | string;
  stock_qty: number;
  category: { category_id: number; name: string };
}

export interface ProductListResponse {
  items: Product[];
  pagination: { page: number; page_size: number; total_items: number; total_pages: number };
}

export interface ProductFilters {
  page: number;
  page_size: number;
  keyword?: string;
  category_id?: number;
  min_price?: string;
  max_price?: string;
  in_stock?: boolean;
}

export interface ProductCreatePayload {
  sku: string;
  name: string;
  price_vnd: string;
  category_id: number;
}

export interface ProductUpdatePayload {
  name: string;
  price_vnd: string;
  category_id: number;
}

export interface Customer {
  customer_id: number;
  full_name: string;
  email: string;
  phone: string;
  city: string;
  created_at: string;
}

export interface CustomerCreatePayload {
  full_name: string;
  email: string;
  phone: string;
  city: string;
}

export interface CustomerOrder {
  order_id: number;
  ordered_at: string;
  status: string;
  total_vnd: number | string;
}

export interface CustomerOrderHistory {
  customer_id: number;
  items: CustomerOrder[];
}

export interface NavItem {
  name: string;
  path: string;
  icon: ComponentType<{ className?: string }>;
}

export interface OrderCustomer {
  customer_id: number;
  full_name: string;
  email: string;
  phone: string;
  city: string;
}

export interface OrderListItem {
  order_id: number;
  ordered_at: string;
  status: 'COMPLETED' | 'PENDING' | 'CANCELLED';
  total_vnd: number | string;
  customer: OrderCustomer;
}

export interface OrderListResponse {
  items: OrderListItem[];
  pagination: { page: number; page_size: number; total_items: number; total_pages: number };
}

export interface OrderDetail {
  order_id: number;
  ordered_at: string;
  status: 'COMPLETED' | 'PENDING' | 'CANCELLED';
  total_vnd: number | string;
  customer: OrderCustomer;
  items: Array<{
    product: { product_id: number; sku: string; name: string };
    quantity: number;
    unit_price_vnd: number | string;
    line_total_vnd: number | string;
  }>;
}

export interface OrderCreatePayload {
  customer_id: number;
  items: Array<{ product_id: number; quantity: number }>;
}

export interface OrderCreateResponse {
  order_id: number;
  customer_id: number;
  ordered_at: string;
  status: string;
  total_vnd: number | string;
  items: Array<{
    product_id: number;
    quantity: number;
    unit_price_vnd: number | string;
    line_total_vnd: number | string;
  }>;
}

export interface StockReceiptResponse {
  movement_id: number;
  product_id: number;
  sku: string;
  name: string;
  quantity: number;
  stock_before: number;
  stock_after: number;
  occurred_at: string;
  reference_code: string;
}

export interface StockAdjustmentResponse {
  movement_id: number;
  product_id: number;
  sku: string;
  name: string;
  adjustment_type: 'ADJUST_IN' | 'ADJUST_OUT';
  quantity: number;
  stock_before: number;
  stock_after: number;
  occurred_at: string;
  reference_code: string;
}

export interface StockMovementItem {
  movement_id: number;
  product_id: number;
  sku: string;
  name: string;
  movement_type: 'RECEIPT' | 'ADJUST_IN' | 'ADJUST_OUT';
  quantity: number;
  stock_before: number;
  stock_after: number;
  occurred_at: string;
  reference_code: string;
}

export interface StockMovementListResponse {
  items: StockMovementItem[];
  pagination: { page: number; page_size: number; total_items: number; total_pages: number };
}

export interface RevenueReportResponse {
  items: Array<{
    report_date: string;
    revenue_vnd: number | string;
    completed_order_count: number;
  }>;
}

export interface TopCustomersReportResponse {
  items: Array<{
    customer_id: number;
    full_name: string;
    email: string;
    phone: string;
    city: string;
    total_completed_vnd: number | string;
    completed_order_count: number;
  }>;
  pagination: { page: number; page_size: number; total_items: number; total_pages: number };
}

