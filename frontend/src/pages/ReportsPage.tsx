import React, { useCallback, useEffect, useState } from 'react';
import { Award, BarChart3, ChevronLeft, ChevronRight, LoaderCircle, TrendingUp } from 'lucide-react';
import { getRevenueReport, getTopCustomersReport } from '../services/api';
import type { ApiError, RevenueReportResponse, TopCustomersReportResponse } from '../types/api';

const formatVnd = (amount: number | string): string => `${new Intl.NumberFormat('vi-VN').format(BigInt(amount))} ₫`;

export default function ReportsPage(): React.JSX.Element {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [revenueData, setRevenueData] = useState<RevenueReportResponse | null>(null);
  const [revenueLoading, setRevenueLoading] = useState(false);
  const [revenueError, setRevenueError] = useState('');

  const [thresholdInput, setThresholdInput] = useState('0');
  const [appliedThreshold, setAppliedThreshold] = useState<string | null>(null);
  const [customerPage, setCustomerPage] = useState(1);
  const [customerRefresh, setCustomerRefresh] = useState(0);
  const [customerData, setCustomerData] = useState<TopCustomersReportResponse | null>(null);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [customerError, setCustomerError] = useState('');
  const [thresholdValidationError, setThresholdValidationError] = useState('');

  const loadTopCustomers = useCallback(async () => {
    if (appliedThreshold === null) return;
    setCustomerLoading(true);
    setCustomerError('');
    try {
      setCustomerData(await getTopCustomersReport(appliedThreshold, customerPage, 10));
    } catch (caught) {
      setCustomerError((caught as ApiError).message || 'Không tải được báo cáo khách hàng.');
    } finally {
      setCustomerLoading(false);
    }
  }, [appliedThreshold, customerPage, customerRefresh]);

  useEffect(() => { void loadTopCustomers(); }, [loadTopCustomers]);

  const submitRevenue = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRevenueError('');
    setRevenueData(null);
    if (!startDate || !endDate) {
      setRevenueError('Vui lòng chọn ngày bắt đầu và ngày kết thúc.');
      return;
    }
    if (startDate > endDate) {
      setRevenueError('Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.');
      return;
    }
    setRevenueLoading(true);
    try {
      setRevenueData(await getRevenueReport(startDate, endDate));
    } catch (caught) {
      setRevenueError((caught as ApiError).message || 'Không tải được báo cáo doanh thu.');
    } finally {
      setRevenueLoading(false);
    }
  };

  const submitCustomerThreshold = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setThresholdValidationError('');
    if (!/^\d+$/.test(thresholdInput)) {
      setThresholdValidationError('Ngưỡng phải là số nguyên VND không âm.');
      return;
    }
    setCustomerPage(1);
    setAppliedThreshold(thresholdInput);
    setCustomerRefresh((value) => value + 1);
  };

  return (
    <div className="space-y-6">
      <header className="pb-4 border-b border-slate-200">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <BarChart3 className="w-7 h-7 text-indigo-600" /> Báo cáo doanh thu & khách hàng
        </h1>
        <p className="mt-1 text-sm text-slate-500">Báo cáo tổng hợp từ tổng tiền đã lưu trên đơn hàng.</p>
      </header>

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2 text-indigo-700">
          <TrendingUp className="h-5 w-5" />
          <h2 className="text-base font-semibold">Doanh thu theo ngày</h2>
        </div>
        <p className="text-sm text-slate-500">Chỉ tính đơn COMPLETED. Ngày được hiểu theo múi giờ Asia/Ho_Chi_Minh.</p>
        <form onSubmit={submitRevenue} className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="text-xs font-medium text-slate-600">Từ ngày
            <input required type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-medium text-slate-600">Đến ngày (bao gồm)
            <input required type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </label>
          <button type="submit" disabled={revenueLoading} className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60">
            {revenueLoading && <LoaderCircle className="h-4 w-4 animate-spin" />}{revenueLoading ? 'Đang tải…' : 'Xem doanh thu'}
          </button>
        </form>
        {revenueError && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{revenueError}</div>}
        {revenueLoading && <div className="py-8 text-center text-sm text-slate-500"><LoaderCircle className="mx-auto mb-2 h-5 w-5 animate-spin" />Đang tải báo cáo…</div>}
        {!revenueLoading && !revenueError && revenueData && revenueData.items.length === 0 && <p className="rounded-lg bg-slate-50 p-6 text-center text-sm text-slate-500">Không có ngày trong khoảng đã chọn.</p>}
        {!revenueLoading && !revenueError && revenueData && revenueData.items.length > 0 && <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Ngày</th><th className="px-4 py-3 text-right">Doanh thu COMPLETED</th><th className="px-4 py-3 text-right">Số đơn hoàn tất</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{revenueData.items.map((day) => <tr key={day.report_date}>
              <td className="px-4 py-3 font-medium text-slate-700">{day.report_date}</td>
              <td className="px-4 py-3 text-right font-semibold text-slate-800">{formatVnd(day.revenue_vnd)}</td>
              <td className="px-4 py-3 text-right text-slate-600">{day.completed_order_count.toLocaleString('vi-VN')}</td>
            </tr>)}</tbody>
          </table>
        </div>}
        {!revenueLoading && !revenueError && !revenueData && <p className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-400">Chọn khoảng ngày để xem doanh thu.</p>}
      </section>

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2 text-emerald-700">
          <Award className="h-5 w-5" />
          <h2 className="text-base font-semibold">Khách hàng vượt ngưỡng mua</h2>
        </div>
        <p className="text-sm text-slate-500">Chỉ tính đơn COMPLETED. Tổng mua phải lớn hơn ngưỡng (strict &gt;); khách không có đơn hoàn tất không xuất hiện.</p>
        <form onSubmit={submitCustomerThreshold} className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <label className="text-xs font-medium text-slate-600">Ngưỡng tổng mua (VND)
            <input type="number" min="0" step="1" required value={thresholdInput}
              onChange={(event) => setThresholdInput(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </label>
          <button type="submit" disabled={customerLoading} className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
            {customerLoading && <LoaderCircle className="h-4 w-4 animate-spin" />}{customerLoading ? 'Đang tải…' : 'Tìm khách hàng'}
          </button>
        </form>
        {thresholdValidationError && <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{thresholdValidationError}</div>}
        {customerError && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{customerError}<button onClick={() => setCustomerRefresh((value) => value + 1)} className="ml-2 underline">Thử lại</button></div>}
        {customerLoading && <div className="py-8 text-center text-sm text-slate-500"><LoaderCircle className="mx-auto mb-2 h-5 w-5 animate-spin" />Đang tải khách hàng…</div>}
        {!customerLoading && !customerError && customerData?.items.length === 0 && <p className="rounded-lg bg-slate-50 p-6 text-center text-sm text-slate-500">Không có khách hàng nào vượt ngưỡng đã chọn.</p>}
        {!customerLoading && !customerError && customerData && customerData.items.length > 0 && <>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Khách hàng</th><th className="px-4 py-3">Liên hệ</th><th className="px-4 py-3 text-right">Tổng mua COMPLETED</th><th className="px-4 py-3 text-right">Số đơn</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{customerData.items.map((customer) => <tr key={customer.customer_id}>
                <td className="px-4 py-3"><div className="font-medium text-slate-800">{customer.full_name}</div><div className="text-xs text-slate-500">ID {customer.customer_id} · {customer.city}</div></td>
                <td className="px-4 py-3 text-slate-600">{customer.email}<div className="text-xs text-slate-500">{customer.phone}</div></td>
                <td className="px-4 py-3 text-right font-semibold text-slate-800">{formatVnd(customer.total_completed_vnd)}</td>
                <td className="px-4 py-3 text-right text-slate-600">{customer.completed_order_count.toLocaleString('vi-VN')}</td>
              </tr>)}</tbody>
            </table>
          </div>
          <footer className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">{customerData.pagination.total_items.toLocaleString('vi-VN')} khách hàng · Trang {customerPage} / {Math.max(1, customerData.pagination.total_pages)}</p>
            <div className="flex gap-2"><button disabled={customerPage <= 1} onClick={() => setCustomerPage((page) => page - 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40"><ChevronLeft className="h-4 w-4" /> Trước</button><button disabled={customerPage >= customerData.pagination.total_pages} onClick={() => setCustomerPage((page) => page + 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">Sau <ChevronRight className="h-4 w-4" /></button></div>
          </footer>
        </>}
      </section>
    </div>
  );
}
