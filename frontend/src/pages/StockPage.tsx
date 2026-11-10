import React from 'react';
import { Warehouse, ArrowDownCircle, ArrowUpDown } from 'lucide-react';

export default function StockPage(): React.JSX.Element {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Warehouse className="w-7 h-7 text-indigo-600" />
            Quản lý Kho hàng
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Nhập hàng (FR09), điều chỉnh tồn kho (FR10) và xem biến động kho (FR11)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium opacity-60 cursor-not-allowed shadow-xs"
          >
            <ArrowDownCircle className="w-4 h-4" />
            Nhập kho (RECEIPT)
          </button>
          <button
            type="button"
            disabled
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-700 text-white rounded-lg text-sm font-medium opacity-60 cursor-not-allowed shadow-xs"
          >
            <ArrowUpDown className="w-4 h-4" />
            Điều chỉnh (ADJUST)
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-violet-50 text-violet-600 mx-auto flex items-center justify-center mb-3">
            <Warehouse className="w-6 h-6" />
          </div>
          <h3 className="font-semibold text-slate-800 text-base">Module Kho hàng (Placeholder)</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Hỗ trợ ghi nhận biến động kho nguyên tử (RECEIPT, ADJUST_IN, ADJUST_OUT), ràng buộc toán học tồn kho và tra cứu 30.000 bản ghi lịch sử biến động.
          </p>
        </div>
      </div>
    </div>
  );
}

