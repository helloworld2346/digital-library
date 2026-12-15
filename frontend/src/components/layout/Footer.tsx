import { SECTIONS } from '../../types/api';
import { useUIStore } from '../../store/uiStore';

export function Footer() {
  const openDrawer = useUIStore((s) => s.openDrawer);

  return (
    <footer className="border-t border-black/[0.08] bg-apple-surface/70">
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3.5">
            <img
              src="/assets/logo-su-doan-5.png"
              alt="Logo Sư đoàn 5 - Quân khu 7"
              className="h-11 w-11 object-contain drop-shadow-sm"
            />
            <div>
              <p className="text-[15px] font-semibold text-apple-ink">
                Cổng Thư viện Số điện tử - Sư đoàn 5 - Quân khu 7
              </p>
              <p className="text-[12.5px] text-apple-muted">
                Vận hành 100% nội bộ (Offline LAN) - Đoàn kết trung dũng, cơ động linh hoạt
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {SECTIONS.map((sec) => (
              <button
                key={sec.key}
                type="button"
                onClick={() => openDrawer(sec.key)}
                className="text-[13px] font-medium text-apple-muted hover:text-ruby-700 transition-colors"
              >
                {sec.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-black/[0.06] pt-6 text-[12px] text-apple-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Hệ thống Thư viện Số điện tử nội bộ.</p>
        </div>
      </div>
    </footer>
  );
}
