import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Clock3, LoaderCircle, UserPlus, Users } from 'lucide-react';
import { createCustomer, getCustomer, getCustomerOrders, updateCustomer } from '../services/api';
import type { ApiError, Customer, CustomerCreatePayload, CustomerOrderHistory } from '../types/api';

interface CustomerForm {
  full_name: string;
  email: string;
  phone: string;
  city: string;
}

const emptyForm: CustomerForm = { full_name: '', email: '', phone: '', city: '' };
const money = (amount: number | string): string => new Intl.NumberFormat('vi-VN', {
  style: 'currency', currency: 'VND', maximumFractionDigits: 0,
}).format(BigInt(amount));
const dateTime = (value: string): string => new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
}).format(new Date(value));

function requestError(caught: unknown, action: 'create' | 'history' | 'lookup' | 'update'): string {
  const error = caught as ApiError;
  if (error?.status === 404) return 'Không tìm thấy khách hàng với mã đã nhập.';
  if (error?.status === 409) return 'Email này đã được sử dụng. Hãy kiểm tra hoặc nhập email khác.';
  if (error?.status === 422) {
    const detail = (error.raw as { response?: { data?: { detail?: unknown } } } | undefined)?.response?.data?.detail;
    if (Array.isArray(detail)) {
      return detail.map((entry) => typeof entry?.msg === 'string' ? entry.msg : 'Dữ liệu không hợp lệ').join(' · ');
    }
    return typeof detail === 'string' ? detail : 'Dữ liệu không hợp lệ. Vui lòng kiểm tra các trường.';
  }
  if (typeof error?.message === 'string' && error.message) return error.message;
  if (action === 'history') return 'Không tải được lịch sử mua hàng.';
  if (action === 'lookup') return 'Không tải được hồ sơ khách hàng.';
  if (action === 'update') return 'Không thể cập nhật hồ sơ lúc này.';
  return 'Không thể tạo khách hàng lúc này.';
}

function validateCustomer(form: CustomerForm): string | null {
  const fields: Array<[keyof CustomerForm, string, number]> = [
    ['full_name', 'Họ tên', 255], ['email', 'Email', 255], ['phone', 'Số điện thoại', 50], ['city', 'Thành phố', 255],
  ];
  for (const [field, label, maxLength] of fields) {
    const value = form[field].trim();
    if (!value) return `${label} không được để trống.`;
    if (value.length > maxLength) return `${label} không được vượt quá ${maxLength} ký tự.`;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return 'Email chưa đúng định dạng.';
  return null;
}

function profileForm(customer: Customer): CustomerForm {
  return { full_name: customer.full_name, email: customer.email, phone: customer.phone, city: customer.city };
}

export default function CustomersPage(): React.JSX.Element {
  const [form, setForm] = useState<CustomerForm>(emptyForm);
  const [formError, setFormError] = useState('');
  const [created, setCreated] = useState<Customer | null>(null);
  const [creating, setCreating] = useState(false);
  const [profileIdInput, setProfileIdInput] = useState('');
  const [profile, setProfile] = useState<Customer | null>(null);
  const [editForm, setEditForm] = useState<CustomerForm | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [updateError, setUpdateError] = useState('');
  const [updateSuccess, setUpdateSuccess] = useState('');
  const [updating, setUpdating] = useState(false);
  const [customerIdInput, setCustomerIdInput] = useState('');
  const [history, setHistory] = useState<CustomerOrderHistory | null>(null);
  const [historyError, setHistoryError] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);

  const submitCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (creating) return;
    const validation = validateCustomer(form);
    if (validation) { setFormError(validation); return; }
    setFormError('');
    setCreated(null);
    setCreating(true);
    try {
      const result = await createCustomer({
        full_name: form.full_name.trim(), email: form.email.trim(),
        phone: form.phone.trim(), city: form.city.trim(),
      });
      setCreated(result);
      setForm(emptyForm);
    } catch (caught) {
      setFormError(requestError(caught, 'create'));
    } finally {
      setCreating(false);
    }
  };

  const submitProfileLookup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (lookupLoading) return;
    setProfile(null);
    setEditForm(null);
    setProfileError('');
    setUpdateError('');
    setUpdateSuccess('');
    if (!/^[1-9][0-9]*$/.test(profileIdInput) || !Number.isSafeInteger(Number(profileIdInput)) || Number(profileIdInput) > 2_147_483_647) {
      setProfileError('Mã khách hàng phải là số nguyên dương hợp lệ.');
      return;
    }
    setLookupLoading(true);
    try {
      const result = await getCustomer(Number(profileIdInput));
      setProfile(result);
      setEditForm(profileForm(result));
    } catch (caught) {
      setProfileError(requestError(caught, 'lookup'));
    } finally {
      setLookupLoading(false);
    }
  };

  const submitProfileUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (updating || !profile || !editForm) return;
    setUpdateError('');
    setUpdateSuccess('');
    const changedFields = (Object.keys(editForm) as Array<keyof CustomerForm>)
      .filter((field) => editForm[field].trim() !== profile[field]);
    if (changedFields.length === 0) {
      setUpdateError('Chưa có thông tin nào thay đổi.');
      return;
    }
    const changes: Partial<CustomerCreatePayload> = {};
    for (const field of changedFields) {
      const value = editForm[field].trim();
      const label = field === 'full_name' ? 'Họ tên' : field === 'email' ? 'Email' : field === 'phone' ? 'Số điện thoại' : 'Thành phố';
      const maxLength = field === 'phone' ? 50 : 255;
      if (!value) { setUpdateError(`${label} không được để trống.`); return; }
      if (value.length > maxLength) { setUpdateError(`${label} không được vượt quá ${maxLength} ký tự.`); return; }
      if (field === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        setUpdateError('Email chưa đúng định dạng.');
        return;
      }
      changes[field] = value;
    }

    setUpdating(true);
    try {
      const result = await updateCustomer(profile.customer_id, changes);
      setProfile(result);
      setEditForm(profileForm(result));
      setUpdateSuccess(`Đã cập nhật hồ sơ khách hàng #${result.customer_id}.`);
    } catch (caught) {
      setUpdateError(requestError(caught, 'update'));
    } finally {
      setUpdating(false);
    }
  };

  const submitHistory = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loadingHistory) return;
    setHistory(null);
    setHistoryError('');
    if (!/^[1-9][0-9]*$/.test(customerIdInput) || !Number.isSafeInteger(Number(customerIdInput))) {
      setHistoryError('Mã khách hàng phải là số nguyên dương hợp lệ.');
      return;
    }
    setLoadingHistory(true);
    try {
      setHistory(await getCustomerOrders(Number(customerIdInput)));
    } catch (caught) {
      setHistoryError(requestError(caught, 'history'));
    } finally {
      setLoadingHistory(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-800"><Users className="h-7 w-7 text-indigo-600" />Quản lý khách hàng</h1>
        <p className="mt-1 text-sm text-slate-500">Tạo, cập nhật hồ sơ khách hàng và tra cứu lịch sử mua hàng (FR06).</p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2"><UserPlus className="h-5 w-5 text-indigo-600" /><h2 className="text-lg font-semibold text-slate-800">Thêm khách hàng</h2></div>
        <form onSubmit={submitCreate} className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">Họ và tên<input required maxLength={255} value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" /></label>
          <label className="text-sm font-medium text-slate-700">Email<input required type="email" maxLength={255} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" /></label>
          <label className="text-sm font-medium text-slate-700">Số điện thoại<input required maxLength={50} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" /></label>
          <label className="text-sm font-medium text-slate-700">Thành phố<input required maxLength={255} value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" /></label>
          <div className="sm:col-span-2">
            {formError && <div role="alert" className="mb-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{formError}</div>}
            {created && <div role="status" className="mb-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /><span>Đã tạo khách hàng <strong>{created.full_name}</strong>. Mã khách hàng: <strong>#{created.customer_id}</strong>.</span></div>}
            <button type="submit" disabled={creating} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{creating && <LoaderCircle className="h-4 w-4 animate-spin" />}{creating ? 'Đang tạo…' : 'Tạo khách hàng'}</button>
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">Cập nhật hồ sơ</h2>
        <form onSubmit={submitProfileLookup} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="w-full max-w-sm text-sm font-medium text-slate-700">Mã khách hàng<input required disabled={lookupLoading || updating} inputMode="numeric" pattern="[0-9]+" value={profileIdInput} onChange={(event) => { setProfileIdInput(event.target.value); setProfile(null); setEditForm(null); setProfileError(''); setUpdateError(''); setUpdateSuccess(''); }} placeholder="Nhập customer_id" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal disabled:bg-slate-100" /></label>
          <button type="submit" disabled={lookupLoading} className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60">{lookupLoading && <LoaderCircle className="h-4 w-4 animate-spin" />}{lookupLoading ? 'Đang tải hồ sơ…' : 'Tải hồ sơ'}</button>
        </form>
        {profileError && <div role="alert" className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{profileError}</div>}
        {profile && editForm && <div className="mt-5 space-y-4">
          <div className="rounded-lg bg-slate-50 p-4 text-sm text-slate-700"><div className="font-semibold text-slate-900">Hồ sơ khách hàng #{profile.customer_id}</div><div className="mt-1">Tạo lúc: {dateTime(profile.created_at)}</div></div>
          <form onSubmit={submitProfileUpdate} className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">Họ và tên<input required disabled={updating} maxLength={255} value={editForm.full_name} onChange={(event) => setEditForm({ ...editForm, full_name: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal disabled:bg-slate-100" /></label>
            <label className="text-sm font-medium text-slate-700">Email<input required disabled={updating} type="email" maxLength={255} value={editForm.email} onChange={(event) => setEditForm({ ...editForm, email: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal disabled:bg-slate-100" /></label>
            <label className="text-sm font-medium text-slate-700">Số điện thoại<input required disabled={updating} maxLength={50} value={editForm.phone} onChange={(event) => setEditForm({ ...editForm, phone: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal disabled:bg-slate-100" /></label>
            <label className="text-sm font-medium text-slate-700">Thành phố<input required disabled={updating} maxLength={255} value={editForm.city} onChange={(event) => setEditForm({ ...editForm, city: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal disabled:bg-slate-100" /></label>
            <div className="sm:col-span-2">
              {updateError && <div role="alert" className="mb-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{updateError}</div>}
              {updateSuccess && <div role="status" className="mb-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />{updateSuccess}</div>}
              <button type="submit" disabled={updating} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{updating && <LoaderCircle className="h-4 w-4 animate-spin" />}{updating ? 'Đang lưu…' : 'Lưu thay đổi'}</button>
            </div>
          </form>
        </div>}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2"><Clock3 className="h-5 w-5 text-indigo-600" /><h2 className="text-lg font-semibold text-slate-800">Lịch sử mua hàng</h2></div>
        <form onSubmit={submitHistory} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="w-full max-w-sm text-sm font-medium text-slate-700">Mã khách hàng<input required inputMode="numeric" pattern="[0-9]+" value={customerIdInput} onChange={(event) => setCustomerIdInput(event.target.value)} placeholder="Nhập customer_id" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" /></label>
          <button type="submit" disabled={loadingHistory} className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60">{loadingHistory && <LoaderCircle className="h-4 w-4 animate-spin" />}{loadingHistory ? 'Đang tải…' : 'Xem lịch sử'}</button>
        </form>
        {historyError && <div role="alert" className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{historyError}</div>}
        {history && <div className="mt-5">
          {history.items.length === 0 ? <div className="rounded-lg bg-slate-50 p-8 text-center text-sm text-slate-500">Khách hàng #{history.customer_id} chưa có đơn hàng.</div> : <div className="overflow-x-auto rounded-lg border border-slate-200"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Mã đơn</th><th className="px-4 py-3">Ngày đặt</th><th className="px-4 py-3">Trạng thái</th><th className="px-4 py-3 text-right">Tổng tiền</th></tr></thead><tbody className="divide-y divide-slate-100">{history.items.map((order) => <tr key={order.order_id}><td className="px-4 py-3 font-medium text-slate-800">#{order.order_id}</td><td className="px-4 py-3 text-slate-600">{dateTime(order.ordered_at)}</td><td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${order.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700' : order.status === 'CANCELLED' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>{order.status === 'COMPLETED' ? 'Hoàn tất' : order.status === 'CANCELLED' ? 'Đã hủy' : order.status === 'PENDING' ? 'Đang chờ' : order.status}</span></td><td className="whitespace-nowrap px-4 py-3 text-right font-medium text-slate-800">{money(order.total_vnd)}</td></tr>)}</tbody></table></div>}
        </div>}
      </section>
    </div>
  );
}
