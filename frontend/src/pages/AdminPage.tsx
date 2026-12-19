import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Edit3,
  ExternalLink,
  FileText,
  Film,
  Flame,
  FolderPlus,
  FolderTree,
  Headphones,
  History,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  Menu,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import {
  useCategories,
  usePaginatedResources,
  useResources,
} from '../api/library';
import { useDeleteCategory, useDeleteResource, useSaveResource } from '../api/admin';
import { flattenCategories } from '../data/demoStore';
import { Pagination } from '../components/common/Pagination';
import { CategoryFormModal } from '../components/admin/CategoryFormModal';
import { ResourceFormModal } from '../components/admin/ResourceFormModal';
import { CmsDashboard } from '../components/admin/CmsDashboard';
import { CmsBannerManager } from '../components/admin/CmsBannerManager';
import { CmsNavManager } from '../components/admin/CmsNavManager';
import { CmsAuditLogPanel } from '../components/admin/CmsAuditLogPanel';
import { confirmAction } from '../store/confirmStore';
import { recordAuditLog } from '../store/auditLogStore';
import { SECTIONS, type Category, type Resource, type Section } from '../types/api';

const SECTION_ICONS: Record<Section, typeof BookOpen> = {
  books: BookOpen,
  documents: FileText,
  videos: Film,
  audio: Headphones,
  movements: Flame,
};

type CmsModule = 'dashboard' | 'resources' | 'navigation' | 'banners' | 'audit';

const CMS_NAV: { key: CmsModule; label: string; desc: string; icon: typeof LayoutDashboard }[] = [
  {
    key: 'dashboard',
    label: 'Tổng quan',
    desc: 'Thống kê hệ thống & xu hướng đọc',
    icon: LayoutDashboard,
  },
  {
    key: 'resources',
    label: 'Sách & Tài nguyên',
    desc: 'Xuất bản, biên tập & quản lý kho số',
    icon: Layers,
  },
  {
    key: 'navigation',
    label: 'Điều hướng & Chuyên mục',
    desc: 'Tabs Navbar, khối Trang chủ & cây chuyên mục',
    icon: FolderTree,
  },
  {
    key: 'banners',
    label: 'Nổi bật & Trích dẫn',
    desc: 'Sách nổi bật & câu trích dẫn trang chủ',
    icon: ImageIcon,
  },
  {
    key: 'audit',
    label: 'Nhật ký hệ thống',
    desc: 'Theo dõi mọi thao tác quản trị (Audit Log)',
    icon: History,
  },
];

function CategoryAdminTree({
  nodes,
  depth = 0,
  collapsedIds,
  onToggleCollapse,
  onAddChild,
  onEdit,
  onDelete,
}: {
  nodes: Category[];
  depth?: number;
  collapsedIds: Record<string, boolean>;
  onToggleCollapse: (id: string) => void;
  onAddChild: (parentId: string) => void;
  onEdit: (cat: Category) => void;
  onDelete: (cat: Category) => void;
}) {
  return (
    <div className="space-y-1.5">
      {nodes.map((cat) => {
        const hasChildren = Boolean(cat.children && cat.children.length > 0);
        const isExpanded = !collapsedIds[cat.id];
        return (
          <div key={cat.id}>
            <div
              style={{ marginLeft: `${depth * 24}px` }}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/[0.08] bg-white px-4 py-3 shadow-apple-sm hover:border-ruby-700/25 transition-colors"
            >
              <div className="flex min-w-0 items-start gap-2">
                {hasChildren ? (
                  <button
                    type="button"
                    onClick={() => onToggleCollapse(cat.id)}
                    aria-label={isExpanded ? `Thu gọn ${cat.name}` : `Mở rộng ${cat.name}`}
                    className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-black/[0.08] bg-apple-surface text-apple-ink/70 hover:border-ruby-700/30 hover:text-ruby-700 transition-colors"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                  </button>
                ) : (
                  <span className="mt-0.5 inline-block h-6 w-6 shrink-0" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[14px] text-apple-ink">{cat.name}</span>
                    <span className="rounded bg-apple-surface px-2 py-0.5 font-mono text-[11px] text-apple-muted">
                      /{cat.slug}
                    </span>
                    {hasChildren && (
                      <button
                        type="button"
                        onClick={() => onToggleCollapse(cat.id)}
                        className="rounded bg-ruby-700/[0.08] px-2 py-0.5 text-[11px] font-medium text-ruby-700 hover:bg-ruby-700/15 transition-colors"
                      >
                        {cat.children!.length} mục con
                      </button>
                    )}
                  </div>
                  {cat.description && (
                    <p className="mt-0.5 text-[12.5px] text-apple-muted">{cat.description}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onAddChild(cat.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-black/[0.08] bg-apple-surface/80 px-2.5 py-1.5 text-[12px] font-medium text-apple-ink hover:border-ruby-700/30 hover:text-ruby-700 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Mục con</span>
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(cat)}
                  aria-label={`Sửa ${cat.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-black/[0.08] bg-white text-apple-muted hover:border-ruby-700/30 hover:text-ruby-700 transition-colors"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(cat)}
                  aria-label={`Xóa ${cat.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-black/[0.08] bg-white text-apple-muted hover:border-ruby-700/30 hover:bg-ruby-50 hover:text-ruby-700 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {hasChildren && isExpanded && (
              <div className="mt-1.5">
                <CategoryAdminTree
                  nodes={cat.children!}
                  depth={depth + 1}
                  collapsedIds={collapsedIds}
                  onToggleCollapse={onToggleCollapse}
                  onAddChild={onAddChild}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function StandaloneCmsLogin() {
  const { login, loginDemo } = useAuthStore();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDemoHighlight, setShowDemoHighlight] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }
    setSubmitting(true);
    setError(null);
    const result = await login(username, password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error || 'Đăng nhập không thành công.');
      if (result.networkError) setShowDemoHighlight(true);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F5F7] px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-black/[0.08] bg-white p-7 sm:p-8 shadow-apple-lg">
        <div className="flex flex-col items-center text-center">
          <img
            src="/assets/logo-su-doan-5.png"
            alt="Logo Sư đoàn 5 - Quân khu 7"
            className="h-16 w-16 object-contain drop-shadow-sm"
          />
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ruby-700">
            Hệ thống quản trị CMS
          </p>
          <h1 className="mt-1 text-xl font-bold tracking-tight text-apple-ink">
            Thư viện Số - Sư đoàn 5
          </h1>
          <p className="mt-1 text-[13px] text-apple-muted">
            Đăng nhập tài khoản Quản trị viên để quản lý toàn bộ nội dung cổng thư viện.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-[12.5px] font-medium text-apple-ink mb-1.5">
              Tên đăng nhập
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-apple-muted" />
              <input
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="h-10 w-full rounded-lg border border-black/[0.12] bg-white pl-9 pr-3 text-[13.5px] focus:border-ruby-700/45 focus:outline-none focus:ring-2 focus:ring-ruby-700/15"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-apple-ink mb-1.5">
              Mật khẩu
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-apple-muted" />
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu quản trị"
                className="h-10 w-full rounded-lg border border-black/[0.12] bg-white pl-9 pr-3 text-[13.5px] focus:border-ruby-700/45 focus:outline-none focus:ring-2 focus:ring-ruby-700/15"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-ruby-200 bg-ruby-50 px-3.5 py-2.5 text-[12.5px] text-ruby-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-ruby-700 text-[13.5px] font-semibold text-white shadow-apple-sm hover:bg-ruby-800 disabled:opacity-60 transition-colors"
          >
            <LogIn className="h-4 w-4" />
            <span>{submitting ? 'Đang xác thực...' : 'Đăng nhập vào CMS'}</span>
          </button>
        </form>

        <div className="mt-4 border-t border-black/[0.06] pt-4 space-y-3">
          <button
            type="button"
            onClick={() => loginDemo()}
            className={`flex w-full items-center justify-center gap-2 rounded-lg border px-3.5 py-2 text-[12.5px] font-medium transition-colors ${
              showDemoHighlight
                ? 'border-amber-400/70 bg-amber-50 text-amber-900 hover:bg-amber-100'
                : 'border-black/[0.09] bg-apple-surface/80 text-apple-muted hover:text-apple-ink hover:bg-apple-surface'
            }`}
          >
            <WifiOff className="h-3.5 w-3.5" />
            <span>Vào chế độ CMS thử nghiệm (Offline Demo)</span>
          </button>

          <div className="text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-apple-muted hover:text-ruby-700 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Quay về Cổng Thư viện công khai</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminPage() {
  const navigate = useNavigate();
  const { user, isDemoMode, logout } = useAuthStore();

  const [activeModule, setActiveModule] = useState<CmsModule>('dashboard');
  const [selectedSection, setSelectedSection] = useState<Section>('books');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [defaultParentId, setDefaultParentId] = useState<string | null>(null);
  const [collapsedCatIds, setCollapsedCatIds] = useState<Record<string, boolean>>({});
  const [catTreeOpen, setCatTreeOpen] = useState(true);

  const toggleCatCollapse = (id: string) => {
    setCollapsedCatIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const setAllCategoriesCollapsed = (nodes: Category[], collapsed: boolean) => {
    const next: Record<string, boolean> = {};
    const walk = (list: Category[]) => {
      for (const node of list) {
        if (node.children && node.children.length > 0) {
          next[node.id] = collapsed;
          walk(node.children);
        }
      }
    };
    walk(nodes);
    setCollapsedCatIds(next);
  };

  const [resModalOpen, setResModalOpen] = useState(false);
  const [editingRes, setEditingRes] = useState<Resource | null>(null);

  const { data: categories = [], isLoading: loadingCats } = useCategories(selectedSection);
  const { data: catsBooks = [] } = useCategories('books');
  const { data: catsDocs = [] } = useCategories('documents');
  const { data: catsVideos = [] } = useCategories('videos');
  const { data: catsAudio = [] } = useCategories('audio');
  const { data: catsMovements = [] } = useCategories('movements');

  const { data: pagedResources, isLoading: loadingRes } = usePaginatedResources({
    section: selectedSection,
    q: search,
    page,
    pageSize: 8,
  });

  const { data: allBooks = [] } = useResources({ section: 'books', limit: 200 });
  const { data: allDocs = [] } = useResources({ section: 'documents', limit: 200 });
  const { data: allAudio = [] } = useResources({ section: 'audio', limit: 200 });
  const { data: allVideos = [] } = useResources({ section: 'videos', limit: 200 });
  const { data: allMovements = [] } = useResources({ section: 'movements', limit: 200 });

  const deleteCategory = useDeleteCategory();
  const deleteResource = useDeleteResource();
  const saveResource = useSaveResource();

  if (!user || user.role !== 'admin') {
    return <StandaloneCmsLogin />;
  }

  const allBySection: Record<Section, Resource[]> = {
    books: allBooks,
    documents: allDocs,
    videos: allVideos,
    audio: allAudio,
    movements: allMovements,
  };

  const totalCategories =
    flattenCategories(catsBooks).length +
    flattenCategories(catsDocs).length +
    flattenCategories(catsVideos).length +
    flattenCategories(catsAudio).length +
    flattenCategories(catsMovements).length;

  const resources = pagedResources?.items ?? [];
  const totalItems = pagedResources?.total ?? 0;
  const totalPages = pagedResources?.totalPages ?? 1;
  const activeNavMeta = CMS_NAV.find((n) => n.key === activeModule) || CMS_NAV[0];

  const handleDeleteCategory = async (cat: Category) => {
    const ok = await confirmAction({
      title: 'Xác nhận xóa chuyên mục?',
      message: `Bạn có chắc muốn xóa chuyên mục "${cat.name}"? Các mục con liên quan cũng có thể bị ảnh hưởng.`,
      confirmLabel: 'Xóa chuyên mục',
      tone: 'danger',
    });
    if (!ok) return;
    await deleteCategory.mutateAsync({ id: cat.id, section: selectedSection });
    recordAuditLog('DELETE', 'category', cat.name, `Xóa chuyên mục thuộc phân khu ${selectedSection}`);
  };

  const handleDeleteResource = async (res: Resource) => {
    const ok = await confirmAction({
      title: 'Xác nhận xóa tài nguyên?',
      message: `Bạn có chắc muốn xóa vĩnh viễn tài nguyên "${res.title}"?`,
      confirmLabel: 'Xóa tài nguyên',
      tone: 'danger',
    });
    if (!ok) return;
    await deleteResource.mutateAsync(res.id);
    recordAuditLog('DELETE', 'resource', res.title, `Xóa tài nguyên khỏi kho ${res.section}`);
  };

  const handleToggleFeaturedQuick = async (item: Resource) => {
    const nextFeatured = !item.is_featured;
    const ok = await confirmAction({
      title: nextFeatured ? 'Đánh dấu nổi bật?' : 'Gỡ trạng thái nổi bật?',
      message: nextFeatured
        ? `Đưa "${item.title}" vào danh sách tài nguyên nổi bật?`
        : `Gỡ "${item.title}" khỏi danh sách tài nguyên nổi bật?`,
      confirmLabel: nextFeatured ? 'Đánh dấu nổi bật' : 'Gỡ nổi bật',
      tone: nextFeatured ? 'primary' : 'danger',
    });
    if (!ok) return;
    await saveResource.mutateAsync({
      payload: {
        id: item.id,
        section: item.section,
        category_id: item.category_id,
        title: item.title,
        summary: item.summary,
        content: item.content,
        author: item.author,
        publisher: item.publisher,
        publish_year: item.publish_year,
        doc_number: item.doc_number,
        issued_date: item.issued_date,
        issuing_agency: item.issuing_agency,
        cover_url: item.cover_url,
        file_url: item.file_url,
        audio_url: item.audio_url,
        video_url: item.video_url,
        duration_seconds: item.duration_seconds,
        is_featured: nextFeatured,
      },
    });
    recordAuditLog(
      'TOGGLE',
      'resource',
      item.title,
      nextFeatured ? 'Đánh dấu nổi bật' : 'Gỡ trạng thái nổi bật'
    );
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#141519] text-white">
      {/* CMS Brand Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] px-5 py-5">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/assets/logo-su-doan-5.png"
            alt="Logo Sư đoàn 5"
            className="h-10 w-10 shrink-0 object-contain"
          />
          <div className="min-w-0">
            <p className="truncate text-[14.5px] font-bold tracking-tight text-white">
              Thư viện Số CMS
            </p>
            <p className="truncate text-[10.5px] font-semibold uppercase tracking-wider text-amber-300">
              Sư đoàn 5 - QK7
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Mode Badge (Offline Demo only) */}
      {isDemoMode && (
        <div className="px-4 pt-4">
          <div className="rounded-lg border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-[11.5px] font-medium text-amber-200">
            Chế độ Offline Demo (Lưu trình duyệt)
          </div>
        </div>
      )}

      {/* Main CMS Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Điều hướng CMS">
        <p className="px-2.5 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/40">
          Quản trị nội dung
        </p>
        {CMS_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setActiveModule(item.key);
                setMobileNavOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13.5px] font-medium transition-all ${
                isActive
                  ? 'bg-ruby-700 text-white shadow-apple-sm'
                  : 'text-white/70 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-amber-200' : 'text-white/50'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}

        {/* Quick Section Shortcuts */}
        <div className="pt-5">
          <p className="px-2.5 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/40">
            Kho theo phân khu
          </p>
          <div className="space-y-0.5">
            {SECTIONS.map((sec) => {
              const Icon = SECTION_ICONS[sec.key];
              const count = (allBySection[sec.key] || []).length;
              const isCurrent = activeModule === 'resources' && selectedSection === sec.key;
              return (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() => {
                    setSelectedSection(sec.key);
                    setActiveModule('resources');
                    setPage(1);
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-[13px] transition-colors ${
                    isCurrent
                      ? 'bg-white/[0.1] font-semibold text-white'
                      : 'text-white/65 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="h-3.5 w-3.5 text-white/45" />
                    <span>{sec.label}</span>
                  </span>
                  <span className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-[11px] text-white/75">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Sidebar Bottom: Admin Profile + Public Site Link + Logout */}
      <div className="border-t border-white/[0.08] p-3.5 space-y-2">
        <div className="rounded-lg bg-white/[0.04] px-3 py-2.5">
          <p className="truncate text-[13px] font-semibold text-white">{user.full_name}</p>
          <p className="truncate text-[11.5px] text-white/50">Tài khoản: {user.username}</p>
        </div>

        <Link
          to="/"
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-[12.5px] font-medium text-white/85 hover:bg-white/[0.1] transition-colors"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>Xem trang công khai</span>
        </Link>

        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-[12.5px] font-medium text-rose-300 hover:bg-ruby-900/40 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F5F7] text-apple-ink">
      {/* Desktop Fixed Left CMS Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-black/10 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-apple-lg">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Right Main CMS Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* CMS Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-black/[0.08] bg-white/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Mở menu CMS"
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-black/[0.1] bg-white text-apple-ink"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-[17px] font-bold tracking-tight text-apple-ink">
                {activeNavMeta.label}
              </h1>
              <p className="hidden sm:block truncate text-[12px] text-apple-muted">
                {activeNavMeta.desc}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingRes(null);
                setResModalOpen(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ruby-700 px-3.5 text-[13px] font-semibold text-white shadow-apple-sm hover:bg-ruby-800 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Xuất bản tài nguyên</span>
              <span className="sm:hidden">Thêm mới</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingCat(null);
                setDefaultParentId(null);
                setCatModalOpen(true);
              }}
              className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-lg border border-black/[0.1] bg-white px-3.5 text-[13px] font-medium text-apple-ink hover:border-ruby-700/35 hover:text-ruby-700 transition-colors"
            >
              <FolderPlus className="h-4 w-4" />
              <span>Thêm chuyên mục</span>
            </button>
          </div>
        </header>

        {/* Active CMS Module Content */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 p-4 sm:p-6 lg:p-8">
          {/* ================= MODULE 1: DASHBOARD ================= */}
          {activeModule === 'dashboard' && (
            <CmsDashboard
              allBySection={allBySection}
              totalCategories={totalCategories}
              onNavigateTab={(tab, sec) => {
                if (sec) {
                  setSelectedSection(sec);
                  setPage(1);
                }
                setActiveModule(tab);
              }}
              onQuickCreateResource={(sec) => {
                setSelectedSection(sec);
                setEditingRes(null);
                setResModalOpen(true);
              }}
              onQuickCreateCategory={() => {
                setEditingCat(null);
                setDefaultParentId(null);
                setCatModalOpen(true);
              }}
              onEditResource={(res) => {
                setSelectedSection(res.section);
                setEditingRes(res);
                setResModalOpen(true);
              }}
              onPreviewResource={(id) => navigate(`/resource/${id}`)}
            />
          )}

          {/* ================= MODULE 2: RESOURCES CRUD ================= */}
          {activeModule === 'resources' && (
            <div className="space-y-5">
              {/* Section Switcher Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/[0.08] bg-white p-3 shadow-apple-sm">
                <div className="flex flex-wrap items-center gap-1.5">
                  {SECTIONS.map((sec) => {
                    const Icon = SECTION_ICONS[sec.key];
                    const isSelected = selectedSection === sec.key;
                    const count = (allBySection[sec.key] || []).length;
                    return (
                      <button
                        key={sec.key}
                        type="button"
                        onClick={() => {
                          setSelectedSection(sec.key);
                          setPage(1);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-all ${
                          isSelected
                            ? 'bg-ruby-700 text-white shadow-apple-sm'
                            : 'text-apple-ink/80 hover:bg-apple-surface'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{sec.label}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10.5px] ${
                            isSelected ? 'bg-white/20 text-white' : 'bg-apple-surface text-apple-muted'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Resource Table Card */}
              <div className="rounded-xl border border-black/[0.08] bg-white shadow-apple-sm overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] px-5 py-4">
                  <div className="relative flex-1 min-w-[240px] max-w-md">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-apple-muted" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                      placeholder={`Tìm kiếm trong mục ${
                        SECTIONS.find((s) => s.key === selectedSection)?.label
                      }...`}
                      className="h-9 w-full rounded-lg border border-black/[0.1] bg-apple-surface/70 pl-9 pr-3 text-[13px] text-apple-ink focus:border-ruby-700/40 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingRes(null);
                      setResModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-ruby-700 px-3.5 py-2 text-[13px] font-medium text-white hover:bg-ruby-800 transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    <span>
                      Thêm {SECTIONS.find((s) => s.key === selectedSection)?.label}
                    </span>
                  </button>
                </div>

                {loadingRes ? (
                  <div className="p-6 space-y-3">
                    {[1, 2, 3, 4].map((n) => (
                      <div key={n} className="h-14 rounded-lg bg-apple-surface animate-pulse" />
                    ))}
                  </div>
                ) : resources.length === 0 ? (
                  <div className="py-16 text-center px-6">
                    <p className="text-[15px] font-medium text-apple-ink">
                      Chưa có tài nguyên nào trong mục này
                    </p>
                    <p className="mt-1 text-[13px] text-apple-muted">
                      Bấm nút &ldquo;Xuất bản tài nguyên&rdquo; để đăng tải mới.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-black/[0.06]">
                    {resources.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col gap-3 px-5 py-3.5 hover:bg-apple-surface/40 sm:flex-row sm:items-center sm:justify-between transition-colors"
                      >
                        <div className="flex items-start gap-3.5 min-w-0 flex-1">
                          {item.cover_url ? (
                            <img
                              src={item.cover_url}
                              alt={item.title}
                              className="h-14 w-11 shrink-0 rounded-md border border-black/[0.08] object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-ruby-50 text-ruby-700">
                              <FileText className="h-5 w-5" />
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                              {item.category_name && (
                                <span className="font-semibold text-ruby-700">
                                  {item.category_name}
                                </span>
                              )}
                              {item.doc_number && (
                                <span className="rounded bg-apple-surface px-1.5 py-0.5 font-mono text-[11px] text-apple-ink">
                                  {item.doc_number}
                                </span>
                              )}
                              {item.is_featured && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-800">
                                  <Sparkles className="h-3 w-3" />
                                  {item.section === 'books' ? 'Hero Banner' : 'Nổi bật'}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-[14px] font-semibold text-apple-ink">
                              {item.title}
                            </p>
                            <p className="truncate text-[12px] text-apple-muted">
                              {item.issuing_agency ? `${item.issuing_agency} - ` : ''}
                              {item.author} - {item.view_count.toLocaleString('vi-VN')} lượt xem
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() => handleToggleFeaturedQuick(item)}
                            title={
                              item.is_featured
                                ? 'Bỏ chọn nổi bật / Hero Banner'
                                : 'Đưa lên nổi bật / Hero Banner'
                            }
                            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                              item.is_featured
                                ? 'border-amber-300 bg-amber-50 text-amber-600'
                                : 'border-black/[0.08] bg-white text-apple-muted hover:text-amber-600'
                            }`}
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${item.is_featured ? 'fill-current' : ''}`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/resource/${item.id}`)}
                            title="Xem trang công khai"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-black/[0.08] bg-white text-apple-muted hover:text-ruby-700"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRes(item);
                              setResModalOpen(true);
                            }}
                            title="Chỉnh sửa"
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-black/[0.08] bg-white px-2.5 text-[12px] font-medium text-apple-ink hover:border-ruby-700/30 hover:text-ruby-700"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Sửa</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteResource(item)}
                            title="Xóa"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-black/[0.08] bg-white text-apple-muted hover:bg-ruby-50 hover:text-ruby-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {totalItems > 0 && (
                  <div className="border-t border-black/[0.08] bg-apple-surface/40 px-5 py-3.5">
                    <Pagination
                      page={page}
                      totalPages={totalPages}
                      totalItems={totalItems}
                      pageSize={8}
                      onPageChange={setPage}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= MODULE 3: UNIFIED NAVIGATION, HOME SECTIONS & CATEGORIES ================= */}
          {activeModule === 'navigation' && (
            <div className="space-y-6">
              <CmsNavManager />

              {/* Dynamic Category Tree (Collapsible) */}
              <div className="rounded-xl border border-black/[0.08] bg-white p-5 shadow-apple-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setCatTreeOpen((v) => !v)}
                    className="flex items-center gap-2.5 text-left"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-md border border-black/[0.08] bg-apple-surface text-apple-ink">
                      {catTreeOpen ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </span>
                    <div>
                      <h2 className="text-[16px] font-bold text-apple-ink">
                        Cây chuyên mục con động ({flattenCategories(categories).length})
                      </h2>
                      <p className="text-[12.5px] text-apple-muted">
                        Thêm, sửa, xóa chuyên mục con hiển thị ở sidebar cột trái của từng phân khu.
                      </p>
                    </div>
                  </button>

                  {catTreeOpen && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAllCategoriesCollapsed(categories, false)}
                        className="rounded-lg border border-black/[0.08] bg-white px-2.5 py-1.5 text-[12px] font-medium text-apple-ink hover:border-ruby-700/30 hover:text-ruby-700 transition-colors"
                      >
                        Mở tất cả
                      </button>
                      <button
                        type="button"
                        onClick={() => setAllCategoriesCollapsed(categories, true)}
                        className="rounded-lg border border-black/[0.08] bg-white px-2.5 py-1.5 text-[12px] font-medium text-apple-ink hover:border-ruby-700/30 hover:text-ruby-700 transition-colors"
                      >
                        Thu gọn
                      </button>
                    </div>
                  )}
                </div>

                {catTreeOpen && (
                <div className="mt-4 space-y-4 border-t border-black/[0.06] pt-4">
                {/* Section Filter Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {SECTIONS.map((sec) => (
                      <button
                        key={sec.key}
                        type="button"
                        onClick={() => setSelectedSection(sec.key)}
                        className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                          selectedSection === sec.key
                            ? 'bg-ruby-700 text-white shadow-apple-sm'
                            : 'text-apple-muted hover:bg-apple-surface hover:text-apple-ink'
                        }`}
                      >
                        {sec.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingCat(null);
                      setDefaultParentId(null);
                      setCatModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-ruby-700 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-ruby-800 transition-colors"
                  >
                    <FolderPlus className="h-4 w-4" />
                    <span>Thêm chuyên mục gốc</span>
                  </button>
                </div>

                {loadingCats ? (
                  <div className="space-y-2.5">
                    {[1, 2, 3].map((n) => (
                      <div key={n} className="h-14 rounded-xl bg-apple-surface animate-pulse" />
                    ))}
                  </div>
                ) : categories.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-black/[0.15] bg-apple-surface/30 py-10 text-center">
                    <p className="text-[14px] font-medium text-apple-ink">
                      Chưa có chuyên mục con nào cho phân khu này
                    </p>
                  </div>
                ) : (
                  <CategoryAdminTree
                    nodes={categories}
                    collapsedIds={collapsedCatIds}
                    onToggleCollapse={toggleCatCollapse}
                    onAddChild={(parentId) => {
                      setEditingCat(null);
                      setDefaultParentId(parentId);
                      setCatModalOpen(true);
                    }}
                    onEdit={(cat) => {
                      setEditingCat(cat);
                      setDefaultParentId(cat.parent_id || null);
                      setCatModalOpen(true);
                    }}
                    onDelete={handleDeleteCategory}
                  />
                )}
                </div>
                )}
              </div>
            </div>
          )}

          {/* ================= MODULE 4: FEATURED & QUOTE ================= */}
          {activeModule === 'banners' && <CmsBannerManager allBooks={allBooks} />}

          {/* ================= MODULE 5: AUDIT LOG ================= */}
          {activeModule === 'audit' && <CmsAuditLogPanel />}
        </main>
      </div>

      {/* CMS Modals */}
      <CategoryFormModal
        open={catModalOpen}
        section={selectedSection}
        categories={categories}
        editing={editingCat}
        defaultParentId={defaultParentId}
        onClose={() => setCatModalOpen(false)}
      />

      <ResourceFormModal
        open={resModalOpen}
        defaultSection={selectedSection}
        editing={editingRes}
        onClose={() => setResModalOpen(false)}
      />
    </div>
  );
}
