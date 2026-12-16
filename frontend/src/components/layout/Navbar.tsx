import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  FileText,
  Film,
  Headphones,
  Flame,
  Search,
  ShieldCheck,
  X,
  Menu,
} from 'lucide-react';
import { SECTIONS, type Section } from '../../types/api';
import { useUIStore } from '../../store/uiStore';
import { useAuthStore } from '../../store/authStore';
import { useResources } from '../../api/library';

const SECTION_ICONS: Record<Section, typeof BookOpen> = {
  books: BookOpen,
  documents: FileText,
  videos: Film,
  audio: Headphones,
  movements: Flame,
};

export function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin';
  const isOnAdminPage = location.pathname.startsWith('/admin');
  const {
    activeDrawerSection,
    openDrawer,
    closeDrawer,
    searchQuery,
    setSearchQuery,
    isAdminPanelOpen,
    setAdminPanelOpen,
  } = useUIStore();

  const handleAdminClick = () => {
    closeDrawer();
    if (isAdmin) {
      navigate(isOnAdminPage ? '/' : '/admin');
    } else {
      setAdminPanelOpen(!isAdminPanelOpen);
    }
  };

  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const { data: searchResults = [] } = useResources({
    q: searchQuery,
    limit: 6,
    enabled: searchQuery.trim().length >= 2,
  });

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="sticky top-0 z-40 glass-surface border-b border-black/[0.08]">
      <div className="mx-auto flex h-[74px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
        {/* Brand — Larger Unit Logo & Crisp Non-wrapping Title */}
        <Link
          to="/"
          onClick={() => closeDrawer()}
          className="flex items-center gap-3 shrink-0 group"
        >
          <img
            src="/assets/logo-su-doan-5.png"
            alt="Logo Sư đoàn 5 - Quân khu 7"
            className="h-12 w-12 sm:h-[52px] sm:w-[52px] object-contain drop-shadow-sm transition-transform duration-300 ease-apple group-hover:scale-[1.05]"
          />
          <div className="leading-tight whitespace-nowrap">
            <span className="block text-[16px] font-bold tracking-tight text-apple-ink">
              Thư viện Số
            </span>
            <span className="block text-[11px] font-semibold tracking-wider text-ruby-700">
              SƯ ĐOÀN 5 - QUÂN KHU 7
            </span>
          </div>
        </Link>

        {/* Primary Sections (Opens Dynamic Slide-over Drawer — Guaranteed Single Line) */}
        <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5 shrink-0" aria-label="Danh mục chính">
          {SECTIONS.map((sec) => {
            const Icon = SECTION_ICONS[sec.key];
            const isActive = activeDrawerSection === sec.key;
            return (
              <button
                key={sec.key}
                type="button"
                onClick={() => openDrawer(sec.key)}
                className={`group relative flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg px-3 xl:px-3.5 py-2 text-[13.5px] font-medium transition-all duration-200 ease-apple ${
                  isActive
                    ? 'bg-ruby-700 text-white shadow-apple-sm'
                    : 'text-apple-ink/85 hover:bg-ruby-50/80 hover:text-ruby-700'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 transition-transform duration-200 ease-apple ${
                    isActive
                      ? 'text-amber-200'
                      : 'text-apple-muted group-hover:text-ruby-700 group-hover:-translate-y-[0.5px]'
                  }`}
                  strokeWidth={1.8}
                />
                <span className="whitespace-nowrap">{sec.label}</span>
                {!isActive && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-3 bottom-0.5 h-[2px] origin-center scale-x-0 rounded-full bg-ruby-700/80 transition-transform duration-200 ease-apple group-hover:scale-x-100"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Quick Search + Admin Toggle */}
        <div className="flex items-center gap-2.5 shrink-0 flex-1 justify-end lg:flex-initial">
          <div ref={searchBoxRef} className="relative w-full max-w-[210px] xl:max-w-[260px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-apple-muted"
              strokeWidth={1.8}
            />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm sách, văn bản, số hiệu..."
              className="h-9 w-full rounded-lg border border-black/[0.08] bg-apple-surface/80 pl-9 pr-8 text-[13px] text-apple-ink placeholder:text-apple-muted focus:border-ruby-700/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-ruby-700/15 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Xóa tìm kiếm"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-apple-muted hover:text-apple-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            {/* Instant Search Dropdown */}
            {searchFocused && searchQuery.trim().length >= 2 && (
              <div className="absolute right-0 mt-2 w-[340px] sm:w-[400px] rounded-xl glass-surface-strong hairline-border shadow-apple-lg overflow-hidden z-50">
                <div className="px-3.5 py-2 border-b border-black/[0.06] flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-apple-muted">
                    Kết quả tìm nhanh
                  </span>
                  <span className="text-[11px] text-apple-muted">
                    {searchResults.length} mục
                  </span>
                </div>
                {searchResults.length === 0 ? (
                  <div className="px-4 py-6 text-center text-[13px] text-apple-muted">
                    Không tìm thấy tài nguyên phù hợp với &ldquo;{searchQuery}&rdquo;
                  </div>
                ) : (
                  <ul className="divide-y divide-black/[0.05] max-h-80 overflow-y-auto">
                    {searchResults.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchFocused(false);
                            navigate(`/resource/${item.id}`);
                          }}
                          className="w-full px-3.5 py-2.5 text-left hover:bg-black/[0.03] transition-colors flex items-start gap-3"
                        >
                          <div className="mt-0.5 rounded-md bg-apple-surface px-2 py-0.5 text-[10.5px] font-medium text-ruby-700 shrink-0">
                            {SECTIONS.find((s) => s.key === item.section)?.label}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium text-apple-ink">
                              {item.title}
                            </p>
                            <p className="truncate text-[11.5px] text-apple-muted">
                              {item.doc_number ? `${item.doc_number} - ` : ''}
                              {item.author}
                            </p>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleAdminClick}
            className={`hidden sm:inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 h-9 rounded-lg px-3.5 text-[13px] font-medium transition-all duration-200 ease-apple ${
              isOnAdminPage || isAdminPanelOpen
                ? 'bg-ruby-700 text-white shadow-apple-sm'
                : 'border border-black/[0.1] bg-white text-apple-ink hover:border-ruby-700/30 hover:text-ruby-700'
            }`}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.8} />
            <span className="whitespace-nowrap">Quản trị</span>
            {isAdmin && (
              <span
                aria-label="Đã đăng nhập Quản trị viên"
                className={`h-2 w-2 rounded-full ${
                  isOnAdminPage ? 'bg-amber-300' : 'bg-emerald-500'
                }`}
              />
            )}
          </button>

          <button
            type="button"
            aria-label="Mở menu"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-black/[0.08] bg-white text-apple-ink"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Bar */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-black/[0.08] bg-white/95 px-4 py-3 space-y-1">
          {SECTIONS.map((sec) => {
            const Icon = SECTION_ICONS[sec.key];
            return (
              <button
                key={sec.key}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openDrawer(sec.key);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[14px] font-medium text-apple-ink hover:bg-apple-surface"
              >
                <Icon className="h-4 w-4 text-ruby-700" />
                <span>{sec.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              handleAdminClick();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[14px] font-medium text-ruby-700 hover:bg-ruby-50"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{isAdmin ? 'Trang Quản trị hệ thống' : 'Đăng nhập Quản trị'}</span>
          </button>
        </div>
      )}
    </header>
  );
}
