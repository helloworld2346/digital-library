import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  FolderTree,
  LayoutGrid,
  List,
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

function CatalogCategoryItem({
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
        className={`group flex w-full items-center justify-between rounded-lg pr-3 py-2 text-left text-[13.5px] transition-colors ${
          isSelected
            ? 'bg-ruby-700 font-semibold text-white shadow-apple-sm'
            : 'text-apple-ink/85 hover:bg-black/[0.04] hover:text-ruby-700'
        }`}
      >
        <span className="truncate">{category.name}</span>
        <ChevronRight
          className={`h-3.5 w-3.5 shrink-0 ${
            isSelected ? 'text-amber-200' : 'text-apple-muted/60 group-hover:text-ruby-700'
          }`}
        />
      </button>
      {category.children && category.children.length > 0 && (
        <div className="mt-0.5 space-y-0.5">
          {category.children.map((child) => (
            <CatalogCategoryItem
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

export function CatalogPage() {
  const navigate = useNavigate();
  const { section: rawSection } = useParams<{ section: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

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
    <main className="min-h-[70vh] bg-apple-surface/55 py-10">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Top Breadcrumb + Section Switcher */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-apple-muted hover:text-ruby-700 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Trang chủ</span>
            </Link>
            <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-apple-ink">
              Kho {sectionMeta.label}
            </h1>
            <p className="mt-1 text-[14px] text-apple-muted">{sectionMeta.shortDesc}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {SECTIONS.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => navigate(`/library/${s.key}`)}
                className={`rounded-lg px-3.5 py-2 text-[13px] font-medium whitespace-nowrap transition-all ${
                  s.key === section
                    ? 'bg-ruby-700 text-white shadow-apple-sm'
                    : 'border border-black/[0.08] bg-white text-apple-ink/80 hover:border-ruby-700/30 hover:text-ruby-700'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main 2-Column Scalable Catalog Layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Sticky Category Tree */}
          <aside className="lg:col-span-3">
            <div className="sticky top-[92px] rounded-xl border border-black/[0.08] bg-white p-4 shadow-apple-sm">
              <div className="mb-3 flex items-center gap-2 px-2 text-[11.5px] font-semibold uppercase tracking-wider text-apple-muted">
                <FolderTree className="h-3.5 w-3.5 text-ruby-700" />
                <span>Chuyên mục {sectionMeta.label}</span>
              </div>

              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => handleSelectCategory(null)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13.5px] transition-colors ${
                    selectedCategoryId === null
                      ? 'bg-ruby-700 font-semibold text-white shadow-apple-sm'
                      : 'text-apple-ink/85 hover:bg-black/[0.04] hover:text-ruby-700'
                  }`}
                >
                  <span>Tất cả ({totalItems})</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>

                {categories.map((cat) => (
                  <CatalogCategoryItem
                    key={cat.id}
                    category={cat}
                    selectedId={selectedCategoryId}
                    onSelect={(id) => handleSelectCategory(id)}
                  />
                ))}
              </div>
            </div>
          </aside>

          {/* Right: Filter Bar + Grid/List + Pagination */}
          <div className="lg:col-span-9 space-y-5">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/[0.08] bg-white p-3.5 shadow-apple-sm">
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
            {isLoading ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-64 rounded-xl border border-black/[0.06] bg-white animate-pulse"
                  />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="flex h-60 flex-col items-center justify-center rounded-xl border border-dashed border-black/[0.12] bg-white p-6 text-center">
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
                    className="group flex flex-col rounded-xl border border-black/[0.08] bg-white p-3 text-left shadow-apple-sm transition-all duration-200 ease-apple hover:-translate-y-1 hover:border-ruby-700/25 hover:shadow-apple-md"
                  >
                    <div className="relative aspect-[3/4.1] w-full overflow-hidden rounded-lg border border-black/[0.06] bg-apple-surface">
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
                      {item.duration_seconds > 0 && (
                        <span className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[10.5px] text-white">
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
                    className="group flex w-full items-start gap-4 rounded-xl border border-black/[0.08] bg-white p-4 text-left shadow-apple-sm transition-all duration-200 ease-apple hover:-translate-y-0.5 hover:border-ruby-700/25 hover:shadow-apple-md"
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

            {/* Pagination Footer */}
            <div className="rounded-xl border border-black/[0.08] bg-white px-5 py-3.5 shadow-apple-sm">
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
