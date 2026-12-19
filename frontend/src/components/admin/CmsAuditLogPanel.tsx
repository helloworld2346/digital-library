import { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  History,
  Search,
  Trash2,
  User,
} from 'lucide-react';
import {
  useAuditLogStore,
  type AuditActionType,
} from '../../store/auditLogStore';
import { confirmAction } from '../../store/confirmStore';
import { Pagination } from '../common/Pagination';

const PAGE_SIZE = 10;

const ACTION_META: Record<
  AuditActionType,
  { label: string; badgeClass: string }
> = {
  CREATE: {
    label: 'Thêm mới',
    badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  },
  UPDATE: {
    label: 'Cập nhật',
    badgeClass: 'bg-sky-50 text-sky-700 ring-sky-200',
  },
  DELETE: {
    label: 'Xóa',
    badgeClass: 'bg-red-50 text-red-700 ring-red-200',
  },
  TOGGLE: {
    label: 'Bật / Tắt',
    badgeClass: 'bg-amber-50 text-amber-800 ring-amber-200',
  },
  RESET: {
    label: 'Khôi phục',
    badgeClass: 'bg-purple-50 text-purple-700 ring-purple-200',
  },
  SETTINGS: {
    label: 'Cấu hình',
    badgeClass: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  },
};

const TARGET_LABEL: Record<string, string> = {
  resource: 'Tài nguyên',
  category: 'Chuyên mục',
  nav_tab: 'Tab Navbar',
  home_section: 'Khối Trang chủ',
  settings: 'Cài đặt hệ thống',
};

function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function CmsAuditLogPanel() {
  const { logs, clearLogs } = useAuditLogStore();
  const [query, setQuery] = useState('');
  const [actionFilter, setActionFilter] = useState<AuditActionType | 'ALL'>('ALL');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((entry) => {
      if (actionFilter !== 'ALL' && entry.action !== actionFilter) return false;
      if (!q) return true;
      return (
        entry.targetName.toLowerCase().includes(q) ||
        entry.details.toLowerCase().includes(q) ||
        entry.actor.toLowerCase().includes(q)
      );
    });
  }, [logs, query, actionFilter]);

  useEffect(() => {
    setPage(1);
  }, [query, actionFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedLogs = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const handleClear = async () => {
    const ok = await confirmAction({
      title: 'Xóa toàn bộ nhật ký hoạt động?',
      message: `Bạn có chắc muốn xóa ${logs.length} bản ghi nhật ký thao tác quản trị? Hành động này không thể hoàn tác.`,
      confirmLabel: 'Xóa nhật ký',
      tone: 'danger',
    });
    if (!ok) return;
    clearLogs();
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-black/[0.08] bg-white p-5 shadow-apple-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/[0.06] pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ruby-700">
              <History className="h-3.5 w-3.5" />
              <span>Audit Log</span>
            </div>
            <h2 className="mt-1 text-[17px] font-bold text-apple-ink">
              Nhật ký thao tác quản trị ({logs.length})
            </h2>
            <p className="mt-0.5 text-[13px] text-apple-muted">
              Ghi nhận tự động mọi hành động thêm, sửa, xóa, bật/tắt và thay đổi cấu hình trong CMS.
            </p>
          </div>

          {logs.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-red-600 hover:bg-red-50 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Xóa nhật ký</span>
            </button>
          )}
        </div>

        {/* Search & Action Filter */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-apple-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo đối tượng, chi tiết, người thao tác..."
              className="h-9 w-full rounded-lg border border-black/[0.1] bg-apple-surface/60 pl-9 pr-3 text-[13px] focus:border-ruby-700/45 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'CREATE', 'UPDATE', 'DELETE', 'TOGGLE', 'SETTINGS', 'RESET'] as const).map(
              (key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActionFilter(key)}
                  className={`rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                    actionFilter === key
                      ? 'bg-ruby-700 text-white shadow-apple-sm'
                      : 'border border-black/[0.08] bg-white text-apple-muted hover:text-ruby-700'
                  }`}
                >
                  {key === 'ALL' ? 'Tất cả' : ACTION_META[key].label}
                </button>
              )
            )}
          </div>
        </div>

        {/* Log List */}
        <div className="mt-4">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-black/[0.12] bg-apple-surface/30 py-12 text-center">
              <History className="mx-auto h-7 w-7 text-apple-muted/50" />
              <p className="mt-2 text-[13.5px] font-medium text-apple-ink">
                {logs.length === 0
                  ? 'Chưa có nhật ký thao tác nào được ghi nhận.'
                  : 'Không tìm thấy bản ghi phù hợp với bộ lọc.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-black/[0.06] overflow-hidden rounded-xl border border-black/[0.08]">
              {pagedLogs.map((entry) => {
                const meta = ACTION_META[entry.action] || ACTION_META.UPDATE;
                return (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 hover:bg-[#FAFAFB] transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <span className="rounded bg-apple-surface px-2 py-0.5 text-[11px] font-medium text-apple-muted">
                          {TARGET_LABEL[entry.targetType] || entry.targetType}
                        </span>
                        <span className="truncate text-[13.5px] font-semibold text-apple-ink">
                          {entry.targetName}
                        </span>
                      </div>
                      <p className="mt-1 text-[12.5px] text-apple-muted">{entry.details}</p>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-0.5 text-[11.5px] text-apple-muted">
                      <span className="inline-flex items-center gap-1 font-medium text-apple-ink/80">
                        <User className="h-3 w-3" />
                        {entry.actor}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Clock className="h-3 w-3" />
                        {formatDateTime(entry.timestamp)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {filtered.length > 0 && (
            <div className="mt-4 pt-3 border-t border-black/[0.06]">
              <Pagination
                page={safePage}
                totalPages={totalPages}
                totalItems={filtered.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
                compact
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
