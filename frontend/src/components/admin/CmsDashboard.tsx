import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Edit3,
  Eye,
  FileText,
  FolderPlus,
  Image as ImageIcon,
  PieChart as PieChartIcon,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { SECTIONS, type Resource, type Section } from '../../types/api';

const SECTION_HEX: Record<Section, string> = {
  books: '#C81E1E',
  documents: '#F59E0B',
  videos: '#6366F1',
  audio: '#10B981',
  movements: '#EC4899',
};

const TOP_RANK_COLORS = ['#C81E1E', '#F97316', '#EAB308', '#10B981', '#6366F1'] as const;

interface CmsDashboardProps {
  allBySection: Record<Section, Resource[]>;
  totalCategories: number;
  onNavigateTab: (tab: 'resources' | 'banners' | 'navigation', section?: Section) => void;
  onQuickCreateResource: (section: Section) => void;
  onQuickCreateCategory: () => void;
  onEditResource: (res: Resource) => void;
  onPreviewResource: (id: string) => void;
}

export function CmsDashboard({
  allBySection,
  totalCategories,
  onNavigateTab,
  onQuickCreateResource,
  onQuickCreateCategory,
  onEditResource,
  onPreviewResource,
}: CmsDashboardProps) {
  const allItems: Resource[] = useMemo(
    () => [
      ...allBySection.books,
      ...allBySection.documents,
      ...allBySection.videos,
      ...allBySection.audio,
      ...allBySection.movements,
    ],
    [allBySection]
  );

  const totalResources = allItems.length;
  const totalViews = allItems.reduce((sum, item) => sum + (item.view_count || 0), 0);
  const featuredBooks = allBySection.books.filter((b) => b.is_featured);
  const totalFeatured = allItems.filter((item) => item.is_featured).length;

  // 1. Section Bar & Donut dataset
  const sectionChartData = useMemo(
    () =>
      SECTIONS.map((sec) => {
        const list = allBySection[sec.key] || [];
        const views = list.reduce((s, r) => s + (r.view_count || 0), 0);
        return {
          key: sec.key,
          name: sec.label,
          shortName:
            sec.key === 'documents'
              ? 'Tài liệu'
              : sec.key === 'audio'
                ? 'Audio'
                : sec.key === 'movements'
                  ? 'Phong trào'
                  : sec.label,
          count: list.length,
          views,
          color: SECTION_HEX[sec.key],
        };
      }),
    [allBySection]
  );

  // 2. Top 5 most-viewed horizontal bar chart dataset
  const topViewed = useMemo(
    () =>
      [...allItems]
        .sort((a, b) => (b.view_count || 0) - (a.view_count || 0))
        .slice(0, 5),
    [allItems]
  );

  const topViewedChartData = useMemo(
    () =>
      topViewed.map((item, idx) => ({
        id: item.id,
        shortTitle: item.title.length > 26 ? `${item.title.slice(0, 26)}...` : item.title,
        fullTitle: item.title,
        views: item.view_count || 0,
        section: SECTIONS.find((s) => s.key === item.section)?.label || item.section,
        color: TOP_RANK_COLORS[idx % TOP_RANK_COLORS.length],
      })),
    [topViewed]
  );

  // 3. Monthly engagement trend AreaChart computed strictly from real resources & view_count
  const monthlyTrendData = useMemo(() => {
    const bucket = new Map<
      string,
      { label: string; 'Đọc sách số': number; 'Audio & Video': number; 'Tra cứu Văn bản': number }
    >();

    for (const item of allItems) {
      const rawDate = item.published_at || item.issued_date || '';
      const d = rawDate ? new Date(rawDate) : null;
      const key =
        d && !Number.isNaN(d.getTime())
          ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
          : item.publish_year
            ? `${item.publish_year}-01`
            : 'Khác';
      const label =
        d && !Number.isNaN(d.getTime())
          ? `T${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getFullYear()).slice(-2)}`
          : item.publish_year
            ? `${item.publish_year}`
            : 'Khác';

      if (!bucket.has(key)) {
        bucket.set(key, {
          label,
          'Đọc sách số': 0,
          'Audio & Video': 0,
          'Tra cứu Văn bản': 0,
        });
      }
      const entry = bucket.get(key)!;
      const views = item.view_count || 0;
      if (item.section === 'books') {
        entry['Đọc sách số'] += views;
      } else if (item.section === 'audio' || item.section === 'videos') {
        entry['Audio & Video'] += views;
      } else {
        entry['Tra cứu Văn bản'] += views;
      }
    }

    return Array.from(bucket.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-8)
      .map(([, val]) => ({
        month: val.label,
        'Đọc sách số': val['Đọc sách số'],
        'Audio & Video': val['Audio & Video'],
        'Tra cứu Văn bản': val['Tra cứu Văn bản'],
      }));
  }, [allItems]);

  const recentItems = useMemo(
    () =>
      [...allItems]
        .sort((a, b) => (b.published_at || '').localeCompare(a.published_at || ''))
        .slice(0, 6),
    [allItems]
  );

  return (
    <div className="space-y-6">
      {/* Top 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-black/[0.08] bg-white p-5 shadow-apple-sm">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-apple-muted">Tổng tài nguyên số</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ruby-50 text-ruby-700">
              <BookOpen className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-apple-ink">
            {totalResources.toLocaleString('vi-VN')}
          </p>
          <p className="mt-1 text-[12px] text-apple-muted">
            Trải đều trên 5 phân khu thư viện
          </p>
        </div>

        <div className="rounded-xl border border-black/[0.08] bg-white p-5 shadow-apple-sm">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-apple-muted">Tổng lượt đọc &amp; tra cứu</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-apple-ink">
            {totalViews.toLocaleString('vi-VN')}
          </p>
          <p className="mt-1 text-[12px] text-apple-muted">
            Trung bình {totalResources > 0 ? Math.round(totalViews / totalResources).toLocaleString('vi-VN') : 0} lượt / ấn phẩm
          </p>
        </div>

        <div className="rounded-xl border border-black/[0.08] bg-white p-5 shadow-apple-sm">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-apple-muted">Sách trên Hero Banner</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <Sparkles className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-apple-ink">
            {featuredBooks.length}
          </p>
          <p className="mt-1 text-[12px] text-apple-muted">
            {totalFeatured} tài nguyên nổi bật toàn trang
          </p>
        </div>

        <div className="rounded-xl border border-black/[0.08] bg-white p-5 shadow-apple-sm">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-apple-muted">Chuyên mục động</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
              <BarChart3 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-apple-ink">
            {totalCategories}
          </p>
          <p className="mt-1 text-[12px] text-apple-muted">
            Đồng bộ tức thì lên Sidebar &amp; bộ lọc
          </p>
        </div>
      </div>

      {/* Quick Actions Strip */}
      <div className="rounded-xl border border-black/[0.08] bg-white p-4 shadow-apple-sm">
        <p className="mb-3 text-[11.5px] font-semibold uppercase tracking-wider text-apple-muted">
          Thao tác nhanh quản trị
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onQuickCreateResource('books')}
            className="flex items-center gap-3 rounded-lg border border-black/[0.08] bg-apple-surface/60 px-3.5 py-2.5 text-left hover:border-ruby-700/35 hover:bg-ruby-50/50 transition-colors"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ruby-700 text-white">
              <Plus className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-apple-ink">Thêm Sách mới</p>
              <p className="text-[11.5px] text-apple-muted">Tự tách bìa &amp; mục lục PDF</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onQuickCreateResource('documents')}
            className="flex items-center gap-3 rounded-lg border border-black/[0.08] bg-apple-surface/60 px-3.5 py-2.5 text-left hover:border-ruby-700/35 hover:bg-ruby-50/50 transition-colors"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white">
              <FileText className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-apple-ink">Đăng Văn bản PDF</p>
              <p className="text-[11.5px] text-apple-muted">Số hiệu, tóm tắt, tệp PDF</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('banners')}
            className="flex items-center gap-3 rounded-lg border border-black/[0.08] bg-apple-surface/60 px-3.5 py-2.5 text-left hover:border-ruby-700/35 hover:bg-ruby-50/50 transition-colors"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <ImageIcon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-apple-ink">Đổi Banner &amp; Nổi bật</p>
              <p className="text-[11.5px] text-apple-muted">Hero 3D, câu trích dẫn, ảnh đơn vị</p>
            </div>
          </button>

          <button
            type="button"
            onClick={onQuickCreateCategory}
            className="flex items-center gap-3 rounded-lg border border-black/[0.08] bg-apple-surface/60 px-3.5 py-2.5 text-left hover:border-ruby-700/35 hover:bg-ruby-50/50 transition-colors"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <FolderPlus className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-apple-ink">Thêm Chuyên mục động</p>
              <p className="text-[11.5px] text-apple-muted">Mở rộng cây phân loại</p>
            </div>
          </button>
        </div>
      </div>

      {/* Analytics Row 1: Vibrant Multi-Series AreaChart + Colorful Donut PieChart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: 6-Month Multi-Color Gradient AreaChart */}
        <div className="lg:col-span-7 rounded-xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-apple-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-black/[0.06]">
            <div>
              <h2 className="text-[16px] font-semibold text-apple-ink">
                Phân bố lượt xem theo thời gian xuất bản
              </h2>
              <p className="text-[12px] text-apple-muted">
                Tổng hợp trực tiếp từ dữ liệu tài nguyên hiện có (Sách số, Audio/Video, Văn bản)
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2.5 py-1 text-[11.5px] font-semibold text-sky-700">
              <TrendingUp className="h-3.5 w-3.5" />
              {totalViews.toLocaleString('vi-VN')} lượt xem
            </span>
          </div>

          <div className="mt-4 h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrendData} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradRead" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C81E1E" stopOpacity={0.34} />
                    <stop offset="95%" stopColor="#C81E1E" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradMedia" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradDocs" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 12, fill: '#6E6E73' }}
                  axisLine={{ stroke: 'rgba(0,0,0,0.08)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11.5, fill: '#6E6E73' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid rgba(0,0,0,0.08)',
                    boxShadow: '0 10px 28px rgba(0,0,0,0.1)',
                    fontSize: 12.5,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                <Area
                  type="monotone"
                  dataKey="Đọc sách số"
                  stroke="#C81E1E"
                  strokeWidth={2.5}
                  fill="url(#gradRead)"
                />
                <Area
                  type="monotone"
                  dataKey="Audio & Video"
                  stroke="#0EA5E9"
                  strokeWidth={2.5}
                  fill="url(#gradMedia)"
                />
                <Area
                  type="monotone"
                  dataKey="Tra cứu Văn bản"
                  stroke="#10B981"
                  strokeWidth={2.2}
                  fill="url(#gradDocs)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Donut PieChart — Library Composition by Section */}
        <div className="lg:col-span-5 rounded-xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-apple-sm flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-black/[0.06]">
            <div>
              <h2 className="text-[16px] font-semibold text-apple-ink">
                Cơ cấu tài nguyên theo phân khu
              </h2>
              <p className="text-[12px] text-apple-muted">
                Tỷ trọng ấn phẩm hiện có trong kho thư viện
              </p>
            </div>
            <PieChartIcon className="h-4 w-4 text-indigo-600" />
          </div>

          <div className="relative mt-2 h-[205px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sectionChartData}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={84}
                  paddingAngle={3}
                  cornerRadius={5}
                >
                  {sectionChartData.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} stroke="#FFFFFF" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    `${Number(value)} tài nguyên`,
                    String(name),
                  ]}
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid rgba(0,0,0,0.08)',
                    boxShadow: '0 10px 28px rgba(0,0,0,0.1)',
                    fontSize: 12.5,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Donut Center Metric */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold tracking-tight text-apple-ink">
                {totalResources}
              </span>
              <span className="text-[11px] font-medium text-apple-muted">Tài nguyên</span>
            </div>
          </div>

          {/* Interactive Color Legend Pills */}
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {sectionChartData.map((sec) => {
              const pct = totalResources > 0 ? Math.round((sec.count / totalResources) * 100) : 0;
              return (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() => onNavigateTab('resources', sec.key)}
                  className="flex items-center gap-2 rounded-lg border border-black/[0.06] bg-apple-surface/50 px-2.5 py-1.5 text-left hover:border-black/20 transition-colors"
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: sec.color }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[11.5px] font-semibold text-apple-ink">
                      {sec.shortName}
                    </p>
                    <p className="text-[10.5px] text-apple-muted">
                      {sec.count} ({pct}%)
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Analytics Row 2: Multi-Color BarChart (Views by Section) + Horizontal Top 5 BarChart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Colorful BarChart — Views by Section */}
        <div className="lg:col-span-6 rounded-xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-apple-sm">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-black/[0.06]">
            <div>
              <h2 className="text-[16px] font-semibold text-apple-ink">
                Lượt đọc &amp; truy cập theo phân khu
              </h2>
              <p className="text-[12px] text-apple-muted">
                So sánh mức độ quan tâm giữa 5 nhóm nội dung chính
              </p>
            </div>
            <BarChart3 className="h-4 w-4 text-ruby-700" />
          </div>

          <div className="mt-4 h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sectionChartData} margin={{ top: 10, right: 12, left: -6, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.06)" />
                <XAxis
                  dataKey="shortName"
                  tick={{ fontSize: 12, fill: '#1D1D1F', fontWeight: 500 }}
                  axisLine={{ stroke: 'rgba(0,0,0,0.08)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11.5, fill: '#6E6E73' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(0,0,0,0.03)' }}
                  formatter={(value: unknown) => [
                    `${Number(value).toLocaleString('vi-VN')} lượt`,
                    'Tổng lượt xem',
                  ]}
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid rgba(0,0,0,0.08)',
                    boxShadow: '0 10px 28px rgba(0,0,0,0.1)',
                    fontSize: 12.5,
                  }}
                />
                <Bar dataKey="views" radius={[8, 8, 0, 0]} maxBarSize={48}>
                  {sectionChartData.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Top 5 Most-Viewed Horizontal Colorful BarChart */}
        <div className="lg:col-span-6 rounded-xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-apple-sm">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-black/[0.06]">
            <div>
              <h2 className="text-[16px] font-semibold text-apple-ink">
                Top 5 ấn phẩm quan tâm nhiều nhất
              </h2>
              <p className="text-[12px] text-apple-muted">
                Biểu đồ xếp hạng lượt đọc, nghe và tra cứu nội bộ
              </p>
            </div>
            <Eye className="h-4 w-4 text-amber-600" />
          </div>

          <div className="mt-4 h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topViewedChartData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(0,0,0,0.06)" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11.5, fill: '#6E6E73' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="shortTitle"
                  width={155}
                  tick={{ fontSize: 11.5, fill: '#1D1D1F' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(0,0,0,0.03)' }}
                  formatter={(value: unknown) => [
                    `${Number(value).toLocaleString('vi-VN')} lượt xem`,
                    'Lượt truy cập',
                  ]}
                  labelFormatter={(_label, payload) =>
                    (payload?.[0]?.payload as { fullTitle?: string } | undefined)?.fullTitle || ''
                  }
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid rgba(0,0,0,0.08)',
                    boxShadow: '0 10px 28px rgba(0,0,0,0.1)',
                    fontSize: 12.5,
                  }}
                />
                <Bar dataKey="views" radius={[0, 8, 8, 0]} barSize={24}>
                  {topViewedChartData.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Publications Table */}
      <div className="rounded-xl border border-black/[0.08] bg-white shadow-apple-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] px-5 py-4">
          <div>
            <h2 className="text-[16px] font-semibold text-apple-ink">Xuất bản gần đây</h2>
            <p className="text-[12px] text-apple-muted">
              Các tài nguyên mới được cập nhật lên hệ thống thư viện
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('resources', 'books')}
            className="text-[12.5px] font-semibold text-ruby-700 hover:underline"
          >
            Xem toàn bộ kho →
          </button>
        </div>

        <div className="divide-y divide-black/[0.06]">
          {recentItems.map((item) => {
            const secLabel = SECTIONS.find((s) => s.key === item.section)?.label;
            const secColor = SECTION_HEX[item.section];
            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 hover:bg-apple-surface/40 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span
                      className="rounded px-2 py-0.5 font-semibold text-white"
                      style={{ backgroundColor: secColor }}
                    >
                      {secLabel}
                    </span>
                    {item.category_name && (
                      <span className="text-apple-muted">{item.category_name}</span>
                    )}
                    {item.is_featured && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-800">
                        <Sparkles className="h-3 w-3" />
                        Nổi bật
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[13.5px] font-semibold text-apple-ink">
                    {item.title}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onPreviewResource(item.id)}
                    title="Xem trên trang công khai"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-black/[0.08] bg-white text-apple-muted hover:text-ruby-700"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditResource(item)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-black/[0.08] bg-white px-2.5 text-[12px] font-medium text-apple-ink hover:border-ruby-700/30 hover:text-ruby-700"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Sửa</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
