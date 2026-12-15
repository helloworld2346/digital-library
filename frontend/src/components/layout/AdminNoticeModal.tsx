import { ShieldCheck, X } from 'lucide-react';
import { useUIStore } from '../../store/uiStore';

export function AdminNoticeModal() {
  const { isAdminPanelOpen, setAdminPanelOpen } = useUIStore();

  if (!isAdminPanelOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Quản trị hệ thống"
    >
      <div
        onClick={() => setAdminPanelOpen(false)}
        className="fixed inset-0 bg-black/25 backdrop-blur-[2px]"
      />
      <div className="relative z-10 w-full max-w-md rounded-xl glass-surface-strong border border-black/[0.08] p-6 shadow-apple-lg">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ruby-50 text-ruby-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-[16px] font-semibold text-apple-ink">Chế độ Quản trị viên</h3>
              <p className="text-[12.5px] text-apple-muted">Sẵn sàng kết nối API Backend Chặng 1</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAdminPanelOpen(false)}
            className="rounded-lg p-1.5 text-apple-muted hover:bg-black/[0.05] hover:text-apple-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-[13.5px] leading-relaxed text-apple-muted">
          Giao diện đăng nhập JWT, quản lý cây chuyên mục con động và xuất bản Sách / Văn bản /
          Video / Audio / Phong trào sẽ được kích hoạt đầy đủ ở <strong className="text-apple-ink">Chặng 3</strong>.
        </p>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => setAdminPanelOpen(false)}
            className="rounded-lg bg-ruby-700 px-4 py-2 text-[13px] font-medium text-white hover:bg-ruby-800 transition-colors"
          >
            Đã hiểu
          </button>
        </div>
      </div>
    </div>
  );
}
