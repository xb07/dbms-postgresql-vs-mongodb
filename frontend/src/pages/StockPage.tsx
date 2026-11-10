import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDownCircle, ArrowUpDown, CalendarDays, ChevronLeft, ChevronRight, LoaderCircle, Search, Warehouse } from 'lucide-react';
import { createStockAdjustment, createStockReceipt, getStockMovements } from '../services/api';
import type { ApiError, StockAdjustmentResponse, StockMovementListResponse, StockReceiptResponse } from '../types/api';

interface MovementFilters {
  productId: string;
  startDate: string;
  endDate: string;
  movementType: string;
  referenceCode: string;
}

const movementLabels: Record<string, string> = {
  RECEIPT: 'Nhập hàng', ADJUST_IN: 'Điều chỉnh tăng', ADJUST_OUT: 'Điều chỉnh giảm',
};

const formatDateTime = (value: string): string => new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
}).format(new Date(value));

export default function StockPage(): React.JSX.Element {
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<StockReceiptResponse | null>(null);
  const [adjustmentProductId, setAdjustmentProductId] = useState('');
  const [adjustmentQuantity, setAdjustmentQuantity] = useState('');
  const [adjustmentType, setAdjustmentType] = useState<'ADJUST_IN' | 'ADJUST_OUT'>('ADJUST_IN');
  const [adjustmentLoading, setAdjustmentLoading] = useState(false);
  const [adjustmentError, setAdjustmentError] = useState('');
  const [adjustmentSuccess, setAdjustmentSuccess] = useState<StockAdjustmentResponse | null>(null);
  const [movementDraft, setMovementDraft] = useState<MovementFilters>({
    productId: '', startDate: '', endDate: '', movementType: '', referenceCode: '',
  });
  const [movementFilters, setMovementFilters] = useState<MovementFilters>({
    productId: '', startDate: '', endDate: '', movementType: '', referenceCode: '',
  });
  const [movementPage, setMovementPage] = useState(1);
  const [movementRefresh, setMovementRefresh] = useState(0);
  const [movementData, setMovementData] = useState<StockMovementListResponse | null>(null);
  const [movementLoading, setMovementLoading] = useState(true);
  const [movementError, setMovementError] = useState('');

  const loadMovements = useCallback(async () => {
    setMovementLoading(true);
    setMovementError('');
    try {
      const result = await getStockMovements({
        page: movementPage,
        page_size: 20,
        ...(movementFilters.productId ? { product_id: Number(movementFilters.productId) } : {}),
        ...(movementFilters.startDate ? { start_date: movementFilters.startDate } : {}),
        ...(movementFilters.endDate ? { end_date: movementFilters.endDate } : {}),
        ...(movementFilters.movementType ? { movement_type: movementFilters.movementType } : {}),
        ...(movementFilters.referenceCode ? { reference_code: movementFilters.referenceCode } : {}),
      });
      setMovementData(result);
    } catch (caught) {
      setMovementError((caught as ApiError).message || 'Không tải được lịch sử biến động kho.');
    } finally {
      setMovementLoading(false);
    }
  }, [movementPage, movementFilters, movementRefresh]);

  useEffect(() => { void loadMovements(); }, [loadMovements]);

  const applyMovementFilters = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMovementPage(1);
    setMovementFilters({ ...movementDraft });
    setMovementRefresh((value) => value + 1);
  };

  const submitReceipt = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSuccess(null);
    setLoading(true);
    try {
      const result = await createStockReceipt(Number(productId), Number(quantity));
      setSuccess(result);
      setQuantity('');
      setMovementPage(1);
      setMovementRefresh((value) => value + 1);
    } catch (caught) {
      const apiError = caught as ApiError;
      if (apiError.status === 404) setError('Không tìm thấy sản phẩm với mã này.');
      else if (apiError.status === 422) setError(apiError.message || 'Mã sản phẩm hoặc số lượng không hợp lệ.');
      else setError(apiError.message || 'Không thể nhập kho lúc này. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const submitAdjustment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAdjustmentError('');
    setAdjustmentSuccess(null);
    setAdjustmentLoading(true);
    try {
      const result = await createStockAdjustment(
        Number(adjustmentProductId), adjustmentType, Number(adjustmentQuantity),
      );
      setAdjustmentSuccess(result);
      setAdjustmentQuantity('');
      setMovementPage(1);
      setMovementRefresh((value) => value + 1);
    } catch (caught) {
      const apiError = caught as ApiError;
      if (apiError.status === 404) setAdjustmentError('Không tìm thấy sản phẩm với mã này.');
      else if (apiError.status === 409 || apiError.status === 422) {
        setAdjustmentError(apiError.message.includes('negative')
          ? 'Không thể xuất nhiều hơn số lượng tồn kho hiện có.'
          : apiError.message || 'Loại điều chỉnh hoặc số lượng không hợp lệ.');
      } else setAdjustmentError(apiError.message || 'Không thể điều chỉnh tồn kho lúc này. Vui lòng thử lại.');
    } finally {
      setAdjustmentLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="pb-4 border-b border-slate-200">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Warehouse className="w-7 h-7 text-indigo-600" /> Kho hàng
        </h1>
        <p className="text-sm text-slate-500 mt-1">Nhập hàng và ghi nhận giao dịch RECEIPT trong cùng một thao tác.</p>
      </header>

      <section className="max-w-2xl rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <ArrowDownCircle className="h-6 w-6" />
          </div>
          <div><h2 className="font-semibold text-slate-800">Nhập hàng</h2><p className="text-sm text-slate-500">Nhập mã sản phẩm và số lượng cần bổ sung.</p></div>
        </div>

        <form onSubmit={submitReceipt} className="space-y-4">
          <label className="block text-sm font-medium text-slate-700">Mã sản phẩm
            <input
              type="number" min="1" max="2147483647" step="1" required
              value={productId} onChange={(event) => setProductId(event.target.value)}
              placeholder="Nhập product_id"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">Số lượng nhập
            <input
              type="number" min="1" max="2147483647" step="1" required
              value={quantity} onChange={(event) => setQuantity(event.target.value)}
              placeholder="Nhập số lượng nguyên dương"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
          </label>

          {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          {success && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <p className="font-semibold">Đã nhập {success.quantity.toLocaleString('vi-VN')} sản phẩm.</p>
            <p className="mt-1">{success.name} · {success.sku} · Tồn kho: {success.stock_before.toLocaleString('vi-VN')} → <strong>{success.stock_after.toLocaleString('vi-VN')}</strong></p>
            <p className="mt-1 text-xs text-emerald-700">Mã phiếu: {success.reference_code} · Movement #{success.movement_id}</p>
          </div>}

          <button type="submit" disabled={loading} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60 sm:w-auto">
            {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ArrowDownCircle className="h-4 w-4" />}
            {loading ? 'Đang xử lý…' : 'Xác nhận nhập kho'}
          </button>
        </form>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Lịch sử biến động kho</h2>
          <p className="mt-1 text-sm text-slate-500">Tra cứu phiếu nhập và các lần điều chỉnh tồn kho.</p>
        </div>
        <form onSubmit={applyMovementFilters} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
          <label className="text-xs font-medium text-slate-600">Mã sản phẩm
            <input type="number" min="1" max="2147483647" step="1" value={movementDraft.productId}
              onChange={(event) => setMovementDraft((value) => ({ ...value, productId: event.target.value }))}
              placeholder="product_id" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-medium text-slate-600">Từ ngày
            <input type="date" value={movementDraft.startDate}
              onChange={(event) => setMovementDraft((value) => ({ ...value, startDate: event.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-medium text-slate-600">Đến ngày (bao gồm)
            <input type="date" value={movementDraft.endDate}
              onChange={(event) => setMovementDraft((value) => ({ ...value, endDate: event.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-medium text-slate-600">Loại biến động
            <select value={movementDraft.movementType}
              onChange={(event) => setMovementDraft((value) => ({ ...value, movementType: event.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
              <option value="">Tất cả</option><option value="RECEIPT">Nhập hàng</option><option value="ADJUST_IN">Điều chỉnh tăng</option><option value="ADJUST_OUT">Điều chỉnh giảm</option>
            </select>
          </label>
          <label className="text-xs font-medium text-slate-600">Mã tham chiếu
            <input type="text" value={movementDraft.referenceCode}
              onChange={(event) => setMovementDraft((value) => ({ ...value, referenceCode: event.target.value }))}
              placeholder="Nhập mã đầy đủ" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </label>
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"><Search className="h-4 w-4" /> Lọc lịch sử</button>
        </form>

        {movementError && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{movementError}<button onClick={() => setMovementRefresh((value) => value + 1)} className="ml-3 underline">Thử lại</button></div>}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          {movementLoading ? <div className="p-10 text-center text-slate-500"><LoaderCircle className="mx-auto mb-2 h-6 w-6 animate-spin" />Đang tải lịch sử…</div>
            : !movementError && movementData?.items.length === 0 ? <div className="p-10 text-center text-slate-500"><CalendarDays className="mx-auto mb-2 h-7 w-7 text-slate-400" /><p className="font-medium text-slate-700">Chưa có biến động phù hợp</p><p className="mt-1 text-sm">Thử thay đổi bộ lọc để xem kết quả.</p></div>
              : !movementError && movementData && <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Thời gian</th><th className="px-4 py-3">Sản phẩm</th><th className="px-4 py-3">Loại</th><th className="px-4 py-3 text-right">SL</th><th className="px-4 py-3 text-right">Tồn trước → sau</th><th className="px-4 py-3">Mã tham chiếu</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">{movementData.items.map((movement) => <tr key={movement.movement_id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDateTime(movement.occurred_at)}</td>
                      <td className="px-4 py-3"><div className="font-medium text-slate-800">{movement.name}</div><div className="text-xs text-slate-500">{movement.sku} · ID {movement.product_id}</div></td>
                      <td className="px-4 py-3"><span className="whitespace-nowrap rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">{movementLabels[movement.movement_type]}</span></td>
                      <td className="px-4 py-3 text-right">{movement.quantity.toLocaleString('vi-VN')}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-slate-700">{movement.stock_before.toLocaleString('vi-VN')} → {movement.stock_after.toLocaleString('vi-VN')}</td>
                      <td className="px-4 py-3"><div className="font-mono text-xs text-slate-700">{movement.reference_code}</div><div className="text-xs text-slate-400">#{movement.movement_id}</div></td>
                    </tr>)}</tbody>
                  </table>
                </div>
                <footer className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-slate-500">{movementData.pagination.total_items.toLocaleString('vi-VN')} biến động · Trang {movementPage} / {Math.max(1, movementData.pagination.total_pages)}</p>
                  <div className="flex gap-2"><button disabled={movementPage <= 1} onClick={() => setMovementPage((page) => page - 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40"><ChevronLeft className="h-4 w-4" /> Trước</button><button disabled={movementPage >= movementData.pagination.total_pages} onClick={() => setMovementPage((page) => page + 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">Sau <ChevronRight className="h-4 w-4" /></button></div>
                </footer>
              </>}
        </div>
      </section>

      <section className="max-w-2xl rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><ArrowUpDown className="h-6 w-6" /></div>
          <div><h2 className="font-semibold text-slate-800">Điều chỉnh tồn kho</h2><p className="text-sm text-slate-500">Chọn tăng hoặc giảm tồn và nhập số lượng.</p></div>
        </div>
        <form onSubmit={submitAdjustment} className="space-y-4">
          <label className="block text-sm font-medium text-slate-700">Mã sản phẩm
            <input type="number" min="1" max="2147483647" step="1" required value={adjustmentProductId}
              onChange={(event) => setAdjustmentProductId(event.target.value)} placeholder="Nhập product_id"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" />
          </label>
          <label className="block text-sm font-medium text-slate-700">Loại điều chỉnh
            <select value={adjustmentType} onChange={(event) => setAdjustmentType(event.target.value as 'ADJUST_IN' | 'ADJUST_OUT')}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100">
              <option value="ADJUST_IN">Tăng tồn (ADJUST_IN)</option>
              <option value="ADJUST_OUT">Giảm tồn (ADJUST_OUT)</option>
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">Số lượng
            <input type="number" min="1" max="2147483647" step="1" required value={adjustmentQuantity}
              onChange={(event) => setAdjustmentQuantity(event.target.value)} placeholder="Nhập số nguyên dương"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" />
          </label>
          {adjustmentError && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{adjustmentError}</div>}
          {adjustmentSuccess && <div role="status" className="rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
            <p className="font-semibold">{adjustmentSuccess.adjustment_type === 'ADJUST_IN' ? 'Đã tăng tồn kho' : 'Đã giảm tồn kho'}: {adjustmentSuccess.name} · {adjustmentSuccess.sku}</p>
            <p className="mt-1">Số lượng {adjustmentSuccess.quantity.toLocaleString('vi-VN')} · Tồn: {adjustmentSuccess.stock_before.toLocaleString('vi-VN')} → <strong>{adjustmentSuccess.stock_after.toLocaleString('vi-VN')}</strong></p>
            <p className="mt-1 text-xs text-indigo-700">Mã phiếu: {adjustmentSuccess.reference_code} · Movement #{adjustmentSuccess.movement_id}</p>
          </div>}
          <button type="submit" disabled={adjustmentLoading} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60 sm:w-auto">
            {adjustmentLoading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ArrowUpDown className="h-4 w-4" />}
            {adjustmentLoading ? 'Đang xử lý…' : 'Xác nhận điều chỉnh'}
          </button>
        </form>
      </section>
    </div>
  );
}
