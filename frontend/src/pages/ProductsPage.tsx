import React from 'react';
import { Package, Search, Plus, Filter } from 'lucide-react';

export default function ProductsPage(): React.JSX.Element {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Package className="w-7 h-7 text-indigo-600" />
            Quản lý Sản phẩm
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Tra cứu, lọc, thêm mới và quản lý danh mục sản phẩm (FR01 – FR05)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium opacity-60 cursor-not-allowed shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Thêm sản phẩm
          </button>
        </div>
      </div>

      {/* Filter toolbar placeholder */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap gap-3 items-center justify-between">
        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative w-full max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              disabled
              placeholder="Tìm kiếm theo tên SKU hoặc mã sản phẩm..."
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-500 cursor-not-allowed"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled
            className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 rounded-lg text-sm text-slate-400 bg-slate-50 cursor-not-allowed"
          >
            <Filter className="w-4 h-4" />
            Bộ lọc kết hợp
          </button>
        </div>
      </div>

      {/* Table Placeholder */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 mx-auto flex items-center justify-center mb-3">
            <Package className="w-6 h-6" />
          </div>
          <h3 className="font-semibold text-slate-800 text-base">Module Sản phẩm (Placeholder)</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Giao diện và API cho chức năng tra cứu (FR01), lọc kết hợp (FR02), thêm/sửa/xóa sản phẩm (FR03-FR05) sẽ được kết nối ở giai đoạn tiếp theo.
          </p>
        </div>
      </div>
    </div>
  );
}

