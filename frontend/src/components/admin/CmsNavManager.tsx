import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  BookOpen,
  Check,
  ClipboardCheck,
  Eye,
  EyeOff,
  FileText,
  Film,
  Flame,
  Folder,
  Globe,
  Headphones,
  Home,
  Layers,
  Plus,
  RotateCcw,
  Star,
  Trash2,
} from 'lucide-react';
import {
  useSiteSettingsStore,
  type HomeSectionsVisibility,
  type NavIconKey,
  type NavTabItem,
} from '../../store/siteSettingsStore';
import { SECTIONS, type Section } from '../../types/api';
import { confirmAction } from '../../store/confirmStore';
import { recordAuditLog } from '../../store/auditLogStore';

const ICON_OPTIONS: { key: NavIconKey; label: string; Icon: typeof Home }[] = [
  { key: 'home', label: 'Trang chủ', Icon: Home },
  { key: 'book', label: 'Sách', Icon: BookOpen },
  { key: 'file', label: 'Tài liệu', Icon: FileText },
  { key: 'film', label: 'Video', Icon: Film },
  { key: 'headphones', label: 'Audio', Icon: Headphones },
  { key: 'flame', label: 'Phong trào', Icon: Flame },
  { key: 'clipboard', label: 'Trắc nghiệm', Icon: ClipboardCheck },
  { key: 'layers', label: 'Danh mục', Icon: Layers },
  { key: 'folder', label: 'Thư mục', Icon: Folder },
  { key: 'award', label: 'Thành tích', Icon: Award },
  { key: 'star', label: 'Nổi bật', Icon: Star },
  { key: 'globe', label: 'Liên kết', Icon: Globe },
];

const HOME_SECTION_LABELS: {
  key: keyof HomeSectionsVisibility;
  label: string;
  desc: string;
}[] = [
  {
    key: 'bookCarousel',
    label: 'Băng chuyền Sách Mới',
    desc: 'Dải sách mới tự trôi ngang ngay sau bố cục 3 cột đầu trang',
  },
  {
    key: 'ebooks',
    label: 'Tủ sách điện tử',
    desc: 'Lưới 2 hàng hiển thị 10 cuốn sách đọc trực tuyến 3D',
  },
  {
    key: 'documents',
    label: 'Văn bản chỉ đạo điều hành',
    desc: 'Danh sách Nghị quyết, Chỉ thị, Công văn mới cập nhật',
  },
  {
    key: 'audio',
    label: 'Phòng Audio',
    desc: 'Không gian nghe sách nói & phát thanh nội bộ',
  },
  {
    key: 'videos',
    label: 'Thư viện Videos',
    desc: 'Khu vực phim tư liệu, bài giảng & phóng sự',
  },
];

export function CmsNavManager() {
  const {
    settings,
    addNavTab,
    updateNavTab,
    removeNavTab,
    moveNavTab,
    resetNavTabs,
    setHomeSectionVisible,
  } = useSiteSettingsStore();

  const [newLabel, setNewLabel] = useState('');
  const [newPath, setNewPath] = useState('/library/books');
  const [newIcon, setNewIcon] = useState<NavIconKey>('layers');
  const [newSectionKey, setNewSectionKey] = useState<Section | ''>('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const flash = (msg: string) => {
    setSavedMsg(msg);
    window.setTimeout(() => setSavedMsg(null), 2400);
  };

  const handleAddTab = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = newLabel.trim();
    const path = newPath.trim();
    if (!label || !path) return;
    const ok = await confirmAction({
      title: 'Xác nhận thêm tab Navbar?',
      message: `Thêm tab "${label}" (${path}) lên thanh điều hướng công khai?`,
      confirmLabel: 'Thêm tab',
    });
    if (!ok) return;
    addNavTab({
      label,
      path,
      icon: newIcon,
      visible: true,
      sectionKey: newSectionKey || undefined,
    });
    recordAuditLog('CREATE', 'nav_tab', label, `Thêm tab mới (${path}) lên Navbar`);
    setNewLabel('');
    setNewPath('/library/books');
    setNewSectionKey('');
    flash(`Đã thêm tab "${label}" lên thanh điều hướng.`);
  };

  const renderIcon = (key: NavIconKey) => {
    const found = ICON_OPTIONS.find((o) => o.key === key) || ICON_OPTIONS[0];
    const IconComp = found.Icon;
    return <IconComp className="h-4 w-4" />;
  };

  const handleUpdate = (tab: NavTabItem, patch: Partial<NavTabItem>) => {
    updateNavTab(tab.id, patch);
  };

  return (
    <div className="space-y-6">
      {savedMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[13px] font-medium text-emerald-800">
          <Check className="h-4 w-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {/* 1. Dynamic Navbar Tabs */}
      <div className="rounded-xl border border-black/[0.08] bg-white p-5 shadow-apple-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/[0.06] pb-4">
          <div>
            <h2 className="text-[16px] font-bold text-apple-ink">
              Quản lý Tabs trên Navbar
            </h2>
            <p className="mt-0.5 text-[13px] text-apple-muted">
              Thêm, đổi tên, sắp xếp thứ tự hoặc ẩn/hiện các tab hiển thị trực tiếp trên thanh điều hướng công khai.
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              const ok = await confirmAction({
                title: 'Khôi phục Tabs Navbar mặc định?',
                message: 'Toàn bộ các tab tùy chỉnh sẽ được đặt lại về danh sách mặc định ban đầu.',
                confirmLabel: 'Khôi phục',
                tone: 'danger',
              });
              if (!ok) return;
              resetNavTabs();
              recordAuditLog('RESET', 'nav_tab', 'Navbar Tabs', 'Khôi phục toàn bộ tabs Navbar về mặc định');
              flash('Đã khôi phục tabs Navbar mặc định.');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-black/[0.1] bg-white px-3 py-1.5 text-[12.5px] font-medium text-apple-ink hover:border-ruby-700/30 hover:text-ruby-700 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Mặc định</span>
          </button>
        </div>

        {/* Tab List */}
        <div className="mt-4 space-y-2">
          {settings.navTabs.map((tab, idx) => {
            const isEditing = editingId === tab.id;
            return (
              <div
                key={tab.id}
                className={`rounded-lg border px-3.5 py-2.5 transition-colors ${
                  tab.visible
                    ? 'border-black/[0.08] bg-[#FAFAFB]/70'
                    : 'border-dashed border-black/[0.12] bg-black/[0.02] opacity-70'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white text-ruby-700 ring-1 ring-black/[0.07]">
                      {renderIcon(tab.icon)}
                    </span>
                    {isEditing ? (
                      <div className="flex flex-wrap flex-1 items-center gap-2">
                        <input
                          type="text"
                          value={tab.label}
                          onChange={(e) => handleUpdate(tab, { label: e.target.value })}
                          placeholder="Tên tab"
                          className="h-8 w-40 rounded-md border border-black/[0.12] bg-white px-2.5 text-[13px] text-apple-ink focus:border-ruby-700/50 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={tab.path}
                          onChange={(e) => handleUpdate(tab, { path: e.target.value })}
                          placeholder="/library/books"
                          className="h-8 w-48 rounded-md border border-black/[0.12] bg-white px-2.5 font-mono text-[12px] text-apple-ink focus:border-ruby-700/50 focus:outline-none"
                        />
                        <select
                          value={tab.icon}
                          onChange={(e) =>
                            handleUpdate(tab, { icon: e.target.value as NavIconKey })
                          }
                          className="h-8 rounded-md border border-black/[0.12] bg-white px-2 text-[12.5px] text-apple-ink focus:border-ruby-700/50 focus:outline-none"
                        >
                          {ICON_OPTIONS.map((opt) => (
                            <option key={opt.key} value={opt.key}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <select
                          value={tab.sectionKey || ''}
                          onChange={(e) =>
                            handleUpdate(tab, {
                              sectionKey: (e.target.value || undefined) as Section | undefined,
                            })
                          }
                          className="h-8 rounded-md border border-black/[0.12] bg-white px-2 text-[12.5px] text-apple-ink focus:border-ruby-700/50 focus:outline-none"
                        >
                          <option value="">Không gắn phân khu</option>
                          {SECTIONS.map((s) => (
                            <option key={s.key} value={s.key}>
                              Phân khu: {s.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirmAction({
                              title: 'Lưu thay đổi tab Navbar?',
                              message: `Xác nhận cập nhật tab "${tab.label}" (${tab.path})?`,
                              confirmLabel: 'Lưu thay đổi',
                            });
                            if (!ok) return;
                            setEditingId(null);
                            recordAuditLog('UPDATE', 'nav_tab', tab.label, `Cập nhật thông tin tab (${tab.path})`);
                            flash(`Đã lưu thay đổi tab "${tab.label}".`);
                          }}
                          className="h-8 rounded-md bg-ruby-700 px-3 text-[12px] font-semibold text-white hover:bg-ruby-800"
                        >
                          Xong
                        </button>
                      </div>
                    ) : (
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-[13.5px] font-semibold text-apple-ink">
                            {tab.label}
                          </span>
                          <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-apple-muted ring-1 ring-black/[0.06]">
                            {tab.path}
                          </span>
                          {!tab.visible && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-amber-800">
                              Đang ẩn
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={async () => {
                          const ok = await confirmAction({
                            title: 'Đổi vị trí tab Navbar?',
                            message: `Di chuyển tab "${tab.label}" lên trước một vị trí?`,
                          });
                          if (!ok) return;
                          moveNavTab(tab.id, 'up');
                          recordAuditLog('UPDATE', 'nav_tab', tab.label, 'Di chuyển tab lên trước trên Navbar');
                        }}
                        title="Di chuyển lên"
                        className="rounded-md border border-black/[0.08] bg-white p-1.5 text-apple-ink/70 hover:text-ruby-700 disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === settings.navTabs.length - 1}
                        onClick={async () => {
                          const ok = await confirmAction({
                            title: 'Đổi vị trí tab Navbar?',
                            message: `Di chuyển tab "${tab.label}" xuống sau một vị trí?`,
                          });
                          if (!ok) return;
                          moveNavTab(tab.id, 'down');
                          recordAuditLog('UPDATE', 'nav_tab', tab.label, 'Di chuyển tab xuống sau trên Navbar');
                        }}
                        title="Di chuyển xuống"
                        className="rounded-md border border-black/[0.08] bg-white p-1.5 text-apple-ink/70 hover:text-ruby-700 disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(tab.id)}
                        className="rounded-md border border-black/[0.08] bg-white px-2.5 py-1 text-[12px] font-medium text-apple-ink hover:border-ruby-700/30 hover:text-ruby-700"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await confirmAction({
                            title: tab.visible ? 'Ẩn tab trên Navbar?' : 'Hiện tab trên Navbar?',
                            message: tab.visible
                              ? `Ẩn tab "${tab.label}" khỏi thanh điều hướng công khai?`
                              : `Hiển thị lại tab "${tab.label}" trên thanh điều hướng công khai?`,
                          });
                          if (!ok) return;
                          updateNavTab(tab.id, { visible: !tab.visible });
                          recordAuditLog(
                            'TOGGLE',
                            'nav_tab',
                            tab.label,
                            tab.visible ? 'Ẩn tab khỏi Navbar' : 'Hiển thị lại tab trên Navbar'
                          );
                          flash(
                            tab.visible
                              ? `Đã ẩn tab "${tab.label}".`
                              : `Đã hiện tab "${tab.label}".`
                          );
                        }}
                        title={tab.visible ? 'Ẩn tab' : 'Hiện tab'}
                        className="rounded-md border border-black/[0.08] bg-white p-1.5 text-apple-ink/70 hover:text-ruby-700"
                      >
                        {tab.visible ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await confirmAction({
                            title: 'Xóa tab khỏi Navbar?',
                            message: `Xác nhận xóa vĩnh viễn tab "${tab.label}" khỏi thanh điều hướng?`,
                            confirmLabel: 'Xóa tab',
                            tone: 'danger',
                          });
                          if (!ok) return;
                          removeNavTab(tab.id);
                          recordAuditLog('DELETE', 'nav_tab', tab.label, `Xóa tab (${tab.path}) khỏi Navbar`);
                          flash(`Đã xóa tab "${tab.label}".`);
                        }}
                        title="Xóa tab"
                        className="rounded-md border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Add New Tab Form */}
        <form
          onSubmit={handleAddTab}
          className="mt-5 grid grid-cols-1 gap-3 rounded-lg border border-dashed border-ruby-700/25 bg-[#FDF8F8] p-4 sm:grid-cols-12"
        >
          <div className="sm:col-span-3">
            <label className="mb-1 block text-[11.5px] font-semibold text-apple-ink">
              Tên tab mới *
            </label>
            <input
              type="text"
              required
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Ví dụ: Tư liệu ảnh"
              className="h-9 w-full rounded-md border border-black/[0.12] bg-white px-3 text-[13px] text-apple-ink focus:border-ruby-700/50 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="mb-1 block text-[11.5px] font-semibold text-apple-ink">
              Đường dẫn / URL *
            </label>
            <input
              type="text"
              required
              value={newPath}
              onChange={(e) => setNewPath(e.target.value)}
              placeholder="/library/books hoặc https://..."
              className="h-9 w-full rounded-md border border-black/[0.12] bg-white px-3 font-mono text-[12px] text-apple-ink focus:border-ruby-700/50 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[11.5px] font-semibold text-apple-ink">
              Biểu tượng
            </label>
            <select
              value={newIcon}
              onChange={(e) => setNewIcon(e.target.value as NavIconKey)}
              className="h-9 w-full rounded-md border border-black/[0.12] bg-white px-2.5 text-[12.5px] text-apple-ink focus:border-ruby-700/50 focus:outline-none"
            >
              {ICON_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[11.5px] font-semibold text-apple-ink">
              Gắn phân khu
            </label>
            <select
              value={newSectionKey}
              onChange={(e) => setNewSectionKey(e.target.value as Section | '')}
              className="h-9 w-full rounded-md border border-black/[0.12] bg-white px-2.5 text-[12.5px] text-apple-ink focus:border-ruby-700/50 focus:outline-none"
            >
              <option value="">Tùy chỉnh</option>
              {SECTIONS.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-ruby-700 px-3 text-[13px] font-semibold text-white hover:bg-ruby-800 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Thêm tab</span>
            </button>
          </div>
        </form>
      </div>

      {/* 2. Homepage Section Visibility */}
      <div className="rounded-xl border border-black/[0.08] bg-white p-5 shadow-apple-sm">
        <div className="border-b border-black/[0.06] pb-4">
          <h2 className="text-[16px] font-bold text-apple-ink">
            Bật / Tắt các khối nội dung Trang chủ
          </h2>
          <p className="mt-0.5 text-[13px] text-apple-muted">
            Chủ động ẩn hoặc hiển thị từng khu vực chức năng trên trang chủ mà không cần sửa mã nguồn.
          </p>
        </div>

        <div className="mt-4 divide-y divide-black/[0.06]">
          {HOME_SECTION_LABELS.map((item) => {
            const enabled = settings.homeSectionsVisibility[item.key];
            return (
              <div
                key={item.key}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="text-[14px] font-semibold text-apple-ink">{item.label}</p>
                  <p className="text-[12.5px] text-apple-muted">{item.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await confirmAction({
                      title: enabled ? 'Ẩn khối nội dung Trang chủ?' : 'Hiện khối nội dung Trang chủ?',
                      message: enabled
                        ? `Ẩn khối "${item.label}" trên trang chủ công khai?`
                        : `Hiển thị lại khối "${item.label}" trên trang chủ công khai?`,
                    });
                    if (!ok) return;
                    setHomeSectionVisible(item.key, !enabled);
                    recordAuditLog(
                      'TOGGLE',
                      'home_section',
                      item.label,
                      !enabled ? 'Bật hiển thị khối trên trang chủ' : 'Ẩn khối khỏi trang chủ'
                    );
                    flash(
                      !enabled
                        ? `Đã bật hiển thị "${item.label}".`
                        : `Đã ẩn "${item.label}" trên trang chủ.`
                    );
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
                    enabled
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100'
                      : 'bg-apple-surface text-apple-muted ring-1 ring-black/[0.08] hover:text-apple-ink'
                  }`}
                >
                  {enabled ? (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      <span>Đang hiển thị</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>Đang ẩn</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
