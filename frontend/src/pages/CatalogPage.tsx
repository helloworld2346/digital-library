import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  LayoutGrid,
  List,
  Play,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { SECTIONS, type Category, type Section } from '../types/api';
import {
  useCategories,
  usePaginatedResources,
  type ResourceSort,
} from '../api/library';
import { formatDuration } from '../data/mockLibrary';
import { Pagination } from '../components/common/Pagination';
import { CustomSelect, type SelectOption } from '../components/common/CustomSelect';
import { CircuitDivider } from '../components/common/CircuitDivider';

const PAGE_SIZE_OPTIONS = [12, 24, 48];

const CATALOG_SORT_OPTIONS: SelectOption<ResourceSort>[] = [
  { value: 'newest', label: 'Mới cập nhật' },
  { value: 'views', label: 'Đọc nhiều nhất' },
  { value: 'title', label: 'Tên A-Z' },
];

const CATALOG_PAGE_SIZE_OPTIONS: SelectOption<string>[] = PAGE_SIZE_OPTIONS.map((size) => ({
  value: String(size),
  label: `${size} mục / trang`,
}));

function hasDescendant(cat: Category, targetId: string | null): boolean {
  if (!targetId || !cat.children) return false;
  return cat.children.some((c) => c.id === targetId || hasDescendant(c, targetId));
}

function CatalogCategoryItem({
  category,
  index,
  depth = 0,
  selectedId,
  expandedIds,
  onToggleExpand,
  onSelect,
}: {
  category: Category;
  index: number;
  depth?: number;
  selectedId: string | null;
  expandedIds: Record<string, boolean>;
  onToggleExpand: (id: string) => void;
  onSelect: (id: string) => void;
}) {
  const isSelected = selectedId === category.id;
  const hasChildren = Boolean(category.children && category.children.length > 0);
  const isExpanded = Boolean(expandedIds[category.id]) || hasDescendant(category, selectedId);
  const code = String(index + 1).padStart(2, '0');
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          if (hasChildren) {
            onToggleExpand(category.id);
          }
          onSelect(category.id);
        }}
        style={{ marginLeft: `${depth * 12}px`, width: depth > 0 ? `calc(100% - ${depth * 12}px)` : undefined }}
        className={`group flex w-full items-center justify-between gap-2.5 rounded-md border px-2.5 py-2 text-left text-[13.5px] transition-all duration-150 ${
          isSelected
            ? 'border-ruby-700/40 bg-gradient-to-r from-[#FFF7F7] via-white to-[#FFFBEB] font-semibold text-ruby-700 shadow-[0_2px_8px_-2px_rgba(185,28,28,0.14)]'
            : 'border-black/[0.06] bg-white/80 font-medium text-apple-ink/85 hover:border-amber-500/45 hover:bg-gradient-to-r hover:from-[#FFFBF2] hover:to-white hover:text-[#991B1B] hover:shadow-apple-sm'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {depth === 0 ? (
            <span
              className={`inline-flex h-5 min-w-[24px] shrink-0 items-center justify-center rounded-[4px] px-1 font-mono text-[10.5px] font-bold transition-colors ${
                isSelected
                  ? 'bg-ruby-700 text-[#FDE68A]'
                  : 'bg-apple-surface text-apple-muted group-hover:bg-amber-500/15 group-hover:text-amber-800'
              }`}
            >
              {code}
            </span>
          ) : (
            <span
              className={`h-1.5 w-1.5 shrink-0 rotate-45 transition-colors ${
                isSelected ? 'bg-ruby-700' : 'bg-black/20 group-hover:bg-amber-600'
              }`}
            />
          )}
          <span className="truncate">{category.name}</span>
        </div>
        {hasChildren ? (
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
              isExpanded ? 'rotate-180 text-ruby-700' : 'text-apple-muted/60 group-hover:text-amber-700'
            }`}
          />
        ) : (
          <ChevronRight
            className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 ${
              isSelected
                ? 'text-ruby-700'
                : 'text-apple-muted/45 group-hover:text-amber-700'
            }`}
          />
        )}
      </button>
      {hasChildren && isExpanded && (
        <div className="mt-0.5 space-y-0.5">
          {category.children!.map((child, childIdx) => (
            <CatalogCategoryItem
              key={child.id}
              category={child}
              index={childIdx}
              depth={depth + 1}
              selectedId={selectedId}
              expandedIds={expandedIds}
              onToggleExpand={onToggleExpand}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function CatalogPage() {
  const navigate = useNavigate();
  const { section: rawSection } = useParams<{ section: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const sectionMeta =
    SECTIONS.find((s) => s.key === rawSection) ?? SECTIONS[0];
  const section: Section = sectionMeta.key;

  const initialCat = searchParams.get('category');
  const initialSort = (searchParams.get('sort') as ResourceSort) || 'newest';

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(initialCat);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<ResourceSort>(
    ['newest', 'views', 'title'].includes(initialSort) ? initialSort : 'newest'
  );
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(
    section === 'documents' ? 'list' : 'grid'
  );
  const [pageSize, setPageSize] = useState(12);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSelectedCategoryId(searchParams.get('category'));
    const nextSort = searchParams.get('sort') as ResourceSort | null;
    if (nextSort && ['newest', 'views', 'title'].includes(nextSort)) {
      setSort(nextSort);
    }
    setViewMode(section === 'documents' ? 'list' : 'grid');
    setPage(1);
  }, [section, searchParams]);

  const { data: categories = [] } = useCategories(section);
  const { data: paged, isLoading } = usePaginatedResources({
    section,
    categoryId: selectedCategoryId,
    q: query,
    sort,
    page,
    pageSize,
  });

  const items = paged?.items ?? [];
  const totalItems = paged?.total ?? 0;
  const totalPages = paged?.totalPages ?? 1;

  const handleSelectCategory = (catId: string | null) => {
    setSelectedCategoryId(catId);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (catId) next.set('category', catId);
    else next.delete('category');
    setSearchParams(next, { replace: true });
  };

  return (
    <main
      className="relative min-h-[75vh] overflow-hidden py-7 sm:py-9"
      style={{
        backgroundColor: '#F7F8FA',
        backgroundImage:
          'radial-gradient(rgba(15, 23, 42, 0.055) 1px, transparent 1px), radial-gradient(circle at 12% 10%, rgba(185, 28, 28, 0.055), transparent 40%), radial-gradient(circle at 88% 25%, rgba(217, 119, 6, 0.065), transparent 42%)',
        backgroundSize: '24px 24px, 100% 100%, 100% 100%',
      }}
    >
      {/* Subtle Heritage Trong Dong Watermark */}
      <img
        src="/assets/trong-dong.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 top-8 h-[420px] w-[420px] select-none object-contain opacity-[0.04]"
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Breadcrumb */}
        <nav className="mb-4 flex items-center gap-1.5 text-[13px] text-apple-muted" aria-label="Điều hướng">
          <Link to="/" className="hover:text-ruby-700 transition-colors">
            Trang chủ
          </Link>
          <ChevronRight className="h-3.5 w-3.5 opacity-60" />
          <span className="font-medium text-apple-ink">Kho {sectionMeta.label}</span>
        </nav>

        {/* Unified 2-Column Catalog Workspace */}
        <div className="grid grid-cols-1 rounded-lg border border-black/[0.08] bg-white shadow-apple-sm lg:grid-cols-12">
          {/* Left Category Sidebar (aligned flush with toolbar top) */}
          <aside className="border-b border-black/[0.06] bg-[#FAFAFB]/80 p-4 lg:col-span-3 lg:rounded-l-lg lg:border-b-0 lg:border-r">
            <div className="lg:sticky lg:top-[78px]">
              <div className="pb-2">
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-ruby-700">
                      Phân loại
                    </span>
                    <h2 className="mt-0.5 text-[15.5px] font-semibold tracking-tight text-apple-ink">
                      Danh mục {sectionMeta.label}
                    </h2>
                  </div>
                  <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-ruby-700 ring-1 ring-black/[0.06]">
                    {String(categories.length).padStart(2, '0')}
                  </span>
                </div>
                <CircuitDivider idPrefix="catalog" />
              </div>

              <div className="relative z-10 mt-2.5 space-y-1">
                <button
                  type="button"
                  onClick={() => handleSelectCategory(null)}
                  className={`group flex w-full items-center justify-between gap-2.5 rounded-md border px-2.5 py-2 text-left text-[13.5px] transition-all duration-150 ${
                    selectedCategoryId === null
                      ? 'border-ruby-700/40 bg-gradient-to-r from-[#FFF7F7] via-white to-[#FFFBEB] font-semibold text-ruby-700 shadow-[0_2px_8px_-2px_rgba(185,28,28,0.14)]'
                      : 'border-black/[0.06] bg-white/80 font-medium text-apple-ink/85 hover:border-amber-500/45 hover:bg-gradient-to-r hover:from-[#FFFBF2] hover:to-white hover:text-[#991B1B] hover:shadow-apple-sm'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`inline-flex h-5 min-w-[24px] shrink-0 items-center justify-center rounded-[4px] px-1 font-mono text-[10.5px] font-bold transition-colors ${
                        selectedCategoryId === null
                          ? 'bg-ruby-700 text-[#FDE68A]'
                          : 'bg-apple-surface text-apple-muted group-hover:bg-amber-500/15 group-hover:text-amber-800'
                      }`}
                    >
                      00
                    </span>
                    <span className="truncate">Tất cả ({totalItems})</span>
                  </div>
                  <ChevronRight
                    className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 ${
                      selectedCategoryId === null
                        ? 'text-ruby-700'
                        : 'text-apple-muted/45 group-hover:text-amber-700'
                    }`}
                  />
                </button>

                {categories.map((cat, idx) => (
                  <CatalogCategoryItem
                    key={cat.id}
                    category={cat}
                    index={idx}
                    selectedId={selectedCategoryId}
                    expandedIds={expandedIds}
                    onToggleExpand={toggleExpand}
                    onSelect={(id) => handleSelectCategory(id)}
                  />
                ))}
              </div>
            </div>
          </aside>

          {/* Right: Integrated Toolbar + Grid/List + Pagination */}
          <div className="flex flex-col lg:col-span-9">
            {/* Flush Top Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-black/[0.06] px-4 py-3 sm:px-5">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-apple-muted" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder={`Tìm theo tên, tác giả, số hiệu trong ${sectionMeta.label.toLowerCase()}...`}
                  className="h-9 w-full rounded-lg border border-black/[0.08] bg-apple-surface/80 pl-9 pr-3 text-[13px] text-apple-ink placeholder:text-apple-muted focus:border-ruby-700/40 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <CustomSelect
                  value={sort}
                  options={CATALOG_SORT_OPTIONS}
                  onChange={(val) => {
                    setSort(val);
                    setPage(1);
                  }}
                  ariaLabel="Sắp xếp tài nguyên"
                  icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
                  className="w-44"
                  align="right"
                  size="sm"
                />

                <CustomSelect
                  value={String(pageSize)}
                  options={CATALOG_PAGE_SIZE_OPTIONS}
                  onChange={(val) => {
                    setPageSize(Number(val));
                    setPage(1);
                  }}
                  ariaLabel="Số mục mỗi trang"
                  className="w-36"
                  align="right"
                  size="sm"
                />

                <div className="inline-flex rounded-lg border border-black/[0.08] bg-apple-surface p-0.5">
                  <button
                    type="button"
                    aria-label="Hiển thị dạng lưới"
                    onClick={() => setViewMode('grid')}
                    className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                      viewMode === 'grid'
                        ? 'bg-white text-ruby-700 shadow-sm'
                        : 'text-apple-muted hover:text-apple-ink'
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Hiển thị dạng danh sách"
                    onClick={() => setViewMode('list')}
                    className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                      viewMode === 'list'
                        ? 'bg-white text-ruby-700 shadow-sm'
                        : 'text-apple-muted hover:text-apple-ink'
                    }`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Results */}
            <div className="flex-1 p-4 sm:p-5">
            {isLoading ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-64 rounded-lg border border-black/[0.06] bg-white animate-pulse"
                  />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="flex h-60 flex-col items-center justify-center rounded-lg border border-dashed border-black/[0.12] bg-white p-6 text-center">
                <p className="text-[15px] font-semibold text-apple-ink">
                  Không tìm thấy tài nguyên phù hợp
                </p>
                <p className="mt-1 text-[13px] text-apple-muted">
                  Thử chọn chuyên mục khác hoặc xóa từ khóa tìm kiếm.
                </p>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(`/resource/${item.id}`)}
                    className="group flex flex-col rounded-md border border-black/[0.07] bg-apple-surface/35 p-3 text-left transition-all duration-200 ease-apple hover:-translate-y-0.5 hover:border-ruby-700/25 hover:bg-white hover:shadow-apple-sm"
                  >
                    <div
                      className={`relative w-full overflow-hidden rounded-md border border-black/[0.06] bg-apple-surface ${
                        item.section === 'videos' ? 'aspect-[16/9]' : 'aspect-[3/4.1]'
                      }`}
                    >
                      {item.cover_url ? (
                        <img
                          src={item.cover_url}
                          alt={item.title}
                          className="h-full w-full object-cover transition-transform duration-500 ease-apple group-hover:scale-[1.04]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-ruby-700/60">
                          {item.section === 'documents' ? (
                            <FileText className="h-10 w-10" />
                          ) : (
                            <BookOpen className="h-10 w-10" />
                          )}
                        </div>
                      )}
                      {item.section === 'videos' && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white ring-1 ring-white/40 transition-transform group-hover:scale-110 group-hover:bg-ruby-700">
                            <Play className="ml-0.5 h-4 w-4 fill-white" />
                          </span>
                        </div>
                      )}
                      {item.duration_seconds > 0 && (
                        <span className="absolute bottom-1.5 right-1.5 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] text-white">
                          {formatDuration(item.duration_seconds)}
                        </span>
                      )}
                    </div>
                    <p className="mt-3 truncate text-[11px] font-semibold text-ruby-700">
                      {item.category_name || sectionMeta.label}
                    </p>
                    <h3 className="mt-0.5 line-clamp-2 text-[13.5px] font-semibold leading-snug text-apple-ink group-hover:text-ruby-700 transition-colors">
                      {item.title}
                    </h3>
                    <p className="mt-auto pt-2 truncate text-[12px] text-apple-muted">
                      {item.author}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-apple-muted">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3 w-3" />
                        {(item.view_count || 0).toLocaleString('vi-VN')}
                      </span>
                      {item.publish_year && <span>- {item.publish_year}</span>}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(`/resource/${item.id}`)}
                    className="group flex w-full items-start gap-4 rounded-md border border-black/[0.07] bg-apple-surface/35 p-4 text-left transition-all duration-200 ease-apple hover:border-ruby-700/25 hover:bg-white hover:shadow-apple-sm"
                  >
                    {item.section === 'documents' || !item.cover_url ? (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-ruby-50 text-ruby-700">
                        <FileText className="h-5 w-5" />
                      </div>
                    ) : (
                      <div className="h-20 w-14 shrink-0 overflow-hidden rounded-md border border-black/[0.08] bg-apple-surface">
                        <img
                          src={item.cover_url}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[12px]">
                        {item.doc_number && (
                          <span className="rounded bg-apple-surface px-2 py-0.5 font-mono text-[11.5px] font-semibold text-apple-ink">
                            {item.doc_number}
                          </span>
                        )}
                        <span className="font-semibold text-ruby-700">
                          {item.category_name || sectionMeta.label}
                        </span>
                        {item.issued_date && (
                          <span className="inline-flex items-center gap-1 text-apple-muted">
                            <Calendar className="h-3.5 w-3.5" />
                            {item.issued_date}
                          </span>
                        )}
                        {item.duration_seconds > 0 && (
                          <span className="inline-flex items-center gap-1 text-apple-muted">
                            <Clock className="h-3.5 w-3.5" />
                            {formatDuration(item.duration_seconds)}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 text-[15px] font-semibold text-apple-ink group-hover:text-ruby-700 transition-colors">
                        {item.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-[13px] text-apple-muted">
                        {item.summary}
                      </p>
                      <div className="mt-2 flex items-center gap-3 text-[12px] text-apple-muted">
                        <span>{item.issuing_agency || item.author}</span>
                        <span>-</span>
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5" />
                          {(item.view_count || 0).toLocaleString('vi-VN')} lượt xem
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
            </div>

            {/* Integrated Pagination Footer */}
            <div className="border-t border-black/[0.06] px-4 py-3 sm:px-5">
              <Pagination
                page={page}
                totalPages={totalPages}
                totalItems={totalItems}
                pageSize={pageSize}
                onPageChange={(nextPage) => {
                  setPage(nextPage);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
