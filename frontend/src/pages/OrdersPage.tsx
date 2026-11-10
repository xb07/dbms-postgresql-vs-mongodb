import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Eye, LoaderCircle, PackageSearch, Plus, Search, ShoppingCart, Trash2, UserRound, X } from 'lucide-react';
import { createOrder, getCustomer, getOrder, getOrders, getProducts } from '../services/api';
import type { ApiError, Customer, OrderCreateResponse, OrderDetail, OrderListResponse, Product, ProductListResponse } from '../types/api';

const money = (amount: number | string | bigint): string => new Intl.NumberFormat('vi-VN').format(
  typeof amount === 'bigint' ? amount : BigInt(amount),
) + ' ₫';
const dateTime = (value: string): string => new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
}).format(new Date(value));

const statusLabels: Record<string, string> = {
  COMPLETED: 'Hoàn tất', PENDING: 'Đang chờ', CANCELLED: 'Đã hủy',
};

interface SelectedItem {
  product: Product;
  quantity: number;
}

interface CreatedOrderView {
  response: OrderCreateResponse;
  products: Map<number, Product>;
}

function orderError(caught: unknown): string {
  const error = caught as ApiError;
  const detail = (error?.raw as { response?: { data?: { detail?: unknown } } } | undefined)?.response?.data?.detail;
  if (error?.status === 404) return 'Không tìm thấy khách hàng hoặc sản phẩm. Hãy tải lại thông tin rồi thử lại.';
  if ((error?.status === 409 || error?.status === 422) && typeof detail === 'string') {
    const insufficient = detail.match(/Insufficient stock for product (\d+)/i);
    if (insufficient) return `Không đủ tồn kho cho sản phẩm #${insufficient[1]}. Số tồn trên màn hình chỉ mang tính tham khảo; hãy kiểm tra lại trước khi gửi.`;
    return detail;
  }
  if (error?.status === 422) return 'Dữ liệu đơn hàng không hợp lệ. Kiểm tra mã khách, sản phẩm và số lượng.';
  return typeof error?.message === 'string' && error.message ? error.message : 'Không thể tạo đơn hàng do lỗi máy chủ hoặc kết nối.';
}

function positiveCustomerId(value: string): number | null {
  if (!/^[1-9][0-9]*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id <= 2_147_483_647 ? id : null;
}

export default function OrdersPage(): React.JSX.Element {
  const [customerLookupId, setCustomerLookupId] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerLookupLoading, setCustomerLookupLoading] = useState(false);
  const [customerLookupError, setCustomerLookupError] = useState('');
  const [productKeyword, setProductKeyword] = useState('');
  const [searchedProductKeyword, setSearchedProductKeyword] = useState('');
  const [productResults, setProductResults] = useState<ProductListResponse | null>(null);
  const [productSearchLoading, setProductSearchLoading] = useState(false);
  const [productSearchError, setProductSearchError] = useState('');
  const [productRefresh, setProductRefresh] = useState(0);
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([]);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [createOrderError, setCreateOrderError] = useState('');
  const [createdOrder, setCreatedOrder] = useState<CreatedOrderView | null>(null);
  const [status, setStatus] = useState('');
  const [customerIdInput, setCustomerIdInput] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [applied, setApplied] = useState({ status: '', customerId: '', startDate: '', endDate: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState<OrderListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getOrders({
        page, page_size: 20,
        ...(applied.status ? { status: applied.status } : {}),
        ...(applied.customerId ? { customer_id: Number(applied.customerId) } : {}),
        ...(applied.startDate ? { start_date: applied.startDate } : {}),
        ...(applied.endDate ? { end_date: applied.endDate } : {}),
      });
      setData(result);
    } catch (caught) {
      setError((caught as ApiError).message || 'Không tải được danh sách đơn hàng.');
    } finally {
      setLoading(false);
    }
  }, [page, applied]);

  useEffect(() => { void loadOrders(); }, [loadOrders]);

  useEffect(() => {
    if (!searchedProductKeyword) {
      setProductResults(null);
      setProductSearchError('');
      return;
    }
    let active = true;
    setProductSearchLoading(true);
    setProductSearchError('');
    getProducts({ page: 1, page_size: 20, keyword: searchedProductKeyword })
      .then((result) => { if (active) setProductResults(result); })
      .catch((caught: unknown) => {
        if (active) setProductSearchError((caught as ApiError).message || 'Không tìm được sản phẩm.');
      })
      .finally(() => { if (active) setProductSearchLoading(false); });
    return () => { active = false; };
  }, [searchedProductKeyword, productRefresh]);

  const lookupCustomer = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (customerLookupLoading) return;
    setSelectedCustomer(null);
    setCustomerLookupError('');
    setCreateOrderError('');
    const customerId = positiveCustomerId(customerLookupId);
    if (customerId === null) {
      setCustomerLookupError('Mã khách hàng phải là số nguyên dương hợp lệ.');
      return;
    }
    setCustomerLookupLoading(true);
    try {
      setSelectedCustomer(await getCustomer(customerId));
    } catch (caught) {
      const error = caught as ApiError;
      setCustomerLookupError(error.status === 404
        ? 'Không tìm thấy khách hàng với mã này.'
        : error.message || 'Không tải được thông tin khách hàng.');
    } finally {
      setCustomerLookupLoading(false);
    }
  };

  const addProduct = (product: Product) => {
    if (BigInt(product.price_vnd) < 0n) {
      setProductSearchError('Giá sản phẩm không hợp lệ; không thể hiển thị preview chính xác.');
      return;
    }
    setCreateOrderError('');
    setCreatedOrder(null);
    setSelectedItems((current) => {
      const existing = current.find((item) => item.product.product_id === product.product_id);
      if (existing) return current.map((item) => item.product.product_id === product.product_id
        ? { ...item, quantity: item.quantity + 1 }
        : item);
      return [...current, { product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: number, quantity: number) => {
    setSelectedItems((current) => current.map((item) => item.product.product_id === productId
      ? { ...item, quantity }
      : item));
    setCreateOrderError('');
    setCreatedOrder(null);
  };

  const removeProduct = (productId: number) => {
    setSelectedItems((current) => current.filter((item) => item.product.product_id !== productId));
    setCreatedOrder(null);
  };

  const submitOrder = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (creatingOrder) return;
    setCreateOrderError('');
    if (!selectedCustomer) {
      setCreateOrderError('Hãy tải và xác nhận một khách hàng trước khi tạo đơn.');
      return;
    }
    if (selectedItems.length === 0) {
      setCreateOrderError('Hãy thêm ít nhất một sản phẩm vào đơn.');
      return;
    }
    const invalidItem = selectedItems.find((item) => !Number.isInteger(item.quantity)
      || item.quantity <= 0 || item.quantity > 2_147_483_647);
    if (invalidItem) {
      setCreateOrderError(`Số lượng của ${invalidItem.product.name} phải là số nguyên dương hợp lệ.`);
      return;
    }
    setCreatingOrder(true);
    try {
      const response = await createOrder({
        customer_id: selectedCustomer.customer_id,
        items: selectedItems.map(({ product, quantity }) => ({ product_id: product.product_id, quantity })),
      });
      setCreatedOrder({
        response,
        products: new Map(selectedItems.map(({ product }) => [product.product_id, product])),
      });
      setSelectedItems([]);
      setSelectedCustomer(null);
      setCustomerLookupId('');
      void loadOrders();
      setProductRefresh((value) => value + 1);
    } catch (caught) {
      setCreateOrderError(orderError(caught));
    } finally {
      setCreatingOrder(false);
    }
  };

  const previewIsSafe = selectedItems.every((item) => Number.isInteger(item.quantity) && item.quantity > 0);
  const previewTotal = previewIsSafe
    ? selectedItems.reduce((total, item) => total + BigInt(item.product.price_vnd) * BigInt(item.quantity), 0n)
    : null;

  const showDetail = async (orderId: number) => {
    setSelectedOrderId(orderId);
    setDetail(null);
    setDetailError('');
    setDetailLoading(true);
    try {
      setDetail(await getOrder(orderId));
    } catch (caught) {
      setDetailError((caught as ApiError).message || 'Không tải được chi tiết đơn hàng.');
    } finally {
      setDetailLoading(false);
    }
  };

  const applyFilters = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setApplied({ status, customerId: customerIdInput, startDate, endDate });
  };

  const pagination = data?.pagination;

  return (
    <div className="space-y-6">
      <header className="pb-4 border-b border-slate-200">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <ShoppingCart className="w-7 h-7 text-indigo-600" /> Tra cứu đơn hàng
        </h1>
        <p className="text-sm text-slate-500 mt-1">Lọc đơn hàng và xem thông tin khách hàng, sản phẩm cùng giá tại thời điểm mua.</p>
      </header>

      <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-800"><ShoppingCart className="h-5 w-5 text-indigo-600" />Lập đơn bán hàng</h2>
          <p className="mt-1 text-sm text-slate-500">Giá và tồn kho hiển thị chỉ để tham khảo. Máy chủ kiểm tra tồn, lấy giá hiện tại và tính lại toàn bộ đơn khi gửi.</p>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700"><UserRound className="h-4 w-4" />Khách hàng</h3>
            <form onSubmit={lookupCustomer} className="flex gap-2">
              <input aria-label="Mã khách hàng cho đơn mới" inputMode="numeric" pattern="[0-9]+" disabled={customerLookupLoading || creatingOrder} value={customerLookupId} onChange={(event) => { setCustomerLookupId(event.target.value); setSelectedCustomer(null); setCustomerLookupError(''); setCreatedOrder(null); }} placeholder="Nhập customer_id" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100" />
              <button type="submit" disabled={customerLookupLoading || creatingOrder} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 disabled:opacity-50">{customerLookupLoading && <LoaderCircle className="h-4 w-4 animate-spin" />}{customerLookupLoading ? 'Đang kiểm tra…' : 'Xác nhận'}</button>
            </form>
            {customerLookupError && <p role="alert" className="flex items-start gap-2 text-sm text-red-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{customerLookupError}</p>}
            {selectedCustomer && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900"><div className="font-semibold">{selectedCustomer.full_name} · #{selectedCustomer.customer_id}</div><div>{selectedCustomer.email} · {selectedCustomer.phone} · {selectedCustomer.city}</div></div>}
          </div>

          <div className="space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700"><PackageSearch className="h-4 w-4" />Thêm sản phẩm</h3>
            <form onSubmit={(event) => { event.preventDefault(); setSearchedProductKeyword(productKeyword.trim()); setProductRefresh((value) => value + 1); }} className="flex gap-2">
              <input aria-label="Tìm sản phẩm theo SKU hoặc tên" value={productKeyword} onChange={(event) => setProductKeyword(event.target.value)} maxLength={255} placeholder="Tìm theo SKU hoặc tên" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <button type="submit" disabled={productSearchLoading || !productKeyword.trim()} className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">{productSearchLoading && <LoaderCircle className="h-4 w-4 animate-spin" />}Tìm</button>
            </form>
            {productSearchError && <p role="alert" className="flex items-start gap-2 text-sm text-red-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{productSearchError}</p>}
            {productSearchLoading && <div className="py-3 text-center text-sm text-slate-500"><LoaderCircle className="mr-2 inline h-4 w-4 animate-spin" />Đang tìm sản phẩm…</div>}
            {!productSearchLoading && productResults?.items.length === 0 && <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">Không tìm thấy sản phẩm phù hợp.</p>}
            {!productSearchLoading && productResults && productResults.items.length > 0 && <div className="max-h-56 space-y-2 overflow-y-auto">{productResults.items.map((product) => <div key={product.product_id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"><div className="min-w-0"><div className="truncate text-sm font-medium text-slate-800">{product.name}</div><div className="text-xs text-slate-500">{product.sku} · {money(product.price_vnd)} · Tồn tham khảo: {product.stock_qty}</div></div><button type="button" disabled={creatingOrder} onClick={() => addProduct(product)} aria-label={`Thêm ${product.name}`} className="inline-flex shrink-0 items-center gap-1 rounded-md bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"><Plus className="h-3.5 w-3.5" />Thêm</button></div>)}</div>}
          </div>
        </div>

        <form onSubmit={submitOrder} className="space-y-4 border-t border-slate-100 pt-4">
          <h3 className="text-sm font-semibold text-slate-700">Mặt hàng trong đơn ({selectedItems.length})</h3>
          {selectedItems.length === 0 ? <p className="rounded-lg border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500">Chưa có sản phẩm. Tìm và thêm sản phẩm để bắt đầu.</p> : <div className="overflow-x-auto rounded-lg border border-slate-200"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-2">Sản phẩm</th><th className="px-3 py-2 text-right">Đơn giá tham khảo</th><th className="px-3 py-2 text-right">Số lượng</th><th className="px-3 py-2 text-right">Tồn tham khảo</th><th className="px-3 py-2" /></tr></thead><tbody className="divide-y divide-slate-100">{selectedItems.map(({ product, quantity }) => <tr key={product.product_id}><td className="px-3 py-3"><div className="font-medium text-slate-800">{product.name}</div><div className="text-xs text-slate-500">{product.sku} · #{product.product_id}</div></td><td className="whitespace-nowrap px-3 py-3 text-right">{money(product.price_vnd)}</td><td className="px-3 py-3 text-right"><input aria-label={`Số lượng ${product.name}`} type="number" min="1" max="2147483647" step="1" disabled={creatingOrder} value={quantity} onChange={(event) => updateQuantity(product.product_id, event.target.value === '' ? 0 : Number(event.target.value))} className="w-24 rounded-md border border-slate-300 px-2 py-1.5 text-right disabled:bg-slate-100" /></td><td className="px-3 py-3 text-right"><span className={quantity > product.stock_qty ? 'font-medium text-amber-700' : 'text-slate-600'}>{product.stock_qty}</span>{quantity > product.stock_qty && <div className="text-xs text-amber-700">Có thể không đủ hàng</div>}</td><td className="px-3 py-3 text-right"><button type="button" disabled={creatingOrder} onClick={() => removeProduct(product.product_id)} aria-label={`Xóa ${product.name}`} className="rounded p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button></td></tr>)}</tbody></table></div>}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="text-sm text-slate-600">Tổng tạm tính: <strong className="text-lg text-slate-900">{previewTotal === null ? '—' : money(previewTotal)}</strong><div className="text-xs text-slate-500">Chỉ là ước tính từ giá hiện tại; máy chủ sẽ tính giá và tổng cuối cùng.</div></div><button type="submit" disabled={creatingOrder || !selectedCustomer || selectedItems.length === 0} className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">{creatingOrder && <LoaderCircle className="h-4 w-4 animate-spin" />}{creatingOrder ? 'Đang tạo đơn…' : 'Tạo đơn hàng'}</button></div>
          {createOrderError && <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{createOrderError}</div>}
        </form>

        {createdOrder && <div role="status" className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div className="flex items-start gap-2 text-emerald-900"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" /><div><div className="font-semibold">Đã tạo đơn hàng #{createdOrder.response.order_id}</div><div className="text-sm">{dateTime(createdOrder.response.ordered_at)} · {statusLabels[createdOrder.response.status] ?? createdOrder.response.status}</div></div></div><button type="button" onClick={() => void showDetail(createdOrder.response.order_id)} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 px-3 py-2 text-sm font-medium text-emerald-900 hover:bg-emerald-100"><Eye className="h-4 w-4" />Mở chi tiết đơn</button></div>
          <div className="overflow-x-auto rounded-lg border border-emerald-200 bg-white"><table className="w-full min-w-[550px] text-left text-sm"><thead className="bg-emerald-50 text-xs uppercase text-emerald-800"><tr><th className="px-3 py-2">Sản phẩm</th><th className="px-3 py-2 text-right">SL</th><th className="px-3 py-2 text-right">Đơn giá máy chủ</th><th className="px-3 py-2 text-right">Thành tiền máy chủ</th></tr></thead><tbody className="divide-y divide-emerald-100">{createdOrder.response.items.map((item) => { const product = createdOrder.products.get(item.product_id); return <tr key={item.product_id}><td className="px-3 py-2"><div className="font-medium">{product?.name ?? `Sản phẩm #${item.product_id}`}</div>{product && <div className="text-xs text-slate-500">{product.sku}</div>}</td><td className="px-3 py-2 text-right">{item.quantity}</td><td className="whitespace-nowrap px-3 py-2 text-right">{money(item.unit_price_vnd)}</td><td className="whitespace-nowrap px-3 py-2 text-right font-medium">{money(item.line_total_vnd)}</td></tr>; })}<tr className="bg-emerald-50 font-semibold"><td colSpan={3} className="px-3 py-2 text-right">Tổng cuối cùng</td><td className="whitespace-nowrap px-3 py-2 text-right">{money(createdOrder.response.total_vnd)}</td></tr></tbody></table></div>
        </div>}
      </section>

      <form onSubmit={applyFilters} className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <label className="text-xs font-medium text-slate-600">Trạng thái
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
            <option value="">Tất cả</option><option value="COMPLETED">Hoàn tất</option><option value="PENDING">Đang chờ</option><option value="CANCELLED">Đã hủy</option>
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">Mã khách hàng
          <input type="number" min="1" value={customerIdInput} onChange={(event) => setCustomerIdInput(event.target.value)} placeholder="Ví dụ: 1024" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
        </label>
        <label className="text-xs font-medium text-slate-600">Từ ngày
          <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
        </label>
        <label className="text-xs font-medium text-slate-600">Đến ngày (bao gồm)
          <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
        </label>
        <button type="submit" className="inline-flex justify-center items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"><Search className="w-4 h-4" /> Lọc đơn hàng</button>
      </form>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}<button onClick={() => void loadOrders()} className="ml-3 underline">Thử lại</button></div>}

      <section className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? <div className="p-12 text-center text-slate-500"><LoaderCircle className="mx-auto mb-2 h-6 w-6 animate-spin" />Đang tải đơn hàng…</div>
          : !error && data?.items.length === 0 ? <div className="p-12 text-center text-slate-500"><CalendarDays className="mx-auto mb-2 h-7 w-7 text-slate-400" /><p className="font-medium text-slate-700">Không tìm thấy đơn hàng</p><p className="mt-1 text-sm">Thử điều chỉnh bộ lọc để xem kết quả khác.</p></div>
            : !error && data && <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Đơn hàng</th><th className="px-5 py-3">Khách hàng</th><th className="px-5 py-3">Thời gian</th><th className="px-5 py-3">Trạng thái</th><th className="px-5 py-3 text-right">Tổng tiền</th><th className="px-5 py-3" /></tr></thead>
                  <tbody className="divide-y divide-slate-100">{data.items.map((order) => <tr key={order.order_id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-semibold text-slate-800">#{order.order_id}</td>
                    <td className="px-5 py-4"><div className="font-medium text-slate-800">{order.customer.full_name}</div><div className="text-xs text-slate-500">ID {order.customer.customer_id} · {order.customer.email}</div></td>
                    <td className="px-5 py-4 whitespace-nowrap text-slate-600">{dateTime(order.ordered_at)}</td>
                    <td className="px-5 py-4"><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">{statusLabels[order.status] ?? order.status}</span></td>
                    <td className="px-5 py-4 text-right whitespace-nowrap font-medium text-slate-800">{money(order.total_vnd)}</td>
                    <td className="px-5 py-4 text-right"><button onClick={() => void showDetail(order.order_id)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50"><Eye className="h-3.5 w-3.5" /> Chi tiết</button></td>
                  </tr>)}</tbody>
                </table>
              </div>
              <footer className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-500">{pagination?.total_items.toLocaleString('vi-VN')} đơn hàng · Trang {page} / {Math.max(1, pagination?.total_pages ?? 1)}</p>
                <div className="flex gap-2"><button disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40"><ChevronLeft className="h-4 w-4" /> Trước</button><button disabled={!pagination || page >= pagination.total_pages} onClick={() => setPage((current) => current + 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">Sau <ChevronRight className="h-4 w-4" /></button></div>
              </footer>
            </>}
      </section>

      {selectedOrderId !== null && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedOrderId(null); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="order-detail-title" className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-xl">
          <div className="flex items-start justify-between border-b border-slate-100 p-5"><div><h2 id="order-detail-title" className="text-lg font-bold text-slate-800">Chi tiết đơn hàng #{selectedOrderId}</h2><p className="mt-1 text-sm text-slate-500">Thông tin đơn, khách hàng và các mặt hàng.</p></div><button aria-label="Đóng" onClick={() => setSelectedOrderId(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button></div>
          {detailLoading ? <div className="p-12 text-center text-slate-500"><LoaderCircle className="mx-auto mb-2 h-6 w-6 animate-spin" />Đang tải chi tiết…</div>
            : detailError ? <div role="alert" className="m-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">{detailError}</div>
              : detail && <div className="space-y-5 p-5">
                <div className="grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2"><div><p className="text-xs font-medium uppercase text-slate-500">Khách hàng</p><p className="mt-1 font-semibold text-slate-800">{detail.customer.full_name} · #{detail.customer.customer_id}</p><p className="text-sm text-slate-600">{detail.customer.email}</p><p className="text-sm text-slate-600">{detail.customer.phone} · {detail.customer.city}</p></div><div><p className="text-xs font-medium uppercase text-slate-500">Đơn hàng</p><p className="mt-1 text-sm text-slate-700">{dateTime(detail.ordered_at)}</p><p className="text-sm text-slate-700">Trạng thái: {statusLabels[detail.status] ?? detail.status}</p><p className="text-sm font-semibold text-slate-800">Tổng: {money(detail.total_vnd)}</p></div></div>
                <div className="overflow-x-auto rounded-xl border border-slate-200"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Sản phẩm</th><th className="px-4 py-3 text-right">SL</th><th className="px-4 py-3 text-right">Đơn giá lúc mua</th><th className="px-4 py-3 text-right">Thành tiền</th></tr></thead><tbody className="divide-y divide-slate-100">{detail.items.map((item) => <tr key={item.product.product_id}><td className="px-4 py-3"><div className="font-medium text-slate-800">{item.product.name}</div><div className="text-xs text-slate-500">{item.product.sku} · ID {item.product.product_id}</div></td><td className="px-4 py-3 text-right">{item.quantity}</td><td className="px-4 py-3 text-right whitespace-nowrap">{money(item.unit_price_vnd)}</td><td className="px-4 py-3 text-right whitespace-nowrap font-medium">{money(item.line_total_vnd)}</td></tr>)}</tbody></table></div>
              </div>}
        </section>
      </div>}
    </div>
  );
}
