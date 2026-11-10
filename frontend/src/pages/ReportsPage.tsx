import React from 'react';
import { BarChart3, TrendingUp, Award } from 'lucide-react';

export default function ReportsPage(): React.JSX.Element {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <BarChart3 className="w-7 h-7 text-indigo-600" />
            Báo cáo & Thống kê
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Báo cáo doanh thu theo ngày và khách hàng có tổng mua vượt ngưỡng (FR12 - Subquery & Aggregates)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2 text-indigo-600 font-semibold text-base mb-2">
            <TrendingUp className="w-5 h-5" />
            Doanh thu theo thời gian
          </div>
          <p className="text-sm text-slate-500 mb-4">
            Tính toán tổng doanh thu các đơn hàng hoàn tất (COMPLETED) sử dụng hàm tổng hợp SQL (SUM, COUNT, GROUP BY).
          </p>
          <div className="h-32 bg-slate-50 rounded-lg border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">
            Biểu đồ doanh thu (Placeholder)
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2 text-emerald-600 font-semibold text-base mb-2">
            <Award className="w-5 h-5" />
            Khách hàng chi tiêu cao (High-Value)
          </div>
          <p className="text-sm text-slate-500 mb-4">
            Truy vấn lồng (Subquery) lọc khách hàng có tổng giá trị đơn mua vượt mức định mức do người dùng lựa chọn.
          </p>
          <div className="h-32 bg-slate-50 rounded-lg border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">
            Bảng khách hàng vượt ngưỡng (Placeholder)
          </div>
        </div>
      </div>
    </div>
  );
}

