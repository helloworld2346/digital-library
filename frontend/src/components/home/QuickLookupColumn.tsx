import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronDown, ChevronRight, Layers } from 'lucide-react';
import { useCategories } from '../../api/library';
import { SECTIONS, type Category } from '../../types/api';
import { useUIStore } from '../../store/uiStore';
import { CircuitDivider } from '../common/CircuitDivider';

function CategoryList({
  categories,
  depth = 0,
  selectedCategoryId,
  expandedIds,
  onToggleExpand,
  onSelect,
}: {
  categories: Category[];
  depth?: number;
  selectedCategoryId: string | null;
  expandedIds: Record<string, boolean>;
  onToggleExpand: (id: string) => void;
  onSelect: (categoryId: string) => void;
}) {
  return (
    <div className={depth === 0 ? 'space-y-1 px-2.5 py-2.5' : 'space-y-0.5'}>
      {categories.map((cat, idx) => {
        const isSelected = selectedCategoryId === cat.id;
        const hasChildren = Boolean(cat.children && cat.children.length > 0);
        const isExpanded = Boolean(expandedIds[cat.id]);
        const code = String(idx + 1).padStart(2, '0');
        return (
          <div key={cat.id}>
            <button
              type="button"
              onClick={() => {
                if (hasChildren) {
                  onToggleExpand(cat.id);
                } else {
                  onSelect(cat.id);
                }
              }}
              style={{ marginLeft: `${depth * 12}px`, width: depth > 0 ? `calc(100% - ${depth * 12}px)` : undefined }}
              className={`group flex w-full items-center justify-between gap-2.5 rounded-md border px-2.5 py-2 text-left text-[13.5px] transition-all duration-150 ${
                isSelected || (hasChildren && isExpanded)
                  ? 'border-ruby-700/40 bg-gradient-to-r from-[#FFF7F7] via-white to-[#FFFBEB] font-semibold text-ruby-700 shadow-[0_2px_8px_-2px_rgba(185,28,28,0.14)]'
                  : 'border-black/[0.06] bg-white/80 font-medium text-apple-ink/85 hover:border-amber-500/45 hover:bg-gradient-to-r hover:from-[#FFFBF2] hover:to-white hover:text-[#991B1B] hover:shadow-apple-sm'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {depth === 0 ? (
                  <span
                    className={`inline-flex h-5 min-w-[24px] shrink-0 items-center justify-center rounded-[4px] px-1 font-mono text-[10.5px] font-bold transition-colors ${
                      isSelected || (hasChildren && isExpanded)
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
                <span className="truncate">{cat.name}</span>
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
                <CategoryList
                  categories={cat.children!}
                  depth={depth + 1}
                  selectedCategoryId={selectedCategoryId}
                  expandedIds={expandedIds}
                  onToggleExpand={onToggleExpand}
                  onSelect={onSelect}
                />
                <button
                  type="button"
                  onClick={() => onSelect(cat.id)}
                  style={{ marginLeft: `${(depth + 1) * 12}px`, width: `calc(100% - ${(depth + 1) * 12}px)` }}
                  className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[12px] font-medium text-ruby-700/85 hover:bg-ruby-50 hover:text-ruby-700 transition-colors"
                >
                  <span className="truncate">Tất cả trong {cat.name}</span>
                  <ArrowRight className="h-3 w-3 shrink-0" />
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function QuickLookupColumn() {
  const navigate = useNavigate();
  const activeSection = useUIStore((s) => s.activeHomeSection);
  const selectedCategoryId = useUIStore((s) => s.selectedCategoryId);
  const { data: categories = [], isLoading } = useCategories(activeSection);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const sectionMeta = SECTIONS.find((s) => s.key === activeSection) || SECTIONS[0];

  return (
    <div className="flex flex-col bg-[#FAFAFB]/70 lg:rounded-l-lg">
      <div className="border-b border-black/[0.06] px-3.5 pt-3 pb-2">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-ruby-700">
              Phân loại
            </span>
            <h2 className="mt-0.5 text-[15px] font-semibold tracking-tight text-apple-ink">
              Danh mục {sectionMeta.label}
            </h2>
          </div>
          <span className="rounded-[4px] bg-white px-2 py-0.5 font-mono text-[10.5px] font-semibold text-ruby-700 ring-1 ring-black/[0.06]">
            {String(categories.length).padStart(2, '0')}
          </span>
        </div>

        <CircuitDivider idPrefix="ql" className="mt-1.5 h-[18px] w-full overflow-visible" />
      </div>

      {/* Category List */}
      <div className="flex-1 overflow-y-auto overscroll-contain max-h-[380px]">
        {isLoading ? (
          <div className="space-y-1.5 p-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-9 rounded-md bg-black/[0.04] animate-pulse" />
            ))}
          </div>
        ) : categories.length > 0 ? (
          <CategoryList
            categories={categories}
            selectedCategoryId={selectedCategoryId}
            expandedIds={expandedIds}
            onToggleExpand={toggleExpand}
            onSelect={(catId) => navigate(`/library/${activeSection}?category=${catId}`)}
          />
        ) : (
          <div className="flex h-full min-h-[180px] flex-col items-center justify-center gap-2 px-4 text-center">
            <Layers className="h-6 w-6 text-apple-muted/50" />
            <p className="text-[12.5px] text-apple-muted">
              Chưa có chuyên mục con nào.
            </p>
          </div>
        )}
      </div>

      <div className="border-t border-black/[0.06] p-2.5">
        <button
          type="button"
          onClick={() => navigate(`/library/${activeSection}`)}
          className="flex w-full items-center justify-center gap-1.5 rounded-md border border-ruby-700/20 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-ruby-700 transition-colors hover:bg-ruby-700 hover:text-white"
        >
          <span>Xem tất cả danh mục ({categories.length})</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
