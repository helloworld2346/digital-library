  import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
} from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  ClipboardCheck,
  FileText,
  Film,
  Headphones,
  Flame,
  Home,
  Search,
  X,
  Menu,
} from "lucide-react";
import { SECTIONS, type Section } from "../../types/api";
import { useUIStore } from "../../store/uiStore";
import { useResources } from "../../api/library";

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
  const {
    activeHomeSection,
    setActiveHomeSection,
    closeDrawer,
    searchQuery,
    setSearchQuery,
  } = useUIStore();

  const [hasSelectedSection, setHasSelectedSection] = useState(false);

  const handleHomeClick = () => {
    closeDrawer();
    setHasSelectedSection(false);
    if (location.pathname !== "/") {
      navigate("/");
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleQuizClick = () => {
    closeDrawer();
    setHasSelectedSection(false);
    navigate("/quiz");
  };

  const handleSectionClick = (secKey: (typeof SECTIONS)[number]["key"]) => {
    setHasSelectedSection(true);
    setActiveHomeSection(secKey);
    if (location.pathname !== "/") {
      navigate(`/library/${secKey}`);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSticky, setIsSticky] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const librarySectionMatch = location.pathname.match(/^\/library\/([^/]+)/);
  const activeNavKey =
    (librarySectionMatch?.[1] as Section | undefined) ||
    (location.pathname === "/quiz"
      ? "quiz"
      : location.pathname === "/"
        ? hasSelectedSection
          ? activeHomeSection
          : "home"
        : null);

  const updateIndicator = useCallback(() => {
    if (!activeNavKey) {
      setIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    const btn = tabRefs.current[activeNavKey];
    if (btn) {
      setIndicator({
        left: btn.offsetLeft,
        width: btn.offsetWidth,
        ready: true,
      });
    }
  }, [activeNavKey]);

  useLayoutEffect(() => {
    updateIndicator();
  }, [updateIndicator, isSticky]);

  useEffect(() => {
    window.addEventListener("resize", updateIndicator);
    const timer = window.setTimeout(updateIndicator, 310);
    return () => {
      window.removeEventListener("resize", updateIndicator);
      window.clearTimeout(timer);
    };
  }, [updateIndicator, isSticky]);

  useEffect(() => {
    const onScroll = () => {
      setIsSticky(window.scrollY > 140);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const { data: searchResults = [] } = useResources({
    q: searchQuery,
    limit: 6,
    enabled: searchQuery.trim().length >= 2,
  });

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-t border-[#FDE047]/20 border-b border-[#5B0A0E]/40 bg-gradient-to-r from-[#7B1117]/95 via-[#8B151C]/95 to-[#720F15]/95 text-white backdrop-blur-xl transition-shadow duration-200 ${
        isSticky ? "shadow-[0_6px_22px_-6px_rgba(91,10,14,0.4)]" : ""
      }`}
    >
      <div className="mx-auto flex h-[62px] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        {/* Brand — Hidden at top (banner visible), revealed smoothly when sticky */}
        <Link
          to="/"
          onClick={handleHomeClick}
          className={`flex items-center shrink-0 group overflow-hidden transition-all duration-300 ease-apple ${
            isSticky
              ? "max-w-[270px] gap-2.5 opacity-100 mr-2"
              : "max-w-0 gap-0 opacity-0 pointer-events-none"
          }`}
        >
          <img
            src="/assets/logo-su-doan-5.png"
            alt="Logo Sư đoàn 5 - Quân khu 7"
            className="h-9 w-9 object-contain drop-shadow-sm transition-transform duration-300 ease-apple group-hover:scale-[1.05]"
          />
          <div className="leading-tight whitespace-nowrap">
            <span className="block text-[14.5px] font-bold tracking-tight text-white">
              Thư viện Số
            </span>
            <span className="block text-[10px] font-semibold tracking-wider text-[#FDE68A]">
              SƯ ĐOÀN 5 - QUÂN KHU 7
            </span>
          </div>
        </Link>

        {/* Editorial Top-Laser Navigation with Sliding Ruby-Gold Top Bar */}
        <nav
          ref={navRef}
          className="relative hidden lg:flex h-full items-center gap-1 xl:gap-2 shrink-0"
          aria-label="Danh mục chính"
        >
          {indicator.ready && (
            <span
              aria-hidden="true"
              style={{
                transform: `translateX(${indicator.left}px)`,
                width: `${indicator.width}px`,
              }}
              className="pointer-events-none absolute left-0 bottom-0 h-[2px] rounded-full bg-[#FBBF24] transition-all duration-300 ease-apple"
            />
          )}

          <button
            ref={(el) => {
              tabRefs.current["home"] = el;
            }}
            type="button"
            onClick={handleHomeClick}
            className={`group relative z-10 flex h-full shrink-0 whitespace-nowrap items-center gap-1.5 px-3.5 text-[13.5px] transition-colors duration-200 ${
              activeNavKey === "home"
                ? "font-semibold text-white"
                : "font-medium text-white/75 hover:text-white"
            }`}
          >
            <Home
              className={`h-4 w-4 shrink-0 transition-colors duration-200 ${
                activeNavKey === "home"
                  ? "text-[#FDE047]"
                  : "text-white/60 group-hover:text-white"
              }`}
              strokeWidth={1.75}
            />
            <span className="whitespace-nowrap">Trang chủ</span>
          </button>

          {SECTIONS.map((sec) => {
            const Icon = SECTION_ICONS[sec.key];
            const isActive = activeNavKey === sec.key;
            return (
              <button
                key={sec.key}
                ref={(el) => {
                  tabRefs.current[sec.key] = el;
                }}
                type="button"
                onClick={() => handleSectionClick(sec.key)}
                className={`group relative z-10 flex h-full shrink-0 whitespace-nowrap items-center gap-1.5 px-3.5 text-[13.5px] transition-colors duration-200 ${
                  isActive
                    ? "font-semibold text-white"
                    : "font-medium text-white/75 hover:text-white"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 transition-colors duration-200 ${
                    isActive
                      ? "text-[#FDE047]"
                      : "text-white/60 group-hover:text-white"
                  }`}
                  strokeWidth={1.75}
                />
                <span className="whitespace-nowrap">{sec.label}</span>
              </button>
            );
          })}

          <button
            ref={(el) => {
              tabRefs.current["quiz"] = el;
            }}
            type="button"
            onClick={handleQuizClick}
            className={`group relative z-10 flex h-full shrink-0 whitespace-nowrap items-center gap-1.5 px-3.5 text-[13.5px] transition-colors duration-200 ${
              activeNavKey === "quiz"
                ? "font-semibold text-white"
                : "font-medium text-white/75 hover:text-white"
            }`}
          >
            <ClipboardCheck
              className={`h-4 w-4 shrink-0 transition-colors duration-200 ${
                activeNavKey === "quiz"
                  ? "text-[#FDE047]"
                  : "text-white/60 group-hover:text-white"
              }`}
              strokeWidth={1.75}
            />
            <span className="whitespace-nowrap">Thi trắc nghiệm</span>
          </button>
        </nav>

        {/* Refined Search (fixed pl-9!) + Ruby Admin Button */}
        <div className="flex items-center gap-2.5 shrink-0 flex-1 justify-end lg:flex-initial">
          <div
            ref={searchBoxRef}
            className="relative w-full max-w-[220px] xl:max-w-[260px]"
          >
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/70"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm sách, văn bản, số hiệu..."
              className="h-9 w-full rounded-md border border-white/20 bg-white/10 pl-9 pr-8 text-[13px] text-white placeholder:text-white/60 focus:border-[#FDE047]/60 focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-[#FDE047]/20 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Xóa tìm kiếm"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/70 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            {/* Instant Search Dropdown */}
            {searchFocused && searchQuery.trim().length >= 2 && (
              <div className="absolute right-0 mt-2 w-[340px] sm:w-[400px] rounded-md bg-white text-apple-ink border border-black/10 shadow-apple-lg overflow-hidden z-50">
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
                          <div className="mt-0.5 rounded-[3px] bg-apple-surface px-2 py-0.5 text-[10.5px] font-medium text-ruby-700 shrink-0">
                            {SECTIONS.find((s) => s.key === item.section)?.label}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium text-apple-ink">
                              {item.title}
                            </p>
                            <p className="truncate text-[11.5px] text-apple-muted">
                              {item.doc_number ? `${item.doc_number} - ` : ""}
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
            aria-label="Mở menu"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-md border border-white/20 bg-white/10 text-white"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Nav Bar */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-white/15 bg-[#7B1117]/98 px-4 py-3 space-y-1 text-white">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              handleHomeClick();
            }}
            className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-[14px] font-medium text-white/90 hover:bg-white/10"
          >
            <Home className="h-4 w-4 text-[#FDE047]" />
            <span>Trang chủ</span>
          </button>
          {SECTIONS.map((sec) => {
            const Icon = SECTION_ICONS[sec.key];
            return (
              <button
                key={sec.key}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleSectionClick(sec.key);
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-[14px] font-medium text-white/90 hover:bg-white/10"
              >
                <Icon className="h-4 w-4 text-[#FDE047]" />
                <span>{sec.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              handleQuizClick();
            }}
            className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-[14px] font-medium text-white/90 hover:bg-white/10"
          >
            <ClipboardCheck className="h-4 w-4 text-[#FDE047]" />
            <span>Thi trắc nghiệm</span>
          </button>
        </div>
      )}
    </header>
  );
}
