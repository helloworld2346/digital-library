import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { SECTIONS } from '../../types/api';
import { useUIStore } from '../../store/uiStore';
import { useAuthStore } from '../../store/authStore';

export function Footer() {
  const navigate = useNavigate();
  const setAdminPanelOpen = useUIStore((s) => s.setAdminPanelOpen);
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin';

  const handleOpenCms = () => {
    if (isAdmin) {
      navigate('/admin');
    } else {
      setAdminPanelOpen(true);
    }
  };

  return (
    <footer
      className="relative overflow-hidden border-t border-black/[0.08] text-apple-ink"
      style={{
        backgroundColor: '#F4F5F7',
        backgroundImage:
          'radial-gradient(rgba(15, 23, 42, 0.055) 1px, transparent 1px), radial-gradient(circle at 14% 25%, rgba(185, 28, 28, 0.05), transparent 44%), radial-gradient(circle at 86% 75%, rgba(217, 119, 6, 0.06), transparent 44%), linear-gradient(180deg, #F6F7F9 0%, #ECEEF2 100%)',
        backgroundSize: '24px 24px, 100% 100%, 100% 100%, 100% 100%',
      }}
    >
      {/* Subtle Đông Sơn Heritage Watermark */}
      <img
        src="/assets/trong-dong.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -bottom-24 h-[310px] w-[310px] select-none object-contain opacity-[0.045]"
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
        {/* Frosted Minimalist Main Strip */}
        <div className="flex flex-col gap-6 rounded-lg border border-black/[0.07] bg-white/75 p-5 shadow-apple-sm backdrop-blur-md lg:flex-row lg:items-center lg:justify-between lg:px-6">
          {/* Left: Unit Identity */}
          <div className="flex items-center gap-3.5">
            <img
              src="/assets/logo-su-doan-5.png"
              alt="Logo Sư đoàn 5 - Quân khu 7"
              className="h-12 w-12 shrink-0 object-contain drop-shadow-sm"
            />
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-ruby-700">
                Sư đoàn 5 - Quân khu 7
              </p>
              <p className="text-[16px] font-bold tracking-tight text-apple-ink">
                Cổng Thư viện Số điện tử
              </p>
              <p className="mt-0.5 text-[12px] text-apple-muted">
                Phòng Chính trị - Lưu trữ &amp; khai thác tri thức nội bộ
              </p>
            </div>
          </div>

          {/* Center/Right: Clean Pill Navigation + CMS Action */}
          <div className="flex flex-wrap items-center gap-2 text-[12.5px] font-medium text-apple-ink/80">
            {SECTIONS.map((sec) => (
              <button
                key={sec.key}
                type="button"
                onClick={() => navigate(`/library/${sec.key}`)}
                className="rounded-md px-2.5 py-1 transition-colors hover:bg-ruby-50 hover:text-ruby-700"
              >
                {sec.label}
              </button>
            ))}
            <Link
              to="/library/books"
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition-colors hover:bg-ruby-50 hover:text-ruby-700"
            >
              <span>Kho sách</span>
              <ArrowUpRight className="h-3 w-3 opacity-60" />
            </Link>
            <button
              type="button"
              onClick={handleOpenCms}
              className="ml-1 inline-flex items-center gap-1.5 rounded-md border border-ruby-700/30 bg-ruby-50/70 px-3 py-1.5 text-[12.5px] font-semibold text-ruby-700 transition-colors hover:bg-ruby-700 hover:text-white"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{isAdmin ? 'Trang Quản trị' : 'Quản trị'}</span>
            </button>
          </div>
        </div>

        {/* Bottom Copyright Row */}
        <div className="mt-5 flex flex-col items-center justify-between gap-2 px-1 text-[12px] text-apple-muted sm:flex-row">
          <p>© {new Date().getFullYear()} Thư viện Số Sư đoàn 5 - Quân khu 7.</p>
          <p className="text-[11.5px] text-apple-muted">
            Phòng Chính trị - Sư đoàn 5
          </p>
        </div>
      </div>
    </footer>
  );
}
