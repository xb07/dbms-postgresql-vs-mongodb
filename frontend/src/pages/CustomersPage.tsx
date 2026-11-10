import React from 'react';
import { Users, Search, UserPlus } from 'lucide-react';

export default function CustomersPage(): React.JSX.Element {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Users className="w-7 h-7 text-indigo-600" />
            Quản lý Khách hàng
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Tra cứu hồ sơ khách hàng, cập nhật thông tin và xem lịch sử mua hàng (FR06)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium opacity-60 cursor-not-allowed shadow-xs"
          >
            <UserPlus className="w-4 h-4" />
            Thêm khách hàng
          </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap gap-3 items-center justify-between">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            disabled
            placeholder="Tìm theo tên khách hàng, email hoặc số điện thoại..."
            className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-500 cursor-not-allowed"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center mb-3">
            <Users className="w-6 h-6" />
          </div>
          <h3 className="font-semibold text-slate-800 text-base">Module Khách hàng (Placeholder)</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Giao diện và API quản lý 5.000 hồ sơ khách hàng, kiểm tra tính duy nhất của email và truy xuất lịch sử đơn mua (FR06) sẽ được triển khai ở bước kế tiếp.
          </p>
        </div>
      </div>
    </div>
  );
}

