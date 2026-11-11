import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  ClipboardList,
  Package,
  RefreshCw,
  ShoppingCart,
  Users,
  Warehouse,
} from 'lucide-react';
import { getOrders, getProducts } from '../services/api';
import type { ApiError, OrderListResponse } from '../types/api';

interface OverviewData {
  productCount: number;
  orderCount: number;
  completedCount: number;
  pendingCount: number;
  cancelledCount: number;
  recentOrders: OrderListResponse['items'];
}

const formatMoney = (amount: number | string): string =>
  `${new Intl.NumberFormat('vi-VN').format(BigInt(amount))} ₫`;

const formatDateTime = (value: string): string => new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'medium',
  timeStyle: 'short',
}).format(new Date(value));

const statusLabels: Record<string, string> = {
  COMPLETED: 'Hoàn tất',
  PENDING: 'Đang chờ',
  CANCELLED: 'Đã hủy',
};

export default function OverviewPage(): React.JSX.Element {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadOverview = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const [products, allOrders, completedOrders, pendingOrders, cancelledOrders] = await Promise.all([
        getProducts({ page: 1, page_size: 1 }),
        getOrders({ page: 1, page_size: 5 }),
        getOrders({ page: 1, page_size: 1, status: 'COMPLETED' }),
        getOrders({ page: 1, page_size: 1, status: 'PENDING' }),
        getOrders({ page: 1, page_size: 1, status: 'CANCELLED' }),
      ]);
      setData({
        productCount: products.pagination.total_items,
        orderCount: allOrders.pagination.total_items,
        completedCount: completedOrders.pagination.total_items,
        pendingCount: pendingOrders.pagination.total_items,
        cancelledCount: cancelledOrders.pagination.total_items,
        recentOrders: allOrders.items,
      });
    } catch (err) {
      const apiError = err as ApiError;
      setError(apiError.message || 'Không thể tải dữ liệu tổng quan.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview, refreshKey]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Tổng quan bán hàng và tồn kho</h1>
          <p className="mt-1 text-sm text-slate-500">Theo dõi danh mục sản phẩm và tình hình đơn hàng.</p>
        </div>
        <button
          type="button"
          onClick={() => setRefreshKey((value) => value + 1)}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </header>

      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Không tải được dữ liệu tổng quan</p>
            <p className="mt-1 text-sm">{error}</p>
          </div>
        </div>
      )}

      <section aria-label="Thống kê hiện tại" className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>Sản phẩm trong danh mục</span>
            <Package className="h-5 w-5 text-indigo-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-800">
            {loading ? '—' : data?.productCount.toLocaleString('vi-VN') ?? '—'}
          </p>
          <p className="mt-1 text-xs text-slate-400">Tổng số hiện có theo dữ liệu API.</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>Tổng số đơn hàng</span>
            <ShoppingCart className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-800">
            {loading ? '—' : data?.orderCount.toLocaleString('vi-VN') ?? '—'}
          </p>
          <p className="mt-1 text-xs text-slate-400">Tổng số hiện có theo dữ liệu API.</p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)]">
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-800">Đơn hàng gần đây</h2>
              <p className="mt-0.5 text-xs text-slate-500">Các đơn mới nhất theo thời gian tạo.</p>
            </div>
            <Link to="/orders" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700">
              Xem đơn hàng <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {loading ? (
            <p className="p-6 text-sm text-slate-500">Đang tải đơn hàng…</p>
          ) : error ? (
            <p className="p-6 text-sm text-slate-500">Dữ liệu đơn hàng hiện chưa khả dụng.</p>
          ) : data?.recentOrders.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Mã đơn</th>
                    <th className="px-5 py-3">Khách hàng</th>
                    <th className="px-5 py-3">Trạng thái</th>
                    <th className="px-5 py-3 text-right">Tổng tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentOrders.map((order) => (
                    <tr key={order.order_id}>
                      <td className="whitespace-nowrap px-5 py-3">
                        <Link to="/orders" className="font-medium text-indigo-600 hover:text-indigo-700">#{order.order_id}</Link>
                        <div className="mt-0.5 text-xs text-slate-500">{formatDateTime(order.ordered_at)}</div>
                      </td>
                      <td className="px-5 py-3 text-slate-700">{order.customer.full_name}</td>
                      <td className="px-5 py-3">
                        <span className={`rounded-full px-2 py-1 text-xs font-medium ${
                          order.status === 'COMPLETED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : order.status === 'CANCELLED'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                        }`}>
                          {statusLabels[order.status] ?? order.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right font-medium text-slate-700">{formatMoney(order.total_vnd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="p-6 text-sm text-slate-500">Chưa có đơn hàng.</p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-indigo-600" />
            <h2 className="font-semibold text-slate-800">Trạng thái đơn hàng</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">Số lượng theo trạng thái hiện tại.</p>
          <dl className="mt-5 space-y-4">
            {[
              { label: 'Hoàn tất', count: data?.completedCount, color: 'bg-emerald-500' },
              { label: 'Đang chờ', count: data?.pendingCount, color: 'bg-amber-500' },
              { label: 'Đã hủy', count: data?.cancelledCount, color: 'bg-rose-500' },
            ].map((status) => (
              <div key={status.label} className="flex items-center justify-between">
                <dt className="flex items-center gap-2 text-sm text-slate-600">
                  <span className={`h-2 w-2 rounded-full ${status.color}`} />{status.label}
                </dt>
                <dd className="text-sm font-semibold text-slate-800">
                  {loading ? '—' : status.count?.toLocaleString('vi-VN') ?? '—'}
                </dd>
              </div>
            ))}
          </dl>
          <Link to="/reports" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100">
            <BarChart3 className="h-4 w-4" /> Xem báo cáo
          </Link>
        </section>
      </div>

      <section aria-label="Truy cập nhanh" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Quản lý sản phẩm', to: '/products', icon: Package },
          { label: 'Hồ sơ khách hàng', to: '/customers', icon: Users },
          { label: 'Tra cứu đơn hàng', to: '/orders', icon: ShoppingCart },
          { label: 'Nghiệp vụ kho', to: '/stock', icon: Warehouse },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.to} to={item.to} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-sm font-medium text-slate-700 shadow-xs transition hover:border-indigo-200 hover:text-indigo-700">
              <span className="flex items-center gap-3"><Icon className="h-5 w-5 text-indigo-600" />{item.label}</span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>
          );
        })}
      </section>
    </div>
  );
}
