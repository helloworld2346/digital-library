import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import {
  uploadMediaFile,
  useSaveResource,
  type MediaFolder,
} from '../../api/admin';
import { useCategories, useResourceDetail } from '../../api/library';
import { flattenCategories } from '../../data/demoStore';
import { CustomSelect, type SelectOption } from '../common/CustomSelect';
import { confirmAction } from '../../store/confirmStore';
import { recordAuditLog } from '../../store/auditLogStore';
import { SECTIONS, type BookChapter, type Resource, type Section } from '../../types/api';
import {
  encodeChapterWithPdfPage,
  extractChaptersFromPdf,
  generateTypographicCover,
  parseChapterPdfMeta,
  renderPdfFirstPageAsCover,
} from '../../utils/pdfBookExtractor';

const resourceSchema = z.object({
  title: z.string().trim().min(2, 'Tiêu đề cần ít nhất 2 ký tự'),
  summary: z.string().optional(),
  content: z.string().optional(),
  author: z.string().optional(),
  publisher: z.string().optional(),
  publish_year: z.string().optional(),
  doc_number: z.string().optional(),
  issued_date: z.string().optional(),
  issuing_agency: z.string().optional(),
  cover_url: z.string().optional(),
  file_url: z.string().optional(),
  audio_url: z.string().optional(),
  video_url: z.string().optional(),
  duration_seconds: z.string().optional(),
  is_featured: z.boolean().optional(),
});

type FormValues = z.infer<typeof resourceSchema>;
type BookCoverMode = 'pdf_page_1' | 'separate_cover';

interface ResourceFormModalProps {
  open: boolean;
  defaultSection: Section;
  editing?: Resource | null;
  onClose: () => void;
}

const SECTION_OPTIONS: SelectOption<Section>[] = SECTIONS.map((s) => ({
  value: s.key,
  label: s.label,
}));

export function ResourceFormModal({
  open,
  defaultSection,
  editing,
  onClose,
}: ResourceFormModalProps) {
  const [section, setSection] = useState<Section>(editing?.section || defaultSection);
  const [categoryId, setCategoryId] = useState<string>(editing?.category_id || '');
  const [chapters, setChapters] = useState<BookChapter[]>([]);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Smart Book PDF Cover & Auto TOC Extraction State
  const [bookCoverMode, setBookCoverMode] = useState<BookCoverMode>('pdf_page_1');
  const [selectedPdfFile, setSelectedPdfFile] = useState<File | null>(null);
  const [isExtractingPdf, setIsExtractingPdf] = useState(false);
  const [isGeneratingCover, setIsGeneratingCover] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<{
    tone: 'success' | 'warning' | 'info';
    text: string;
  } | null>(null);

  const { data: categories = [] } = useCategories(open ? section : null);
  const { data: editDetail } = useResourceDetail(open && editing?.id ? editing.id : undefined);
  const saveResource = useSaveResource();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>();

  const titleValue = watch('title');
  const authorValue = watch('author');
  const coverUrl = watch('cover_url');
  const fileUrl = watch('file_url');
  const audioUrl = watch('audio_url');
  const videoUrl = watch('video_url');

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setSelectedPdfFile(null);
    setPdfNotice(null);
    setBookCoverMode('pdf_page_1');

    if (editing) {
      setSection(editing.section);
      setCategoryId(editing.category_id || '');
      reset({
        title: editing.title || '',
        summary: editing.summary || '',
        content: editing.content || '',
        author: editing.author || '',
        publisher: editing.publisher || '',
        publish_year: editing.publish_year ? String(editing.publish_year) : '',
        doc_number: editing.doc_number || '',
        issued_date: editing.issued_date || '',
        issuing_agency: editing.issuing_agency || '',
        cover_url: editing.cover_url || '',
        file_url: editing.file_url || '',
        audio_url: editing.audio_url || '',
        video_url: editing.video_url || '',
        duration_seconds: editing.duration_seconds ? String(editing.duration_seconds) : '0',
        is_featured: Boolean(editing.is_featured),
      });
    } else {
      setSection(defaultSection);
      setCategoryId('');
      setChapters(
        defaultSection === 'books'
          ? [
              {
                id: 'new-ch-1',
                resource_id: '',
                chapter_number: 1,
                title: 'Chương 1: Mở đầu',
                content: '',
                sort_order: 1,
              },
            ]
          : []
      );
      reset({
        title: '',
        summary: '',
        content: '',
        author: '',
        publisher: '',
        publish_year: String(new Date().getFullYear()),
        doc_number: '',
        issued_date: new Date().toISOString().slice(0, 10),
        issuing_agency: 'Sư đoàn 5 - Quân khu 7',
        cover_url: '',
        file_url: '',
        audio_url: '',
        video_url: '',
        duration_seconds: '0',
        is_featured: false,
      });
    }
  }, [open, editing, defaultSection, reset]);

  // Populate existing chapters when editing a book
  useEffect(() => {
    if (open && editing && editDetail?.chapters) {
      setChapters(editDetail.chapters);
    }
  }, [open, editing, editDetail]);

  if (!open) return null;

  const flatCats = flattenCategories(categories);
  const categoryOptions: SelectOption<string>[] = [
    { value: '', label: 'Chưa gắn chuyên mục' },
    ...flatCats.map((c) => ({
      value: c.id,
      label: c.parent_id ? `-- ${c.name}` : c.name,
    })),
  ];

  const handleUpload = async (
    field: 'cover_url' | 'file_url' | 'audio_url' | 'video_url',
    folder: MediaFolder,
    file?: File | null
  ) => {
    if (!file) return;
    setUploadingField(field);
    setFormError(null);
    try {
      const uploaded = await uploadMediaFile(folder, file);
      setValue(field, uploaded.url, { shouldDirty: true });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setFormError(msg || 'Tải tệp lên thất bại. Kiểm tra định dạng tệp cho phép.');
    } finally {
      setUploadingField(null);
    }
  };

  /**
   * Smart Book PDF pipeline:
   * 1. Uploads PDF file to local storage
   * 2. If Case 1 ("Trang 1 PDF có sẵn ảnh bìa"), renders Page 1 -> uploads as cover_url
   * 3. Automatically extracts TOC & Chapters (skipping Page 1 in Case 1, keeping Page 1 in Case 2)
   */
  const runPdfAutoExtract = async (file: File, coverMode: BookCoverMode) => {
    setIsExtractingPdf(true);
    setPdfNotice({ tone: 'info', text: 'Đang phân tích cấu trúc PDF, tách ảnh bìa và mục lục chương...' });
    try {
      // Case 1: Extract Page 1 as Cover Image automatically
      if (coverMode === 'pdf_page_1') {
        const renderedCover = await renderPdfFirstPageAsCover(file);
        const uploadedCover = await uploadMediaFile('covers', renderedCover.file);
        setValue('cover_url', uploadedCover.url, { shouldDirty: true });
      }

      // Auto-extract TOC ONLY when the PDF has a built-in embedded Outline / Bookmarks
      const extracted = await extractChaptersFromPdf(file, {
        skipFirstPage: coverMode === 'pdf_page_1',
      });

      if (extracted.method === 'outline' && extracted.chapters.length > 0) {
        setChapters(extracted.chapters);
        setPdfNotice({
          tone: 'success',
          text: `Hoàn tất! Đã đọc ${extracted.chapters.length} mục từ Mục lục có sẵn trong tệp PDF (${extracted.totalPages} trang)${
            coverMode === 'pdf_page_1' ? ' và trích xuất ảnh bìa từ Trang 1' : ''
          }. Trình đọc 3D sẽ hiển thị nguyên bản các trang PDF gốc.`,
        });
      } else {
        setChapters([]);
        setPdfNotice({
          tone: 'success',
          text: `Đã tải tệp PDF (${extracted.totalPages} trang)${
            coverMode === 'pdf_page_1' ? ' và trích xuất ảnh bìa từ Trang 1' : ''
          }. Tệp PDF này không có mục lục nhúng sẵn nên hệ thống bỏ qua mục lục tự động và giữ nguyên toàn bộ trang PDF gốc trong trình đọc 3D.`,
        });
      }
    } catch {
      setPdfNotice({
        tone: 'warning',
        text: 'Không thể đọc cấu trúc tệp PDF này để tách tự động. Tệp gốc vẫn được đính kèm bình thường; đồng chí có thể nhập chương thủ công.',
      });
    } finally {
      setIsExtractingPdf(false);
    }
  };

  const handleBookFileChange = async (file?: File | null) => {
    if (!file) return;
    await handleUpload('file_url', 'books', file);
    if (file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf') {
      setSelectedPdfFile(file);
      await runPdfAutoExtract(file, bookCoverMode);
    }
  };

  const handleAutoGenerateCover = async () => {
    setIsGeneratingCover(true);
    setFormError(null);
    try {
      const catName = flatCats.find((c) => c.id === categoryId)?.name;
      const generated = await generateTypographicCover(
        titleValue || 'Ấn phẩm Thư viện Số',
        authorValue || 'Sư đoàn 5 - Quân khu 7',
        catName
      );
      const uploaded = await uploadMediaFile('covers', generated.file);
      setValue('cover_url', uploaded.url, { shouldDirty: true });
      setPdfNotice({
        tone: 'success',
        text: 'Đã tự động tạo ảnh bìa chuẩn Thư viện Số (Offline) từ tên sách và tác giả.',
      });
    } catch {
      setFormError('Không thể tạo ảnh bìa tự động. Vui lòng thử tải ảnh bìa lên trực tiếp.');
    } finally {
      setIsGeneratingCover(false);
    }
  };

  const onSubmit = async (rawValues: FormValues) => {
    const parsed = resourceSchema.safeParse(rawValues);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Vui lòng kiểm tra thông tin nhập.');
      return;
    }

    const v = parsed.data;
    const yearNum = v.publish_year ? Number(v.publish_year) : null;
    const durationNum = v.duration_seconds ? Number(v.duration_seconds) : 0;

    setFormError(null);
    const sectionLabel = SECTIONS.find((s) => s.key === section)?.label || section;
    const ok = await confirmAction({
      title: editing ? 'Xác nhận cập nhật tài nguyên?' : 'Xác nhận xuất bản tài nguyên mới?',
      message: editing
        ? `Lưu các thay đổi cho "${v.title}" (${sectionLabel})?`
        : `Xuất bản "${v.title}" vào kho ${sectionLabel}?`,
      confirmLabel: editing ? 'Cập nhật' : 'Xuất bản',
    });
    if (!ok) return;

    try {
      await saveResource.mutateAsync({
        payload: {
          id: editing?.id,
          section,
          category_id: categoryId || null,
          title: v.title,
          summary: v.summary || '',
          // Documents rely on PDF + Summary only (no manual full-text body field)
          content: section === 'documents' ? '' : v.content || '',
          author: v.author || '',
          publisher: v.publisher || '',
          publish_year: yearNum && !Number.isNaN(yearNum) ? yearNum : null,
          doc_number: v.doc_number || '',
          issued_date: section === 'documents' && v.issued_date ? v.issued_date : null,
          issuing_agency: v.issuing_agency || '',
          cover_url: v.cover_url || '',
          file_url: v.file_url || '',
          audio_url: v.audio_url || '',
          video_url: v.video_url || '',
          duration_seconds: !Number.isNaN(durationNum) ? durationNum : 0,
          is_featured: Boolean(v.is_featured),
        },
        chapters:
          section === 'books'
            ? chapters.filter((c) => c.title.trim() !== '' || c.content.trim() !== '')
            : undefined,
      });
      recordAuditLog(
        editing ? 'UPDATE' : 'CREATE',
        'resource',
        v.title,
        editing
          ? `Cập nhật tài nguyên trong kho ${sectionLabel}`
          : `Xuất bản tài nguyên mới vào kho ${sectionLabel}`
      );
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setFormError(msg || 'Không thể lưu tài nguyên. Vui lòng thử lại.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={editing ? 'Chỉnh sửa tài nguyên' : 'Xuất bản tài nguyên mới'}
    >
      <div onClick={onClose} className="fixed inset-0 bg-black/35 backdrop-blur-[2px]" />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-black/[0.08] bg-white shadow-apple-lg">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-black/[0.08] px-6 py-4 bg-apple-surface/60">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ruby-700">
              Biên tập &amp; Xuất bản
            </p>
            <h3 className="text-[17px] font-semibold text-apple-ink">
              {editing ? 'Chỉnh sửa tài nguyên' : 'Xuất bản tài nguyên mới'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-apple-muted hover:bg-black/[0.06] hover:text-apple-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-1 flex-col min-h-0">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {/* Section & Category Row */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <label className="block text-[12.5px] font-medium text-apple-ink mb-1.5">
                  Phân khu hiển thị <span className="text-ruby-700">*</span>
                </label>
                <CustomSelect
                  value={section}
                  options={SECTION_OPTIONS}
                  onChange={(next) => {
                    setSection(next);
                    setCategoryId('');
                    setPdfNotice(null);
                  }}
                  ariaLabel="Chọn phân khu"
                  className="w-full"
                  align="left"
                  size="md"
                />
              </div>

              <div className="min-w-0">
                <label className="block text-[12.5px] font-medium text-apple-ink mb-1.5">
                  Chuyên mục con
                </label>
                <CustomSelect
                  value={categoryId}
                  options={categoryOptions}
                  onChange={(next) => setCategoryId(next)}
                  ariaLabel="Chọn chuyên mục con"
                  className="w-full"
                  align="left"
                  size="md"
                />
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-[12.5px] font-medium text-apple-ink mb-1.5">
                {section === 'documents' ? 'Trích yếu / Tên văn bản' : 'Tiêu đề tài nguyên'}{' '}
                <span className="text-ruby-700">*</span>
              </label>
              <input
                type="text"
                {...register('title', { required: 'Vui lòng nhập tiêu đề' })}
                placeholder={
                  section === 'documents'
                    ? 'VD: Nghị quyết lãnh đạo thực hiện nhiệm vụ huấn luyện năm 2026...'
                    : 'Nhập tên sách, tiêu đề video, sách nói hoặc bài viết...'
                }
                className="h-10 w-full rounded-lg border border-black/[0.1] bg-apple-surface/60 px-3 text-[13.5px] text-apple-ink focus:border-ruby-700/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-ruby-700/15"
              />
              {errors.title && (
                <p className="mt-1 text-[12px] text-ruby-700">{errors.title.message}</p>
              )}
            </div>

            {/* Section-Specific Metadata Fields */}
            {section === 'documents' ? (
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-black/[0.06] bg-apple-surface/50 p-4 sm:grid-cols-3">
                <div>
                  <label className="block text-[12px] font-medium text-apple-ink mb-1">
                    Số ký hiệu văn bản
                  </label>
                  <input
                    type="text"
                    {...register('doc_number')}
                    placeholder="VD: 18-NQ/ĐU"
                    className="h-9 w-full rounded-lg border border-black/[0.1] bg-white px-3 font-mono text-[13px] text-apple-ink focus:border-ruby-700/40 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-apple-ink mb-1">
                    Ngày ban hành
                  </label>
                  <input
                    type="date"
                    {...register('issued_date')}
                    className="h-9 w-full rounded-lg border border-black/[0.1] bg-white px-3 text-[13px] text-apple-ink focus:border-ruby-700/40 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-apple-ink mb-1">
                    Cơ quan ban hành
                  </label>
                  <input
                    type="text"
                    {...register('issuing_agency')}
                    placeholder="VD: Đảng ủy Sư đoàn 5"
                    className="h-9 w-full rounded-lg border border-black/[0.1] bg-white px-3 text-[13px] text-apple-ink focus:border-ruby-700/40 focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-[12.5px] font-medium text-apple-ink mb-1.5">
                    {section === 'audio' ? 'Giọng đọc / Nguồn' : 'Tác giả / Đơn vị'}
                  </label>
                  <input
                    type="text"
                    {...register('author')}
                    placeholder="Nhập tên tác giả hoặc nguồn"
                    className="h-10 w-full rounded-lg border border-black/[0.1] bg-apple-surface/60 px-3 text-[13px] text-apple-ink focus:border-ruby-700/40 focus:bg-white focus:outline-none"
                  />
                </div>

                {section === 'books' && (
                  <>
                    <div>
                      <label className="block text-[12.5px] font-medium text-apple-ink mb-1.5">
                        Nhà xuất bản
                      </label>
                      <input
                        type="text"
                        {...register('publisher')}
                        placeholder="NXB Quân đội Nhân dân"
                        className="h-10 w-full rounded-lg border border-black/[0.1] bg-apple-surface/60 px-3 text-[13px] text-apple-ink focus:border-ruby-700/40 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[12.5px] font-medium text-apple-ink mb-1.5">
                        Năm xuất bản
                      </label>
                      <input
                        type="number"
                        {...register('publish_year')}
                        placeholder="2025"
                        className="h-10 w-full rounded-lg border border-black/[0.1] bg-apple-surface/60 px-3 text-[13px] text-apple-ink focus:border-ruby-700/40 focus:bg-white focus:outline-none"
                      />
                    </div>
                  </>
                )}

                {(section === 'audio' || section === 'videos') && (
                  <div>
                    <label className="block text-[12.5px] font-medium text-apple-ink mb-1.5">
                      Thời lượng (giây)
                    </label>
                    <input
                      type="number"
                      {...register('duration_seconds')}
                      placeholder="1200"
                      className="h-10 w-full rounded-lg border border-black/[0.1] bg-apple-surface/60 px-3 text-[13px] text-apple-ink focus:border-ruby-700/40 focus:bg-white focus:outline-none"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Summary (Primary text field for Documents — no full-body content needed) */}
            <div>
              <label className="block text-[12.5px] font-medium text-apple-ink mb-1.5">
                {section === 'documents'
                  ? 'Nội dung tóm tắt văn bản (độc giả xem nhanh & nghe đọc tự động)'
                  : 'Tóm tắt ngắn'}
              </label>
              <textarea
                rows={section === 'documents' ? 3 : 2}
                {...register('summary')}
                placeholder={
                  section === 'documents'
                    ? 'Nhập tóm tắt trọng tâm của Công văn / Nghị quyết / Chỉ thị. Toàn văn chi tiết sẽ đọc trực tiếp từ tệp PDF đính kèm bên dưới...'
                    : 'Mô tả ngắn gọn nội dung hiển thị trên thẻ xem trước...'
                }
                className="w-full rounded-lg border border-black/[0.1] bg-apple-surface/60 p-3 text-[13.5px] text-apple-ink focus:border-ruby-700/40 focus:bg-white focus:outline-none"
              />
            </div>

            {/* ================= SMART BOOK COVER MODE (2 CASES) ================= */}
            {section === 'books' && (
              <div className="rounded-xl border border-ruby-700/15 bg-ruby-50/40 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-ruby-700" />
                  <p className="text-[12.5px] font-semibold text-apple-ink">
                    Xử lý ảnh bìa &amp; nội dung Trang đầu của tệp sách PDF
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setBookCoverMode('pdf_page_1')}
                    className={`rounded-lg border p-3 text-left transition-all ${
                      bookCoverMode === 'pdf_page_1'
                        ? 'border-ruby-700 bg-white shadow-apple-sm'
                        : 'border-black/[0.08] bg-white/60 hover:bg-white'
                    }`}
                  >
                    <p className="text-[12.5px] font-semibold text-apple-ink">
                      1. Trang đầu PDF đã có sẵn ảnh bìa
                    </p>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-apple-muted">
                      Tự động chụp Trang 1 làm ảnh bìa hiển thị; Trình đọc 3D giữ nguyên 100% trang PDF gốc và bắt đầu ngay từ Trang 1 không lặp bìa.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBookCoverMode('separate_cover')}
                    className={`rounded-lg border p-3 text-left transition-all ${
                      bookCoverMode === 'separate_cover'
                        ? 'border-ruby-700 bg-white shadow-apple-sm'
                        : 'border-black/[0.08] bg-white/60 hover:bg-white'
                    }`}
                  >
                    <p className="text-[12.5px] font-semibold text-apple-ink">
                      2. Trang đầu PDF không có bìa (vào thẳng nội dung)
                    </p>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-apple-muted">
                      Tải ảnh bìa riêng hoặc bấm &ldquo;Tạo bìa tự động&rdquo;; Trình đọc 3D tự ghép bìa trước Trang 1 và giữ nguyên toàn bộ bố cục PDF gốc.
                    </p>
                  </button>
                </div>
              </div>
            )}

            {/* Media Uploads */}
            <div className="rounded-xl border border-black/[0.08] bg-apple-surface/50 p-4 space-y-3.5">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-apple-muted">
                {section === 'documents'
                  ? 'Tệp văn bản PDF chính thức (Lưu trữ cục bộ trên máy chủ)'
                  : 'Tệp đính kèm & Ảnh bìa (Lưu trữ nội bộ trên máy chủ)'}
              </p>

              {/* PDF/EPUB Upload for Books & Documents */}
              {(section === 'books' || section === 'documents') && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex-1 min-w-[200px]">
                      <label className="block text-[12px] font-medium text-apple-ink mb-1">
                        {section === 'books'
                          ? 'Tệp sách gốc (.pdf tự tách bìa & mục lục, hoặc .epub)'
                          : 'Tệp văn bản PDF (.pdf - đọc trực tiếp trên trình duyệt)'}
                      </label>
                      <input
                        type="text"
                        {...register('file_url')}
                        placeholder={
                          section === 'documents'
                            ? '/api/v1/media/documents/cong-van.pdf'
                            : '/api/v1/media/books/ten-sach.pdf'
                        }
                        className="h-9 w-full rounded-lg border border-black/[0.1] bg-white px-3 text-[12.5px] text-apple-ink"
                      />
                    </div>
                    <label className="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ruby-700/30 bg-ruby-50 px-3 py-2 text-[12.5px] font-semibold text-ruby-700 hover:bg-ruby-100 transition-colors">
                      {uploadingField === 'file_url' || isExtractingPdf ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      <span>{section === 'documents' ? 'Chọn tệp PDF' : 'Tải sách PDF'}</span>
                      <input
                        type="file"
                        accept={section === 'books' ? '.pdf,.epub' : '.pdf'}
                        className="hidden"
                        onChange={(e) => {
                          const picked = e.target.files?.[0];
                          if (section === 'books') {
                            handleBookFileChange(picked);
                          } else {
                            handleUpload('file_url', 'documents', picked);
                          }
                        }}
                      />
                    </label>
                    {fileUrl && <CheckCircle2 className="mt-5 h-4 w-4 text-emerald-600" />}
                  </div>

                  {section === 'documents' && (
                    <p className="inline-flex items-center gap-1.5 text-[11.5px] text-apple-muted">
                      <FileText className="h-3.5 w-3.5 text-ruby-700" />
                      Công văn, Nghị quyết, Chỉ thị chỉ cần nhập tóm tắt và đính kèm tệp PDF chính thức để xem trực tiếp.
                    </p>
                  )}
                </div>
              )}

              {/* Cover Upload (Hidden for documents unless needed, prominent for Books/Videos/Audio/Movements) */}
              {section !== 'documents' && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex-1 min-w-[200px]">
                    <label className="block text-[12px] font-medium text-apple-ink mb-1">
                      Ảnh bìa / Hình minh họa (.jpg, .png, .webp)
                    </label>
                    <input
                      type="text"
                      {...register('cover_url')}
                      placeholder="/api/v1/media/covers/..."
                      className="h-9 w-full rounded-lg border border-black/[0.1] bg-white px-3 text-[12.5px] text-apple-ink"
                    />
                  </div>
                  <label className="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-black/[0.1] bg-white px-3 py-2 text-[12.5px] font-medium text-apple-ink hover:border-ruby-700/35 hover:text-ruby-700 transition-colors">
                    {uploadingField === 'cover_url' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ImageIcon className="h-3.5 w-3.5" />
                    )}
                    <span>Tải ảnh bìa</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      className="hidden"
                      onChange={(e) => handleUpload('cover_url', 'covers', e.target.files?.[0])}
                    />
                  </label>

                  {section === 'books' && (
                    <button
                      type="button"
                      disabled={isGeneratingCover}
                      onClick={handleAutoGenerateCover}
                      title="Tạo ngay ảnh bìa chuẩn Thư viện Số khi PDF không có ảnh bìa"
                      className="mt-5 inline-flex items-center gap-1.5 rounded-lg border border-amber-600/30 bg-amber-50 px-3 py-2 text-[12px] font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 transition-colors"
                    >
                      {isGeneratingCover ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Wand2 className="h-3.5 w-3.5" />
                      )}
                      <span>Tạo bìa tự động</span>
                    </button>
                  )}

                  {coverUrl && (
                    <img
                      src={coverUrl}
                      alt="Xem trước ảnh bìa"
                      className="mt-5 h-11 w-9 rounded-md border border-black/10 object-cover shadow-sm"
                    />
                  )}
                </div>
              )}

              {/* Audio Upload for Books & Audio */}
              {(section === 'audio' || section === 'books') && (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-[200px]">
                    <label className="block text-[12px] font-medium text-apple-ink mb-1">
                      Tệp Sách nói (.mp3, .m4a, .wav - để trống sẽ tự hỗ trợ Giọng đọc tự động Offline)
                    </label>
                    <input
                      type="text"
                      {...register('audio_url')}
                      placeholder="/api/v1/media/audio/..."
                      className="h-9 w-full rounded-lg border border-black/[0.1] bg-white px-3 text-[12.5px] text-apple-ink"
                    />
                  </div>
                  <label className="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-black/[0.1] bg-white px-3 py-2 text-[12.5px] font-medium text-apple-ink hover:border-ruby-700/35 hover:text-ruby-700 transition-colors">
                    {uploadingField === 'audio_url' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>Tải Audio</span>
                    <input
                      type="file"
                      accept=".mp3,.m4a,.wav,.ogg"
                      className="hidden"
                      onChange={(e) => handleUpload('audio_url', 'audio', e.target.files?.[0])}
                    />
                  </label>
                  {audioUrl && <CheckCircle2 className="mt-5 h-4 w-4 text-emerald-600" />}
                </div>
              )}

              {/* Video Upload */}
              {section === 'videos' && (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-[200px]">
                    <label className="block text-[12px] font-medium text-apple-ink mb-1">
                      Tệp Video (.mp4, .webm, .mov)
                    </label>
                    <input
                      type="text"
                      {...register('video_url')}
                      placeholder="/api/v1/media/videos/..."
                      className="h-9 w-full rounded-lg border border-black/[0.1] bg-white px-3 text-[12.5px] text-apple-ink"
                    />
                  </div>
                  <label className="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-black/[0.1] bg-white px-3 py-2 text-[12.5px] font-medium text-apple-ink hover:border-ruby-700/35 hover:text-ruby-700 transition-colors">
                    {uploadingField === 'video_url' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>Tải Video</span>
                    <input
                      type="file"
                      accept=".mp4,.webm,.mov"
                      className="hidden"
                      onChange={(e) => handleUpload('video_url', 'videos', e.target.files?.[0])}
                    />
                  </label>
                  {videoUrl && <CheckCircle2 className="mt-5 h-4 w-4 text-emerald-600" />}
                </div>
              )}

              {/* PDF Processing Feedback Banner */}
              {pdfNotice && (
                <div
                  className={`flex items-start gap-2 rounded-lg px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                    pdfNotice.tone === 'success'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-600/20'
                      : pdfNotice.tone === 'warning'
                        ? 'bg-amber-50 text-amber-900 border border-amber-600/25'
                        : 'bg-sky-50 text-sky-900 border border-sky-600/20'
                  }`}
                >
                  {pdfNotice.tone === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  ) : pdfNotice.tone === 'warning' ? (
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  ) : (
                    <Loader2 className="h-4 w-4 shrink-0 mt-0.5 animate-spin" />
                  )}
                  <span>{pdfNotice.text}</span>
                </div>
              )}
            </div>

            {/* Full Content (ONLY for Movements / Audio / Video descriptions — NOT Documents or Books) */}
            {section !== 'books' && section !== 'documents' && (
              <div>
                <label className="block text-[12.5px] font-medium text-apple-ink mb-1.5">
                  Nội dung chi tiết
                </label>
                <textarea
                  rows={5}
                  {...register('content')}
                  placeholder="Nhập toàn văn bài viết phong trào hoặc mô tả chi tiết..."
                  className="w-full rounded-lg border border-black/[0.1] bg-apple-surface/60 p-3 text-[13.5px] text-apple-ink focus:border-ruby-700/40 focus:bg-white focus:outline-none"
                />
              </div>
            )}

            {/* Book Chapters Editor (with Automatic PDF TOC Extraction) */}
            {section === 'books' && (
              <div className="rounded-xl border border-black/[0.08] bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-ruby-700" />
                    <span className="text-[13.5px] font-semibold text-apple-ink">
                      Mục lục &amp; Nội dung các chương (Trình đọc 3D)
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {selectedPdfFile && (
                      <button
                        type="button"
                        disabled={isExtractingPdf}
                        onClick={() => runPdfAutoExtract(selectedPdfFile, bookCoverMode)}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-600/25 bg-indigo-50 px-2.5 py-1.5 text-[12px] font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 transition-colors"
                      >
                        {isExtractingPdf ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Wand2 className="h-3.5 w-3.5" />
                        )}
                        <span>Tách lại từ PDF</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setChapters((prev) => [
                          ...prev,
                          {
                            id: `new-ch-${Date.now()}`,
                            resource_id: editing?.id || '',
                            chapter_number: prev.length + 1,
                            title: `Chương ${prev.length + 1}`,
                            content: '',
                            sort_order: prev.length + 1,
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-ruby-50 px-2.5 py-1.5 text-[12px] font-semibold text-ruby-700 hover:bg-ruby-100 transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Thêm chương</span>
                    </button>
                  </div>
                </div>

                {chapters.length === 0 ? (
                  <p className="text-[12.5px] text-apple-muted">
                    Tải tệp sách PDF ở trên để hệ thống tự động tách Mục lục &amp; Chương, hoặc bấm &ldquo;Thêm chương&rdquo; để soạn thủ công.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {chapters.map((ch, idx) => {
                      const meta = parseChapterPdfMeta(ch.content);
                      return (
                        <div
                          key={ch.id || idx}
                          className="rounded-lg border border-black/[0.08] bg-apple-surface/50 p-3 space-y-2"
                        >
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-ruby-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-ruby-700">
                              C{idx + 1}
                            </span>
                            {meta.pdfPage && (
                              <span className="rounded bg-black/[0.06] px-2 py-0.5 font-mono text-[11px] text-apple-muted">
                                Tr. {meta.pdfPage}
                              </span>
                            )}
                            <input
                              type="text"
                              value={ch.title}
                              onChange={(e) =>
                                setChapters((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, title: e.target.value } : item
                                  )
                                )
                              }
                              placeholder="Tiêu đề chương..."
                              className="h-8 flex-1 rounded-md border border-black/[0.1] bg-white px-2.5 text-[13px] font-medium text-apple-ink"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setChapters((prev) => prev.filter((_, i) => i !== idx))
                              }
                              aria-label="Xóa chương"
                              className="flex h-8 w-8 items-center justify-center rounded-md text-apple-muted hover:bg-ruby-50 hover:text-ruby-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <textarea
                            rows={3}
                            value={meta.cleanText}
                            onChange={(e) => {
                              const nextBody = e.target.value;
                              const nextContent = meta.pdfPage
                                ? encodeChapterWithPdfPage(meta.pdfPage, nextBody)
                                : nextBody;
                              setChapters((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, content: nextContent } : item
                                )
                              );
                            }}
                            placeholder="Nội dung văn bản dùng cho Giọng đọc tự động & sách không kèm PDF (trình đọc 3D ưu tiên hiển thị nguyên bản trang PDF gốc)..."
                            className="w-full rounded-md border border-black/[0.1] bg-white p-2.5 text-[13px] text-apple-ink"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Featured Checkbox */}
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-[13.5px] font-medium text-apple-ink">
              <input
                type="checkbox"
                {...register('is_featured')}
                className="h-4 w-4 rounded border-black/20 accent-ruby-700"
              />
              <span>Đánh dấu ấn phẩm nổi bật (ưu tiên hiển thị trên Hero Banner / đầu danh sách)</span>
            </label>

            {formError && (
              <p className="rounded-lg bg-ruby-50 px-3.5 py-2.5 text-[13px] text-ruby-700">
                {formError}
              </p>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-black/[0.08] bg-apple-surface/60 px-6 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-black/[0.1] bg-white px-4 py-2 text-[13.5px] font-medium text-apple-ink hover:bg-apple-surface"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saveResource.isPending || isExtractingPdf}
              className="rounded-lg bg-ruby-700 px-5 py-2 text-[13.5px] font-semibold text-white shadow-apple-sm hover:bg-ruby-800 disabled:opacity-60 transition-colors"
            >
              {saveResource.isPending
                ? 'Đang xuất bản...'
                : editing
                  ? 'Lưu thay đổi'
                  : 'Xuất bản ngay'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
