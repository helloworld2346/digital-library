import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, FileText, Calendar, Building2 } from 'lucide-react';
import { useCategories, usePaginatedResources, useResources } from '../../api/library';
import { BookCarousel } from './BookCarousel';
import { AudioRoomSection } from './AudioRoomSection';
import { VideoLibrarySection } from './VideoLibrarySection';
import { SectionHeading } from '../common/SectionHeading';
import { useSiteSettingsStore } from '../../store/siteSettingsStore';

const HOME_BOOKS_LIMIT = 10;

export function HomeSections() {
  const navigate = useNavigate();
  const visibility = useSiteSettingsStore((s) => s.settings.homeSectionsVisibility);
  const [docCategoryId, setDocCategoryId] = useState<string | null>(null);
  const [bookCategoryId, setBookCategoryId] = useState<string | null>(null);

  const { data: docCategories = [] } = useCategories('documents');
  const { data: pagedDocs } = usePaginatedResources({
    section: 'documents',
    categoryId: docCategoryId,
    page: 1,
    pageSize: 8,
  });
  const { data: bookCategories = [] } = useCategories('books');
  const { data: pagedBooks } = usePaginatedResources({
    section: 'books',
    categoryId: bookCategoryId,
    page: 1,
    pageSize: HOME_BOOKS_LIMIT,
  });
  const { data: audios = [] } = useResources({ section: 'audio', limit: 5 });
  const { data: videos = [] } = useResources({ section: 'videos', limit: 6 });

  const books = pagedBooks?.items ?? [];
  const filteredDocs = pagedDocs?.items ?? [];

  return (
    <div>
      {/* 1. Băng chuyền Sách Mới (Ngay sau Layout 3 cột) */}
      {visibility.bookCarousel && <BookCarousel />}

      {/* 2. Tủ sách điện tử (With Centered Prominent Heading + Subtle Tech Dot-Grid Background) */}
      {visibility.ebooks && (
      <section
        className="relative overflow-hidden border-t border-black/[0.06] py-9 sm:py-10"
        style={{
          backgroundColor: '#F8FAFC',
          backgroundImage:
            'radial-gradient(rgba(15, 23, 42, 0.06) 1px, transparent 1px), radial-gradient(circle at 12% 18%, rgba(185, 28, 28, 0.05), transparent 40%), radial-gradient(circle at 88% 82%, rgba(217, 119, 6, 0.06), transparent 42%)',
          backgroundSize: '24px 24px, 100% 100%, 100% 100%',
        }}
      >
        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <SectionHeading
            eyebrow="Đọc trực tuyến 3D"
            title="Tủ sách điện tử"
            icon={<BookOpen className="h-3.5 w-3.5" />}
          />

          <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => setBookCategoryId(null)}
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
                  onClick={() => setBookCategoryId(cat.id)}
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

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {books.map((book) => (
              <button
                key={book.id}
                type="button"
                onClick={() => navigate(`/resource/${book.id}`)}
                className="group flex flex-col rounded-lg border border-black/[0.08] bg-white p-3 text-left shadow-apple-sm transition-all duration-300 ease-apple hover:-translate-y-1 hover:border-ruby-700/25 hover:shadow-apple-md"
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
        </div>
      </section>
      )}

      {/* 3. Văn bản chỉ đạo điều hành mới cập nhật */}
      {visibility.documents && (
      <section
        className="relative overflow-hidden border-t border-black/[0.06] py-9 sm:py-10"
        style={{
          background: 'linear-gradient(180deg, #EFF3F8 0%, #F7F9FC 100%)',
          backgroundImage:
            'linear-gradient(to right, rgba(15, 23, 42, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.035) 1px, transparent 1px), linear-gradient(180deg, #EFF3F8 0%, #F7F9FC 100%)',
          backgroundSize: '32px 32px, 32px 32px, 100% 100%',
        }}
      >
        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <SectionHeading
            eyebrow="Chỉ đạo & Điều hành"
            title="Văn bản chỉ đạo điều hành"
            icon={<FileText className="h-3.5 w-3.5" />}
          />

          <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => setDocCategoryId(null)}
                className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all ${
                  docCategoryId === null
                    ? 'bg-ruby-700 text-white shadow-apple-sm'
                    : 'border border-black/[0.08] bg-white text-apple-ink/80 hover:border-ruby-700/30 hover:text-ruby-700'
                }`}
              >
                Tất cả
              </button>
              {docCategories.slice(0, 6).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setDocCategoryId(cat.id)}
                  className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all ${
                    docCategoryId === cat.id
                      ? 'bg-ruby-700 text-white shadow-apple-sm'
                      : 'border border-black/[0.08] bg-white text-apple-ink/80 hover:border-ruby-700/30 hover:text-ruby-700'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

          <div className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {filteredDocs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => navigate(`/resource/${doc.id}`)}
                className="group flex items-start gap-4 rounded-lg border border-black/[0.08] bg-white p-4 sm:p-5 text-left shadow-apple-sm transition-all duration-200 ease-apple hover:-translate-y-0.5 hover:border-ruby-700/25 hover:shadow-apple-md"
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
      )}

      {/* 4. Phòng Audio Studio (Warm Ivory & Emerald Acoustic Band) */}
      {visibility.audio && <AudioRoomSection audios={audios} />}

      {/* 5. Thư viện Videos */}
      {visibility.videos && <VideoLibrarySection videos={videos} />}
    </div>
  );
}
