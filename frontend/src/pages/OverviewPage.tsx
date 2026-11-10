import React, { useState, useEffect } from 'react';
import { checkHealth } from '../services/api';
import { LayoutDashboard, CheckCircle2, AlertCircle, Database, Server } from 'lucide-react';
import type { ApiHealthResponse, ApiError } from '../types/api';

export default function OverviewPage(): React.JSX.Element {
  const [backendHealth, setBackendHealth] = useState<ApiHealthResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    checkHealth()
      .then((data: ApiHealthResponse) => {
        if (isMounted) {
          setBackendHealth(data);
          setLoading(false);
        }
      })
      .catch((err: ApiError) => {
        if (isMounted) {
          setError(err.message);
          setLoading(false);
        }
      });
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <LayoutDashboard className="w-7 h-7 text-indigo-600" />
            Tổng quan hệ thống
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Bảng điều khiển quản lý bán hàng và tồn kho (DBMS Assignment 261)
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-full bg-slate-100 font-medium text-slate-600">
            Task P0-02: TypeScript Ready
          </span>
        </div>
      </div>

      {/* Backend connection banner */}
      <div
        className={`p-4 rounded-xl border flex items-center gap-4 ${
          loading
            ? 'bg-slate-50 border-slate-200 text-slate-700'
            : error
            ? 'bg-rose-50 border-rose-200 text-rose-800'
            : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}
      >
        {loading ? (
          <Server className="w-6 h-6 text-slate-400 animate-pulse" />
        ) : error ? (
          <AlertCircle className="w-6 h-6 text-rose-500" />
        ) : (
          <CheckCircle2 className="w-6 h-6 text-emerald-600" />
        )}
        <div className="flex-1">
          <div className="font-semibold text-sm">
            {loading
              ? 'Đang kiểm tra kết nối Backend API...'
              : error
              ? 'Không kết nối được Backend API (/api/health)'
              : 'Backend API đang hoạt động bình thường (HTTP 200)'}
          </div>
          <div className="text-xs opacity-90 mt-0.5">
            {loading
              ? 'Vui lòng chờ trong giây lát...'
              : error
              ? `Chi tiết: ${error}. Hãy kiểm tra xem backend FastAPI đã khởi động chưa.`
              : `Service: ${backendHealth?.service} | Phiên bản: ${backendHealth?.version}`}
          </div>
        </div>
      </div>

      {/* Quick stats placeholder cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Sản phẩm & Danh mục</span>
            <Database className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-800">1.000 / 20</div>
          <p className="text-xs text-slate-400 mt-1">Dữ liệu chuẩn từ dataset 50.000 đơn</p>
        </div>

        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Khách hàng</span>
            <Database className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-800">5.000</div>
          <p className="text-xs text-slate-400 mt-1">Hồ sơ khách hàng định danh duy nhất</p>
        </div>

        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Đơn hàng lịch sử</span>
            <Database className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-800">50.000</div>
          <p className="text-xs text-slate-400 mt-1">39.852 COMPLETED, 6.042 PENDING, 4.106 CANCELLED</p>
        </div>
      </div>

      {/* Modules Roadmap Notice */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <h2 className="font-semibold text-base text-slate-800 mb-2">Trạng thái khung ứng dụng (TypeScript Migration)</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Nền tảng ứng dụng đã được chuyển đổi thành công sang React 19 + Vite + TypeScript theo đặc tả{' '}
          <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded text-indigo-600 font-mono">huongdan.md</code>.
          Toàn bộ các module chức năng (FR01–FR12) sẽ được phát triển tuần tự ở các giai đoạn tiếp theo.
        </p>
      </div>
    </div>
  );
}

