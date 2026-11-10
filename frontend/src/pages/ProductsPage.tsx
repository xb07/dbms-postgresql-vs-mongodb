import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, LoaderCircle, Package, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { createProduct, deleteProduct, getProducts, updateProduct } from '../services/api';
import type { ApiError, Product, ProductFilters, ProductListResponse } from '../types/api';

interface Filters {
  keyword: string;
  categoryId: string;
  minPrice: string;
  maxPrice: string;
  inStock: boolean;
}

interface ProductForm {
  sku: string;
  name: string;
  priceVnd: string;
  categoryId: string;
}

const emptyFilters: Filters = { keyword: '', categoryId: '', minPrice: '', maxPrice: '', inStock: false };
const emptyForm: ProductForm = { sku: '', name: '', priceVnd: '', categoryId: '' };
const MAX_BIGINT = 9_223_372_036_854_775_807n;

const formatVnd = (value: number | string): string => new Intl.NumberFormat('vi-VN', {
  style: 'currency', currency: 'VND', maximumFractionDigits: 0,
}).format(BigInt(value));

function errorMessage(caught: unknown, action: 'load' | 'save' | 'delete'): string {
  const error = caught as ApiError;
  const status = error?.status;
  if (status === 404) return action === 'delete'
    ? 'Không tìm thấy sản phẩm; danh sách có thể đã thay đổi.'
    : 'Không tìm thấy danh mục hoặc sản phẩm. Kiểm tra mã danh mục và thử lại.';
  if (status === 409) return action === 'delete'
    ? 'Không thể xóa sản phẩm vì sản phẩm đã được dùng trong đơn hàng hoặc có lịch sử biến động kho.'
    : 'SKU này đã tồn tại. Hãy nhập một SKU khác.';
  if (status === 422) {
    const detail = (error?.raw as { response?: { data?: { detail?: unknown } } } | undefined)?.response?.data?.detail;
    if (Array.isArray(detail)) {
      return detail.map((item) => typeof item?.msg === 'string' ? item.msg : 'Dữ liệu không hợp lệ').join(' · ');
    }
    return typeof detail === 'string' ? detail : 'Dữ liệu không hợp lệ. Kiểm tra các trường và thử lại.';
  }
  return typeof error?.message === 'string' && error.message
    ? error.message
    : action === 'load' ? 'Không tải được danh sách sản phẩm.' : 'Đã xảy ra lỗi. Vui lòng thử lại.';
}

function validateForm(form: ProductForm, editing: boolean): string | null {
  if (!editing && (!form.sku.trim() || form.sku.trim().length > 255)) return 'SKU là bắt buộc và tối đa 255 ký tự.';
  if (!form.name.trim() || form.name.trim().length > 255) return 'Tên sản phẩm là bắt buộc và tối đa 255 ký tự.';
  if (!/^[0-9]+$/.test(form.priceVnd) || BigInt(form.priceVnd) < 1n || BigInt(form.priceVnd) > MAX_BIGINT) {
    return 'Giá phải là số VND nguyên dương trong giới hạn BIGINT.';
  }
  if (!/^[0-9]+$/.test(form.categoryId) || BigInt(form.categoryId) < 1n || BigInt(form.categoryId) > 2_147_483_647n) {
    return 'Mã danh mục phải là số nguyên dương hợp lệ.';
  }
  return null;
}

export default function ProductsPage(): React.JSX.Element {
  const [filterDraft, setFilterDraft] = useState<Filters>(emptyFilters);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [data, setData] = useState<ProductListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [notice, setNotice] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setListError('');
      const query: ProductFilters = { page, page_size: 20, in_stock: filters.inStock };
      if (filters.keyword.trim()) query.keyword = filters.keyword.trim();
      if (filters.categoryId) query.category_id = Number(filters.categoryId);
      if (filters.minPrice) query.min_price = filters.minPrice;
      if (filters.maxPrice) query.max_price = filters.maxPrice;
      try {
        const result = await getProducts(query);
        if (active) setData(result);
      } catch (caught) {
        if (active) setListError(errorMessage(caught, 'load'));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [filters, page, refresh]);

  const applyFilters = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice('');
    if (filterDraft.categoryId && (!/^[0-9]+$/.test(filterDraft.categoryId) || BigInt(filterDraft.categoryId) < 1n || BigInt(filterDraft.categoryId) > 2_147_483_647n)) {
      setListError('Mã danh mục phải là số nguyên dương hợp lệ.');
      return;
    }
    for (const value of [filterDraft.minPrice, filterDraft.maxPrice]) {
      if (value && (!/^[0-9]+$/.test(value) || BigInt(value) > MAX_BIGINT)) {
        setListError('Khoảng giá phải gồm số VND nguyên không âm trong giới hạn BIGINT.');
        return;
      }
    }
    if (filterDraft.minPrice && filterDraft.maxPrice && BigInt(filterDraft.minPrice) > BigInt(filterDraft.maxPrice)) {
      setListError('Giá tối thiểu phải nhỏ hơn hoặc bằng giá tối đa.');
      return;
    }
    setListError('');
    setFilters({ ...filterDraft });
    setPage(1);
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditing(product);
    setForm({ sku: product.sku, name: product.name, priceVnd: String(product.price_vnd), categoryId: String(product.category.category_id) });
    setFormError('');
    setFormOpen(true);
  };

  const submitForm = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateForm(form, Boolean(editing));
    if (validation) { setFormError(validation); return; }
    setFormError('');
    setFormLoading(true);
    try {
      if (editing) {
        await updateProduct(editing.product_id, {
          name: form.name.trim(), price_vnd: form.priceVnd, category_id: Number(form.categoryId),
        });
        setNotice(`Đã cập nhật sản phẩm #${editing.product_id}.`);
      } else {
        const created = await createProduct({
          sku: form.sku.trim(), name: form.name.trim(), price_vnd: form.priceVnd, category_id: Number(form.categoryId),
        });
        setNotice(`Đã tạo sản phẩm ${created.sku} (mã #${created.product_id}).`);
        setPage(1);
      }
      setFormOpen(false);
      setRefresh((value) => value + 1);
    } catch (caught) {
      setFormError(errorMessage(caught, 'save'));
    } finally {
      setFormLoading(false);
    }
  };

  const removeProduct = async (product: Product) => {
    const confirmed = window.confirm(`Xóa sản phẩm “${product.name}” (SKU ${product.sku})? Thao tác này không thể hoàn tác.`);
    if (!confirmed) return;
    setNotice('');
    setListError('');
    setDeletingId(product.product_id);
    try {
      await deleteProduct(product.product_id);
      setNotice(`Đã xóa sản phẩm ${product.sku}.`);
      if (data && data.items.length === 1 && page > 1) setPage((value) => value - 1);
      else setRefresh((value) => value + 1);
    } catch (caught) {
      setListError(errorMessage(caught, 'delete'));
    } finally {
      setDeletingId(null);
    }
  };

  const pagination = data?.pagination;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-800"><Package className="h-7 w-7 text-indigo-600" />Quản lý sản phẩm</h1>
          <p className="mt-1 text-sm text-slate-500">Tìm kiếm, lọc và quản lý thông tin sản phẩm. Tồn kho chỉ thay đổi trong module Kho.</p>
        </div>
        <button type="button" onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"><Plus className="h-4 w-4" />Thêm sản phẩm</button>
      </header>

      {notice && <div role="status" className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 className="h-4 w-4 shrink-0" />{notice}<button type="button" onClick={() => setNotice('')} className="ml-auto" aria-label="Đóng thông báo"><X className="h-4 w-4" /></button></div>}

      {formOpen && <section className="rounded-xl border border-indigo-200 bg-white p-5 shadow-xs" aria-labelledby="product-form-title">
        <div className="mb-4 flex items-center justify-between"><h2 id="product-form-title" className="text-lg font-semibold text-slate-800">{editing ? `Sửa sản phẩm #${editing.product_id}` : 'Thêm sản phẩm'}</h2><button type="button" onClick={() => setFormOpen(false)} className="rounded p-1 text-slate-500 hover:bg-slate-100" aria-label="Đóng biểu mẫu"><X className="h-5 w-5" /></button></div>
        <form onSubmit={submitForm} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {!editing && <label className="text-sm font-medium text-slate-700">SKU<input required maxLength={255} value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" /></label>}
          <label className="text-sm font-medium text-slate-700">Tên sản phẩm<input required maxLength={255} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" /></label>
          <label className="text-sm font-medium text-slate-700">Giá (VND)<input required inputMode="numeric" pattern="[0-9]+" value={form.priceVnd} onChange={(event) => setForm({ ...form, priceVnd: event.target.value })} placeholder="Ví dụ: 250000" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" /></label>
          <label className="text-sm font-medium text-slate-700">Mã danh mục<input required inputMode="numeric" pattern="[0-9]+" value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })} placeholder="Nhập category_id" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" /><span className="mt-1 block text-xs font-normal text-slate-500">API hiện không cung cấp danh sách danh mục; nhập mã danh mục có sẵn.</span></label>
          <div className="sm:col-span-2 lg:col-span-4">
            {formError && <div role="alert" className="mb-3 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{formError}</div>}
            <div className="flex flex-wrap gap-2"><button type="submit" disabled={formLoading} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{formLoading && <LoaderCircle className="h-4 w-4 animate-spin" />}{formLoading ? 'Đang lưu…' : editing ? 'Lưu thay đổi' : 'Tạo sản phẩm'}</button><button type="button" disabled={formLoading} onClick={() => setFormOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700">Hủy</button></div>
          </div>
        </form>
      </section>}

      <form onSubmit={applyFilters} className="grid items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-6">
        <label className="text-xs font-medium text-slate-600 lg:col-span-2">Tìm SKU hoặc tên<Search className="mr-1 inline h-3.5 w-3.5" /><input value={filterDraft.keyword} onChange={(event) => setFilterDraft({ ...filterDraft, keyword: event.target.value })} maxLength={255} placeholder="Nhập từ khóa" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" /></label>
        <label className="text-xs font-medium text-slate-600">Mã danh mục<input inputMode="numeric" pattern="[0-9]*" value={filterDraft.categoryId} onChange={(event) => setFilterDraft({ ...filterDraft, categoryId: event.target.value })} placeholder="Tất cả" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" /></label>
        <label className="text-xs font-medium text-slate-600">Giá từ (VND)<input inputMode="numeric" pattern="[0-9]*" value={filterDraft.minPrice} onChange={(event) => setFilterDraft({ ...filterDraft, minPrice: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" /></label>
        <label className="text-xs font-medium text-slate-600">Giá đến (VND)<input inputMode="numeric" pattern="[0-9]*" value={filterDraft.maxPrice} onChange={(event) => setFilterDraft({ ...filterDraft, maxPrice: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" /></label>
        <div className="flex flex-wrap items-center justify-between gap-3 lg:col-span-6"><label className="inline-flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={filterDraft.inStock} onChange={(event) => setFilterDraft({ ...filterDraft, inStock: event.target.checked })} className="h-4 w-4 rounded border-slate-300 text-indigo-600" />Chỉ còn hàng</label><div className="flex gap-2"><button type="button" onClick={() => { setFilterDraft(emptyFilters); setFilters(emptyFilters); setPage(1); setListError(''); }} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">Xóa lọc</button><button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white"><Search className="h-4 w-4" />Áp dụng</button></div></div>
      </form>

      {listError && <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>{listError}</span><button type="button" onClick={() => setRefresh((value) => value + 1)} className="ml-auto whitespace-nowrap underline">Thử lại</button></div>}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {loading ? <div className="p-12 text-center text-slate-500"><LoaderCircle className="mx-auto mb-2 h-6 w-6 animate-spin" />Đang tải sản phẩm…</div>
          : listError ? null
            : data?.items.length === 0 ? <div className="p-12 text-center text-slate-500"><Package className="mx-auto mb-2 h-7 w-7 text-slate-400" /><p className="font-medium text-slate-700">Không tìm thấy sản phẩm</p><p className="mt-1 text-sm">Thử đổi từ khóa hoặc điều kiện lọc.</p></div>
              : data && <>
                <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Sản phẩm</th><th className="px-4 py-3">Danh mục</th><th className="px-4 py-3 text-right">Giá</th><th className="px-4 py-3 text-right">Tồn kho</th><th className="px-4 py-3 text-right">Thao tác</th></tr></thead><tbody className="divide-y divide-slate-100">{data.items.map((product) => <tr key={product.product_id} className="hover:bg-slate-50"><td className="px-4 py-3"><div className="font-medium text-slate-800">{product.name}</div><div className="text-xs text-slate-500">{product.sku} · ID {product.product_id}</div></td><td className="px-4 py-3 text-slate-700">{product.category.name}<div className="text-xs text-slate-500">ID {product.category.category_id}</div></td><td className="whitespace-nowrap px-4 py-3 text-right font-medium text-slate-800">{formatVnd(product.price_vnd)}</td><td className="px-4 py-3 text-right"><span className={`inline-flex min-w-12 justify-center rounded-full px-2 py-1 text-xs font-semibold ${product.stock_qty > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{product.stock_qty}</span></td><td className="px-4 py-3"><div className="flex justify-end gap-2"><button type="button" onClick={() => openEdit(product)} className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"><Pencil className="h-3.5 w-3.5" />Sửa</button><button type="button" disabled={deletingId === product.product_id} onClick={() => void removeProduct(product)} className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" />{deletingId === product.product_id ? 'Đang xóa…' : 'Xóa'}</button></div></td></tr>)}</tbody></table></div>
                <footer className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"><p className="text-sm text-slate-500">{pagination?.total_items ?? 0} sản phẩm · Trang {pagination?.page ?? page}/{pagination?.total_pages ?? 0}</p><div className="flex gap-2"><button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-40"><ChevronLeft className="h-4 w-4" />Trước</button><button type="button" disabled={!pagination || page >= pagination.total_pages} onClick={() => setPage((value) => value + 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Sau<ChevronRight className="h-4 w-4" /></button></div></footer>
              </>}
      </section>
    </div>
  );
}
