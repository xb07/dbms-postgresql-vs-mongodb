import React from 'react';
import { ShoppingCart, Search, PlusCircle } from 'lucide-react';

export default function OrdersPage(): React.JSX.Element {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ShoppingCart className="w-7 h-7 text-indigo-600" />
            Quản lý Đơn hàng
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Lập đơn hàng nguyên tử (FR07) và tra cứu chi tiết đơn hàng (FR08)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium opacity-60 cursor-not-allowed shadow-xs"
          >
            <PlusCircle className="w-4 h-4" />
            Tạo đơn bán hàng
          </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap gap-3 items-center justify-between">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            disabled
            placeholder="Tìm theo mã đơn (Order ID) hoặc mã khách hàng..."
            className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-500 cursor-not-allowed"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 mx-auto flex items-center justify-center mb-3">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <h3 className="font-semibold text-slate-800 text-base">Module Đơn hàng (Placeholder)</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Hỗ trợ luồng tạo đơn an toàn với khóa SELECT FOR UPDATE và trừ kho nguyên tử, cùng giao diện tra cứu 50.000 đơn hàng lịch sử kèm JOIN chi tiết.
          </p>
        </div>
      </div>
    </div>
  );
}

