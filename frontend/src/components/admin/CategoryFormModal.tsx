import { useEffect, useState } from 'react';
import { FolderPlus, X } from 'lucide-react';
import { useSaveCategory } from '../../api/admin';
import { flattenCategories } from '../../data/demoStore';
import { CustomSelect, type SelectOption } from '../common/CustomSelect';
import { SECTIONS, type Category, type Section } from '../../types/api';
import { confirmAction } from '../../store/confirmStore';
import { recordAuditLog } from '../../store/auditLogStore';

interface CategoryFormModalProps {
  open: boolean;
  section: Section;
  categories: Category[];
  editing?: Category | null;
  defaultParentId?: string | null;
  onClose: () => void;
}

export function CategoryFormModal({
  open,
  section,
  categories,
  editing,
  defaultParentId = null,
  onClose,
}: CategoryFormModalProps) {
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState<string>('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const saveCategory = useSaveCategory();

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editing) {
      setName(editing.name);
      setParentId(editing.parent_id || '');
      setDescription(editing.description || '');
      setSortOrder(editing.sort_order || 0);
    } else {
      setName('');
      setParentId(defaultParentId || '');
      setDescription('');
      setSortOrder(0);
    }
  }, [open, editing, defaultParentId]);

  if (!open) return null;

  const sectionLabel = SECTIONS.find((s) => s.key === section)?.label || section;
  const flatCats = flattenCategories(categories).filter((c) => c.id !== editing?.id);
  const parentOptions: SelectOption<string>[] = [
    { value: '', label: 'Chuyên mục gốc (Cấp 1)' },
    ...flatCats.map((c) => ({
      value: c.id,
      label: c.parent_id ? `-- ${c.name}` : c.name,
    })),
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Vui lòng nhập tên chuyên mục.');
      return;
    }
    setError(null);
    const catName = name.trim();
    const ok = await confirmAction({
      title: editing ? 'Xác nhận cập nhật chuyên mục?' : 'Xác nhận tạo chuyên mục mới?',
      message: editing
        ? `Lưu thay đổi cho chuyên mục "${catName}"?`
        : `Thêm mới chuyên mục "${catName}" vào phân khu ${sectionLabel}?`,
      confirmLabel: editing ? 'Cập nhật' : 'Tạo chuyên mục',
    });
    if (!ok) return;

    try {
      await saveCategory.mutateAsync({
        id: editing?.id,
        section,
        parent_id: parentId || null,
        name: catName,
        description: description.trim(),
        sort_order: Number(sortOrder) || 0,
      });
      recordAuditLog(
        editing ? 'UPDATE' : 'CREATE',
        'category',
        catName,
        editing
          ? `Cập nhật chuyên mục thuộc phân khu ${sectionLabel}`
          : `Tạo chuyên mục mới thuộc phân khu ${sectionLabel}`
      );
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg || 'Không thể lưu chuyên mục. Vui lòng thử lại.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editing ? 'Chỉnh sửa chuyên mục' : 'Thêm chuyên mục mới'}
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/30 backdrop-blur-[2px]"
      />

      <div className="relative z-10 w-full max-w-md rounded-xl border border-black/[0.08] bg-white p-6 shadow-apple-lg">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ruby-50 text-ruby-700">
              <FolderPlus className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-[16px] font-semibold text-apple-ink">
                {editing ? 'Chỉnh sửa chuyên mục' : 'Thêm chuyên mục mới'}
              </h3>
              <p className="text-[12px] text-apple-muted">Phân khu: {sectionLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-apple-muted hover:bg-apple-surface hover:text-apple-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-[12.5px] font-medium text-apple-ink mb-1.5">
              Tên chuyên mục <span className="text-ruby-700">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Nghị quyết, Lịch sử Việt Nam..."
              className="h-10 w-full rounded-lg border border-black/[0.1] bg-apple-surface/60 px-3 text-[13.5px] text-apple-ink focus:border-ruby-700/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-ruby-700/15"
            />
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-apple-ink mb-1.5">
              Thuộc chuyên mục cha
            </label>
            <CustomSelect
              value={parentId}
              options={parentOptions}
              onChange={(val) => setParentId(val)}
              ariaLabel="Chọn chuyên mục cha"
              className="w-full"
              align="left"
              size="md"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-[12.5px] font-medium text-apple-ink mb-1.5">
                Mô tả ngắn
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ghi chú nội dung chuyên mục"
                className="h-10 w-full rounded-lg border border-black/[0.1] bg-apple-surface/60 px-3 text-[13px] text-apple-ink focus:border-ruby-700/40 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-apple-ink mb-1.5">
                Thứ tự
              </label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="h-10 w-full rounded-lg border border-black/[0.1] bg-apple-surface/60 px-3 text-[13px] text-apple-ink focus:border-ruby-700/40 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-ruby-50 px-3 py-2 text-[12.5px] text-ruby-700">{error}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-black/[0.1] bg-white px-4 py-2 text-[13px] font-medium text-apple-ink hover:bg-apple-surface"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saveCategory.isPending}
              className="rounded-lg bg-ruby-700 px-4 py-2 text-[13px] font-medium text-white hover:bg-ruby-800 disabled:opacity-60 transition-colors"
            >
              {saveCategory.isPending
                ? 'Đang lưu...'
                : editing
                  ? 'Lưu thay đổi'
                  : 'Thêm chuyên mục'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
