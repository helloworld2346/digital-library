import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  FolderTree,
  ChevronRight,
  Search,
  Clock,
  FileText,
  BookOpen,
  Play,
  Headphones,
  ArrowUpRight,
  LayoutGrid,
  Eye,
} from 'lucide-react';
import { SECTIONS, type Category, type Resource } from '../../types/api';
import { useUIStore } from '../../store/uiStore';
import {
  useCategories,
  usePaginatedResources,
  type ResourceSort,
} from '../../api/library';
import { formatDuration } from '../../data/mockLibrary';
import { Pagination } from '../common/Pagination';
import { CustomSelect, type SelectOption } from '../common/CustomSelect';

const DRAWER_PAGE_SIZE = 6;

const SORT_OPTIONS: SelectOption<ResourceSort>[] = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'views', label: 'Đọc nhiều nhất' },
  { value: 'title', label: 'Tên A-Z' },
];

function CategoryTreeItem({
  category,
  depth = 0,
  selectedId,
  onSelect,
}: {
  category: Category;
  depth?: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const isSelected = selectedId === category.id;
  return (
    <div>
      <button
        type="button"
        onClick={() => onSelect(category.id)}
        style={{ paddingLeft: `${12 + depth * 14}px` }}
        className={`group flex w-full items-center justify-between rounded-lg pr-2.5 py-2 text-left text-[13.5px] transition-all duration-150 ${
          isSelected
            ? 'bg-ruby-50 font-semibold text-ruby-700'
            : 'text-apple-ink/85 hover:bg-black/[0.04] hover:text-apple-ink'
        }`}
      >
        <span className="truncate">{category.name}</span>
        <ChevronRight
          className={`h-3.5 w-3.5 shrink-0 transition-transform ${
            isSelected
              ? 'text-ruby-700 translate-x-0.5'
              : 'text-apple-muted/60 group-hover:translate-x-0.5'
          }`}
        />
      </button>
      {category.children && category.children.length > 0 && (
        <div className="mt-0.5 space-y-0.5">
          {category.children.map((child) => (
            <CategoryTreeItem
              key={child.id}
              category={child}
              depth={depth + 1}
              selectedId={selectedId}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function DrawerResourceRow({
  item,
  onOpen,
}: {
  item: Resource;
  onOpen: (item: Resource) => void;
}) {
  const isDoc = item.section === 'documents';
  const isMedia = item.section === 'audio' || item.section === 'videos';

  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className="group flex w-full items-start gap-3.5 rounded-xl border border-black/[0.07] bg-white p-3.5 text-left shadow-apple-sm transition-all duration-200 ease-apple hover:-translate-y-0.5 hover:border-ruby-700/25 hover:shadow-apple-md"
    >
      {isDoc ? (
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-ruby-50 text-ruby-700">
          <FileText className="h-5 w-5" strokeWidth={1.75} />
        </div>
      ) : (
        <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-md bg-apple-surface border border-black/[0.06]">
          {item.cover_url ? (
            <img
              src={item.cover_url}
              alt={item.title}
              className="h-full w-full object-cover transition-transform duration-300 ease-apple group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-apple-muted">
              <BookOpen className="h-5 w-5" />
            </div>
          )}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-apple-muted">
          {item.category_name && (
            <span className="font-medium text-ruby-700">{item.category_name}</span>
          )}
          {item.doc_number && (
            <span className="rounded bg-apple-surface px-1.5 py-0.5 font-mono text-[11px] text-apple-ink">
              {item.doc_number}
            </span>
          )}
          {isMedia && item.duration_seconds > 0 && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatDuration(item.duration_seconds)}
            </span>
          )}
          {item.view_count > 0 && (
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3 w-3" />
              {item.view_count.toLocaleString('vi-VN')}
            </span>
          )}
        </div>

        <h4 className="mt-1 line-clamp-2 text-[14px] font-semibold leading-snug text-apple-ink group-hover:text-ruby-700 transition-colors">
          {item.title}
        </h4>

        <p className="mt-1 line-clamp-1 text-[12.5px] text-apple-muted">
          {item.issuing_agency ? `${item.issuing_agency} - ` : ''}
          {item.author}
        </p>
      </div>

      <div className="mt-1 shrink-0 text-apple-muted/60 group-hover:text-ruby-700 transition-colors">
        {item.section === 'audio' ? (
          <Headphones className="h-4 w-4" />
        ) : item.section === 'videos' ? (
          <Play className="h-4 w-4" />
        ) : (
          <ArrowUpRight className="h-4 w-4" />
        )}
      </div>
    </button>
  );
}

export function SidebarDrawer() {
  const navigate = useNavigate();
  const {
    activeDrawerSection,
    selectedCategoryId,
    setSelectedCategoryId,
    closeDrawer,
  } = useUIStore();
  const [drawerQuery, setDrawerQuery] = useState('');
  const [sort, setSort] = useState<ResourceSort>('newest');
  const [page, setPage] = useState(1);

  const sectionMeta = SECTIONS.find((s) => s.key === activeDrawerSection);

  const { data: categories = [], isLoading: loadingCats } = useCategories(activeDrawerSection);
  const { data: paged, isLoading: loadingRes } = usePaginatedResources({
    section: activeDrawerSection ?? undefined,
    categoryId: selectedCategoryId,
    q: drawerQuery,
    sort,
    page,
    pageSize: DRAWER_PAGE_SIZE,
    enabled: Boolean(activeDrawerSection),
  });

  const resources = paged?.items ?? [];
  const totalItems = paged?.total ?? 0;
  const totalPages = paged?.totalPages ?? 1;

  useEffect(() => {
    setDrawerQuery('');
    setSort('newest');
    setPage(1);
  }, [activeDrawerSection]);

  useEffect(() => {
    setPage(1);
  }, [selectedCategoryId, drawerQuery, sort]);

  // Lock background page scroll while SidebarDrawer is open
  useEffect(() => {
    if (!activeDrawerSection) return;
    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
    };
  }, [activeDrawerSection]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && activeDrawerSection) {
        closeDrawer();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDrawerSection, closeDrawer]);

  if (!activeDrawerSection || !sectionMeta) return null;

  const openFullCatalog = () => {
    const query = selectedCategoryId ? `?category=${encodeURIComponent(selectedCategoryId)}` : '';
    closeDrawer();
    navigate(`/library/${activeDrawerSection}${query}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Ngăn kéo danh mục ${sectionMeta.label}`}
    >
      {/* Translucent Backdrop */}
      <div
        onClick={closeDrawer}
        className="fixed inset-0 bg-black/25 backdrop-blur-[2px] transition-opacity"
      />

      {/* Slide-over Panel */}
      <div className="relative z-10 flex h-full w-full max-w-5xl flex-col glass-surface-strong border-l border-black/[0.08] shadow-apple-lg">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.08] px-6 py-4 bg-white/85">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ruby-700">
              Tra cứu nhanh theo phân khu
            </p>
            <h2 className="text-xl font-semibold tracking-tight text-apple-ink">
              {sectionMeta.label}
            </h2>
            <p className="text-[13px] text-apple-muted">{sectionMeta.shortDesc}</p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={openFullCatalog}
              className="inline-flex items-center gap-1.5 rounded-lg bg-ruby-700 px-3.5 py-2 text-[13px] font-medium text-white shadow-apple-sm hover:bg-ruby-800 transition-colors"
            >
              <LayoutGrid className="h-4 w-4" />
              <span>Mở trang kho đầy đủ</span>
            </button>

            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Đóng ngăn kéo"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-black/[0.08] bg-white text-apple-muted hover:text-apple-ink hover:bg-apple-surface transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body: Left Dynamic Category Tree + Right Filtered & Paginated Resources */}
        <div className="flex flex-1 min-h-0 flex-col md:flex-row">
          {/* Left: Category Tree (Read-only on Public UI; Managed via CMS) */}
          <aside className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-black/[0.08] bg-apple-surface/65 p-4 overflow-y-auto overscroll-contain">
            <div className="mb-2.5 flex items-center gap-2 px-2 text-[11.5px] font-semibold uppercase tracking-wider text-apple-muted">
              <FolderTree className="h-3.5 w-3.5 text-ruby-700" />
              <span>Chuyên mục con</span>
            </div>

            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => setSelectedCategoryId(null)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13.5px] transition-colors ${
                  selectedCategoryId === null
                    ? 'bg-ruby-50 font-semibold text-ruby-700'
                    : 'text-apple-ink/85 hover:bg-black/[0.04]'
                }`}
              >
                <span>Tất cả {sectionMeta.label.toLowerCase()}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>

              {loadingCats ? (
                <div className="space-y-2 p-2">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-8 rounded-lg bg-black/[0.05] animate-pulse" />
                  ))}
                </div>
              ) : (
                categories.map((cat) => (
                  <CategoryTreeItem
                    key={cat.id}
                    category={cat}
                    selectedId={selectedCategoryId}
                    onSelect={(id) => setSelectedCategoryId(id)}
                  />
                ))
              )}
            </div>
          </aside>

          {/* Right: Filtered & Paginated Resource List */}
          <div className="flex flex-1 flex-col min-h-0 bg-white/80">
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-black/[0.06] px-5 py-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-apple-muted" />
                <input
                  type="text"
                  value={drawerQuery}
                  onChange={(e) => setDrawerQuery(e.target.value)}
                  placeholder={`Lọc nhanh trong ${sectionMeta.label.toLowerCase()}...`}
                  className="h-9 w-full rounded-lg border border-black/[0.08] bg-apple-surface/80 pl-9 pr-3 text-[13px] text-apple-ink placeholder:text-apple-muted focus:border-ruby-700/40 focus:bg-white focus:outline-none"
                />
              </div>

              <CustomSelect
                value={sort}
                options={SORT_OPTIONS}
                onChange={(val) => setSort(val)}
                ariaLabel="Sắp xếp tài nguyên"
                className="w-44 shrink-0"
                align="right"
                size="sm"
              />
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-5">
              {loadingRes ? (
                <div className="grid grid-cols-1 gap-3">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-24 rounded-xl border border-black/[0.06] bg-apple-surface/60 animate-pulse"
                    />
                  ))}
                </div>
              ) : resources.length === 0 ? (
                <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-black/[0.12] text-center px-6">
                  <p className="text-[14px] font-medium text-apple-ink">
                    Chưa có tài nguyên trong chuyên mục này
                  </p>
                  <p className="mt-1 text-[12.5px] text-apple-muted">
                    Tài nguyên mới sẽ hiển thị ngay khi được xuất bản từ Cổng Quản trị CMS.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {resources.map((item) => (
                    <DrawerResourceRow
                      key={item.id}
                      item={item}
                      onOpen={(r) => {
                        closeDrawer();
                        navigate(`/resource/${r.id}`);
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Drawer Pagination Footer */}
            {totalItems > 0 && (
              <div className="border-t border-black/[0.08] bg-white/90 px-5 py-3">
                <Pagination
                  compact
                  page={page}
                  totalPages={totalPages}
                  totalItems={totalItems}
                  pageSize={DRAWER_PAGE_SIZE}
                  onPageChange={setPage}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
