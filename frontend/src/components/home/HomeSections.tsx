import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, FileText, Calendar, Building2 } from 'lucide-react';
import { useCategories, usePaginatedResources, useResources } from '../../api/library';
import { UnitBanner } from './UnitBanner';
import { AudioRoomSection } from './AudioRoomSection';
import { VideoLibrarySection } from './VideoLibrarySection';
import { MovementsSection } from './MovementsSection';
import { Pagination } from '../common/Pagination';

const DOC_FILTER_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'Nghị quyết', label: 'Nghị quyết' },
  { key: 'Chỉ thị', label: 'Chỉ thị' },
  { key: 'Công văn', label: 'Công văn' },
  { key: 'Kế hoạch', label: 'Kế hoạch' },
];

const HOME_BOOKS_PAGE_SIZE = 6;

export function HomeSections() {
  const navigate = useNavigate();
  const [docTab, setDocTab] = useState('all');
  const [bookCategoryId, setBookCategoryId] = useState<string | null>(null);
  const [bookPage, setBookPage] = useState(1);

  const { data: documents = [] } = useResources({ section: 'documents', limit: 10 });
  const { data: bookCategories = [] } = useCategories('books');
  const { data: pagedBooks } = usePaginatedResources({
    section: 'books',
    categoryId: bookCategoryId,
    page: bookPage,
    pageSize: HOME_BOOKS_PAGE_SIZE,
  });
  const { data: audios = [] } = useResources({ section: 'audio', limit: 5 });
  const { data: videos = [] } = useResources({ section: 'videos', limit: 6 });
  const { data: movements = [] } = useResources({ section: 'movements', limit: 5 });

  const books = pagedBooks?.items ?? [];
  const totalBooks = pagedBooks?.total ?? 0;
  const totalBookPages = pagedBooks?.totalPages ?? 1;

  const filteredDocs =
    docTab === 'all'
      ? documents.slice(0, 8)
      : documents.filter(
          (d) =>
            (d.category_name && d.category_name.toLowerCase().includes(docTab.toLowerCase())) ||
            d.title.toLowerCase().includes(docTab.toLowerCase())
        );

  return (
    <div>
      {/* 1. Văn bản chỉ đạo điều hành mới cập nhật */}
      <section className="border-t border-black/[0.06] bg-apple-surface/65 py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11.5px] font-semibold uppercase tracking-wider text-ruby-700">
                Chỉ đạo &amp; Điều hành
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-apple-ink">
                Văn bản chỉ đạo điều hành
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {DOC_FILTER_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setDocTab(tab.key)}
                  className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all ${
                    docTab === tab.key
                      ? 'bg-ruby-700 text-white shadow-apple-sm'
                      : 'border border-black/[0.08] bg-white text-apple-ink/80 hover:border-ruby-700/30 hover:text-ruby-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredDocs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => navigate(`/resource/${doc.id}`)}
                className="group flex items-start gap-4 rounded-xl border border-black/[0.08] bg-white p-4 sm:p-5 text-left shadow-apple-sm transition-all duration-200 ease-apple hover:-translate-y-0.5 hover:border-ruby-700/25 hover:shadow-apple-md"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ruby-50 text-ruby-700">
                  <FileText className="h-5 w-5" strokeWidth={1.75} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    {doc.doc_number && (
                      <span className="rounded bg-apple-surface px-2 py-0.5 font-mono text-[11.5px] font-semibold text-apple-ink">
                        {doc.doc_number}
                      </span>
                    )}
                    {doc.category_name && (
                      <span className="font-semibold text-ruby-700">{doc.category_name}</span>
                    )}
                  </div>
                  <h3 className="mt-1.5 line-clamp-2 text-[14.5px] font-semibold leading-snug text-apple-ink group-hover:text-ruby-700 transition-colors">
                    {doc.title}
                  </h3>
                  <p className="mt-1 line-clamp-1 text-[12.5px] text-apple-muted">{doc.summary}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-4 text-[11.5px] text-apple-muted">
                    {doc.issuing_agency && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5" />
                        {doc.issuing_agency}
                      </span>
                    )}
                    {doc.issued_date && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {doc.issued_date}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between">
            <span className="text-[12.5px] text-apple-muted">
              Hiển thị {filteredDocs.length} văn bản mới nhất
            </span>
            <button
              type="button"
              onClick={() => navigate('/library/documents')}
              className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-ruby-700 hover:text-ruby-800"
            >
              <span>Mở kho văn bản</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. Banner ngang Giới thiệu đơn vị & Slogan (Sư đoàn 5 - Quân khu 7) */}
      <UnitBanner />

      {/* 3. Tủ sách điện tử (With Category Quick-Filter Pills + Pagination) */}
      <section className="border-t border-black/[0.06] bg-white py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[11.5px] font-semibold uppercase tracking-wider text-ruby-700">
                Đọc trực tuyến 3D
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-apple-ink">
                Tủ sách điện tử
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setBookCategoryId(null);
                  setBookPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all ${
                  bookCategoryId === null
                    ? 'bg-ruby-700 text-white shadow-apple-sm'
                    : 'border border-black/[0.08] bg-white text-apple-ink/80 hover:border-ruby-700/30 hover:text-ruby-700'
                }`}
              >
                Tất cả
              </button>
              {bookCategories.slice(0, 5).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setBookCategoryId(cat.id);
                    setBookPage(1);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all ${
                    bookCategoryId === cat.id
                      ? 'bg-ruby-700 text-white shadow-apple-sm'
                      : 'border border-black/[0.08] bg-white text-apple-ink/80 hover:border-ruby-700/30 hover:text-ruby-700'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => navigate('/library/books')}
                className="ml-1 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[13px] font-semibold text-ruby-700 hover:bg-ruby-50 transition-colors"
              >
                <span>Mở kho sách</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
            {books.map((book) => (
              <button
                key={book.id}
                type="button"
                onClick={() => navigate(`/resource/${book.id}`)}
                className="group flex flex-col rounded-xl border border-black/[0.08] bg-white p-3 text-left shadow-apple-sm transition-all duration-300 ease-apple hover:-translate-y-1 hover:border-ruby-700/25 hover:shadow-apple-md"
              >
                <div className="aspect-[3/4.1] w-full overflow-hidden rounded-lg bg-apple-surface border border-black/[0.06]">
                  <img
                    src={book.cover_url}
                    alt={book.title}
                    className="h-full w-full object-cover transition-transform duration-500 ease-apple group-hover:scale-[1.04]"
                  />
                </div>
                <p className="mt-3 truncate text-[11px] font-medium text-ruby-700">
                  {book.category_name || 'Tủ sách'}
                </p>
                <h3 className="mt-0.5 line-clamp-2 text-[13.5px] font-semibold leading-snug text-apple-ink group-hover:text-ruby-700 transition-colors">
                  {book.title}
                </h3>
                <p className="mt-auto pt-1.5 truncate text-[12px] text-apple-muted">
                  {book.author}
                </p>
              </button>
            ))}
          </div>

          {totalBooks > 0 && (
            <div className="mt-7 border-t border-black/[0.06] pt-5">
              <Pagination
                page={bookPage}
                totalPages={totalBookPages}
                totalItems={totalBooks}
                pageSize={HOME_BOOKS_PAGE_SIZE}
                onPageChange={setBookPage}
              />
            </div>
          )}
        </div>
      </section>

      {/* 4. Phòng Audio Studio (Warm Ivory & Emerald Acoustic Band) */}
      <AudioRoomSection audios={audios} />

      {/* 5. Thư viện Videos (Midnight Slate Cinema Stage with Direct Inline Player) */}
      <VideoLibrarySection videos={videos} />

      {/* 6. Tin tức Phong trào (Editorial Spotlight + 4-Column Grid) */}
      <MovementsSection movements={movements} />
    </div>
  );
}
