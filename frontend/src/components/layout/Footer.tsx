import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  BookOpen,
  Building2,
  Clock,
  FileText,
  Film,
  Flame,
  Headphones,
  ShieldCheck,
  Wifi,
} from "lucide-react";
import { SECTIONS, type Section } from "../../types/api";
import { useUIStore } from "../../store/uiStore";
import { useAuthStore } from "../../store/authStore";

const SECTION_ICONS: Record<Section, typeof BookOpen> = {
  books: BookOpen,
  documents: FileText,
  videos: Film,
  audio: Headphones,
  movements: Flame,
};

export function Footer() {
  const navigate = useNavigate();
  const openDrawer = useUIStore((s) => s.openDrawer);
  const setAdminPanelOpen = useUIStore((s) => s.setAdminPanelOpen);
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "admin";

  const handleOpenCms = () => {
    if (isAdmin) {
      navigate("/admin");
    } else {
      setAdminPanelOpen(true);
    }
  };

  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-[#141519] text-white">
      {/* Subtle Top Ruby Hairline Accent */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-gradient-to-r from-transparent via-ruby-600/80 to-transparent"
      />

      {/* Subtle Đông Sơn Heritage Watermark */}
      <img
        src="/assets/trong-dong.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-28 h-[360px] w-[360px] object-contain opacity-[0.07] select-none"
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 pt-14 pb-10 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 lg:gap-12">
          {/* Column 1: Unit Identity & Traditional Motto */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <img
                src="/assets/logo-su-doan-5.png"
                alt="Logo Sư đoàn 5 - Quân khu 7"
                className="h-14 w-14 shrink-0 object-contain drop-shadow-md"
              />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-300">
                  Sư đoàn 5 - Quân khu 7
                </p>
                <p className="mt-0.5 text-[17px] font-bold tracking-tight text-white">
                  Cổng Thư viện Số điện tử
                </p>
              </div>
            </div>

            <p className="max-w-md font-serif text-[14.5px] italic leading-relaxed text-amber-100/90">
              &ldquo;Đoàn kết trung dũng, cơ động linh hoạt, tự lực tự cường,
              đánh thắng mọi kẻ thù&rdquo;
            </p>

            <p className="max-w-md text-[13px] leading-relaxed text-white/60">
              Hệ thống lưu trữ và khai thác học liệu số tập trung phục vụ công
              tác học tập, nghiên cứu, giáo dục truyền thống và nâng cao đời
              sống văn hóa tinh thần cho cán bộ, chiến sĩ toàn Sư đoàn.
            </p>
          </div>

          {/* Column 2: Primary Library Sections */}
          <div className="md:col-span-2 space-y-3.5">
            <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-white/45">
              Phân khu tài nguyên
            </h3>
            <ul className="space-y-2.5">
              {SECTIONS.map((sec) => {
                const Icon = SECTION_ICONS[sec.key];
                return (
                  <li key={sec.key}>
                    <button
                      type="button"
                      onClick={() => openDrawer(sec.key)}
                      className="group inline-flex items-center gap-2 text-[13.5px] text-white/75 hover:text-white transition-colors"
                    >
                      <Icon className="h-3.5 w-3.5 text-ruby-400/90 group-hover:text-amber-300 transition-colors" />
                      <span>{sec.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Column 3: Quick Navigation */}
          <div className="md:col-span-2 space-y-3.5">
            <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-white/45">
              Tra cứu nhanh
            </h3>
            <ul className="space-y-2.5 text-[13.5px] text-white/75">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Trang chủ thư viện
                </Link>
              </li>
              <li>
                <Link
                  to="/library/books"
                  className="hover:text-white transition-colors"
                >
                  Kho Sách điện tử
                </Link>
              </li>
              <li>
                <Link
                  to="/library/documents"
                  className="hover:text-white transition-colors"
                >
                  Kho Văn bản điều hành
                </Link>
              </li>
              <li>
                <Link
                  to="/library/audio"
                  className="hover:text-white transition-colors"
                >
                  Phòng Sách nói
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={handleOpenCms}
                  className="inline-flex items-center gap-1.5 text-amber-300/90 hover:text-amber-200 transition-colors"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Cổng Quản trị CMS</span>
                  <ArrowUpRight className="h-3 w-3" />
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Unit & System Info */}
          <div className="md:col-span-3 space-y-3.5">
            <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-white/45">
              Thông tin vận hành
            </h3>
            <div className="space-y-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 text-[13px] text-white/75">
              <div className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-300/90" />
                <div>
                  <p className="font-medium text-white">
                    Ban Thông tin - Phòng Tham mưu
                  </p>
                  <p className="text-[12px] text-white/55">
                    Ngô Văn Nghĩa - Trung tá QNCN
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Wifi className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <div>
                  <p className="font-medium text-white">Hệ thống mạng nội bộ</p>
                  <p className="text-[12px] text-white/55">
                    Lưu trữ và truyền phát bảo mật LAN
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-ruby-400" />
                <div>
                  <p className="font-medium text-white">Phục vụ bạn đọc 24/7</p>
                  <p className="text-[12px] text-white/55">
                    Tra cứu đa nền tảng trên máy nội bộ
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legal / Copyright Bar */}
        <div className="mt-12 flex flex-col gap-2 border-t border-white/[0.08] pt-6 text-[12px] text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Cổng Thư viện Số điện tử - Sư đoàn 5 -
            Quân khu 7.
          </p>
          <p className="text-white/40">
            Xây dựng văn hóa đọc chính quy - hiện đại - an toàn thông tin
          </p>
        </div>
      </div>
    </footer>
  );
}
