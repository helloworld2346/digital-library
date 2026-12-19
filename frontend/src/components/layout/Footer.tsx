import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Quote,
  ShieldCheck,
} from "lucide-react";
import { useUIStore } from "../../store/uiStore";
import { useAuthStore } from "../../store/authStore";
import { useSiteSettingsStore } from "../../store/siteSettingsStore";

export function Footer() {
  const navigate = useNavigate();
  const setAdminPanelOpen = useUIStore((s) => s.setAdminPanelOpen);
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "admin";
  const settings = useSiteSettingsStore((s) => s.settings);

  const quickLinks = settings.navTabs.filter(
    (t) => t.visible && t.path !== "/",
  );

  const handleOpenCms = () => {
    if (isAdmin) {
      navigate("/admin");
    } else {
      setAdminPanelOpen(true);
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer
      className="relative overflow-hidden border-t border-ruby-900/[0.1] text-apple-ink"
      style={{
        backgroundColor: "#FAF7F4",
        backgroundImage:
          "radial-gradient(rgba(127, 29, 29, 0.05) 1px, transparent 1px), radial-gradient(circle at 10% 20%, rgba(185, 28, 28, 0.06), transparent 45%), radial-gradient(circle at 90% 80%, rgba(217, 119, 6, 0.07), transparent 45%), linear-gradient(180deg, #FAF7F4 0%, #F2EAE2 100%)",
        backgroundSize: "22px 22px, 100% 100%, 100% 100%, 100% 100%",
      }}
    >
      {/* Subtle Đông Sơn Heritage Watermark */}
      <img
        src="/assets/trong-dong.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -bottom-20 h-[280px] w-[280px] select-none object-contain opacity-[0.045]"
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 pt-9 pb-6 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-6 rounded-xl border border-ruby-900/[0.08] bg-white/75 p-6 shadow-apple-sm backdrop-blur-md md:grid-cols-12 lg:gap-8 lg:p-7">
          {/* Column 1: Unit Identity */}
          <div className="flex flex-col justify-between gap-4 md:col-span-5">
            <div className="flex items-start gap-3.5">
              <img
                src="/assets/logo-su-doan-5.png"
                alt="Logo Sư đoàn 5 - Quân khu 7"
                className="h-12 w-12 shrink-0 object-contain drop-shadow-sm"
              />
              <div>
                <span className="inline-flex items-center gap-1.5 rounded bg-ruby-50 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-ruby-700 ring-1 ring-ruby-700/15">
                  Sư đoàn 5 - Quân khu 7
                </span>
                <h3 className="mt-1.5 text-[17px] font-bold tracking-tight text-apple-ink">
                  Cổng Thư viện Số điện tử
                </h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-apple-muted">
                  Ban Thông tin — Lưu trữ, số hóa sách, văn bản chỉ đạo, phim tư
                  liệu và sách nói phục vụ học tập, nghiên cứu nội bộ.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleOpenCms}
                className="inline-flex items-center gap-1.5 rounded-lg border border-ruby-700/30 bg-ruby-700 px-3.5 py-1.5 text-[12.5px] font-semibold text-white shadow-apple-sm transition-colors hover:bg-ruby-800"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{isAdmin ? "Trang Quản trị" : "Quản trị hệ thống"}</span>
              </button>
              <Link
                to="/library/books"
                className="inline-flex items-center gap-1.5 rounded-lg border border-black/[0.09] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-apple-ink transition-colors hover:border-ruby-700/30 hover:text-ruby-700"
              >
                <BookOpen className="h-3.5 w-3.5 text-ruby-700" />
                <span>Khám phá kho sách</span>
              </Link>
            </div>
          </div>

          {/* Column 2: Dynamic Quick Navigation */}
          <div className="md:col-span-4 md:border-l md:border-black/[0.06] md:pl-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ruby-700">
              Chuyên mục khai thác
            </p>
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              {quickLinks.map((tab) => {
                const isExternal =
                  tab.path.startsWith("http://") ||
                  tab.path.startsWith("https://");
                if (isExternal) {
                  return (
                    <a
                      key={tab.id}
                      href={tab.path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-apple-ink/85 transition-colors hover:bg-ruby-50/80 hover:text-ruby-700"
                    >
                      <span className="truncate">{tab.label}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-45 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                    </a>
                  );
                }
                return (
                  <Link
                    key={tab.id}
                    to={tab.path}
                    className="group flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-apple-ink/85 transition-colors hover:bg-ruby-50/80 hover:text-ruby-700"
                  >
                    <span className="truncate">{tab.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-40 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Column 3: Heritage Quote & Back to Top */}
          <div className="flex flex-col justify-between gap-4 md:col-span-3 md:border-l md:border-black/[0.06] md:pl-6">
            <div className="rounded-lg border border-amber-500/25 bg-gradient-to-br from-amber-50/70 via-white/80 to-ruby-50/40 p-3.5">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-amber-700">
                <Quote className="h-3 w-3" />
                <span>Lời dạy</span>
              </div>
              <p className="mt-1.5 text-[12.5px] italic leading-relaxed text-apple-ink/90 line-clamp-3">
                “{settings.heroQuote}”
              </p>
              <p className="mt-1.5 text-right text-[11px] font-semibold text-ruby-700">
                — {settings.heroQuoteAuthor}
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={scrollToTop}
                className="inline-flex items-center gap-1.5 rounded-lg border border-black/[0.08] bg-white px-3 py-1.5 text-[12px] font-medium text-apple-muted transition-colors hover:border-ruby-700/30 hover:text-ruby-700"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                <span>Lên đầu trang</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Row */}
        <div className="mt-5 flex flex-col items-center justify-between gap-2 px-1 text-[12px] text-apple-muted sm:flex-row">
          <p>
            © {new Date().getFullYear()} Thư viện Số Sư đoàn 5 — Quân khu 7.
          </p>
          <p className="text-[11.5px] font-medium text-apple-muted">
            Ban Thông tin - Sư đoàn 5
          </p>
        </div>
      </div>
    </footer>
  );
}
