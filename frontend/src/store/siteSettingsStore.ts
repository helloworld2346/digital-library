import { create } from 'zustand';
import type { Section } from '../types/api';

export type UnitBannerTheme = 'ruby' | 'slate' | 'emerald';

export type NavIconKey =
  | 'home'
  | 'book'
  | 'file'
  | 'film'
  | 'headphones'
  | 'flame'
  | 'clipboard'
  | 'globe'
  | 'layers'
  | 'award'
  | 'star'
  | 'folder';

export interface NavTabItem {
  id: string;
  label: string;
  path: string;
  icon: NavIconKey;
  visible: boolean;
  sectionKey?: Section;
}

export interface HomeSectionsVisibility {
  bookCarousel: boolean;
  ebooks: boolean;
  documents: boolean;
  audio: boolean;
  videos: boolean;
}

export interface SiteSettings {
  heroQuote: string;
  heroQuoteAuthor: string;
  heroAutoPlaySeconds: number;
  heroFeaturedBookIds: string[];
  unitBannerVisible: boolean;
  unitBannerBadge: string;
  unitBannerTitle: string;
  unitBannerSlogan: string;
  unitBannerDescription: string;
  unitBannerImageUrl: string;
  unitBannerTheme: UnitBannerTheme;
  navTabs: NavTabItem[];
  homeSectionsVisibility: HomeSectionsVisibility;
}

const STORAGE_KEY = 'dl_site_settings_v1';

export const DEFAULT_NAV_TABS: NavTabItem[] = [
  { id: 'home', label: 'Trang chủ', path: '/', icon: 'home', visible: true },
  {
    id: 'books',
    label: 'Sách',
    path: '/library/books',
    icon: 'book',
    visible: true,
    sectionKey: 'books',
  },
  {
    id: 'documents',
    label: 'Tài liệu',
    path: '/library/documents',
    icon: 'file',
    visible: true,
    sectionKey: 'documents',
  },
  {
    id: 'videos',
    label: 'Videos',
    path: '/library/videos',
    icon: 'film',
    visible: true,
    sectionKey: 'videos',
  },
  {
    id: 'audio',
    label: 'Phòng Audio',
    path: '/library/audio',
    icon: 'headphones',
    visible: true,
    sectionKey: 'audio',
  },
  {
    id: 'movements',
    label: 'Phong trào',
    path: '/library/movements',
    icon: 'flame',
    visible: true,
    sectionKey: 'movements',
  },
  {
    id: 'quiz',
    label: 'Thi trắc nghiệm',
    path: '/quiz',
    icon: 'clipboard',
    visible: true,
  },
];

export const DEFAULT_HOME_SECTIONS_VISIBILITY: HomeSectionsVisibility = {
  bookCarousel: true,
  ebooks: true,
  documents: true,
  audio: true,
  videos: true,
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  heroQuote:
    'Bất luận làm công việc gì cũng cần phải đọc sách. Siêng xem sách và xem được nhiều sách là một việc đáng quý.',
  heroQuoteAuthor: 'Chủ tịch Hồ Chí Minh',
  heroAutoPlaySeconds: 6.5,
  heroFeaturedBookIds: [],
  unitBannerVisible: true,
  unitBannerBadge: 'Truyền thống 23-11-1965 - Quân khu 7',
  unitBannerTitle: 'SƯ ĐOÀN 5 — ANH HÙNG LỰC LƯỢNG VŨ TRANG NHÂN DÂN',
  unitBannerSlogan:
    'Đoàn kết trung dũng, cơ động linh hoạt, tự lực tự cường, đánh thắng mọi kẻ thù',
  unitBannerDescription:
    'Không gian Thư viện Số điện tử góp phần xây dựng môi trường văn hóa đọc chính quy, hiện đại; lưu giữ, lan tỏa giá trị truyền thống và nâng cao tri thức cho cán bộ, chiến sĩ toàn Sư đoàn.',
  unitBannerImageUrl: '/assets/unit-banner.jpg',
  unitBannerTheme: 'ruby',
  navTabs: DEFAULT_NAV_TABS,
  homeSectionsVisibility: DEFAULT_HOME_SECTIONS_VISIBILITY,
};

function loadInitialSettings(): SiteSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SITE_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<SiteSettings>;
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...parsed,
      heroFeaturedBookIds: Array.isArray(parsed.heroFeaturedBookIds)
        ? parsed.heroFeaturedBookIds
        : [],
      navTabs:
        Array.isArray(parsed.navTabs) && parsed.navTabs.length > 0
          ? parsed.navTabs
          : DEFAULT_NAV_TABS,
      homeSectionsVisibility: {
        ...DEFAULT_HOME_SECTIONS_VISIBILITY,
        ...(parsed.homeSectionsVisibility || {}),
      },
    };
  } catch {
    return { ...DEFAULT_SITE_SETTINGS };
  }
}

function persistSettings(settings: SiteSettings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore quota errors
  }
}

interface SiteSettingsState {
  settings: SiteSettings;
  updateSettings: (patch: Partial<SiteSettings>) => void;
  setHeroFeaturedBookOrder: (ids: string[]) => void;
  addNavTab: (tab: Omit<NavTabItem, 'id'>) => void;
  updateNavTab: (id: string, patch: Partial<NavTabItem>) => void;
  removeNavTab: (id: string) => void;
  moveNavTab: (id: string, direction: 'up' | 'down') => void;
  resetNavTabs: () => void;
  setHomeSectionVisible: (key: keyof HomeSectionsVisibility, visible: boolean) => void;
  resetDefaults: () => void;
}

export const useSiteSettingsStore = create<SiteSettingsState>((set, get) => ({
  settings: loadInitialSettings(),

  updateSettings: (patch) => {
    const next: SiteSettings = { ...get().settings, ...patch };
    persistSettings(next);
    set({ settings: next });
  },

  setHeroFeaturedBookOrder: (ids) => {
    const next: SiteSettings = { ...get().settings, heroFeaturedBookIds: ids };
    persistSettings(next);
    set({ settings: next });
  },

  addNavTab: (tab) => {
    const id = `tab-${Date.now().toString(36)}`;
    const nextTabs = [...get().settings.navTabs, { ...tab, id }];
    const next: SiteSettings = { ...get().settings, navTabs: nextTabs };
    persistSettings(next);
    set({ settings: next });
  },

  updateNavTab: (id, patch) => {
    const nextTabs = get().settings.navTabs.map((t) =>
      t.id === id ? { ...t, ...patch } : t
    );
    const next: SiteSettings = { ...get().settings, navTabs: nextTabs };
    persistSettings(next);
    set({ settings: next });
  },

  removeNavTab: (id) => {
    const nextTabs = get().settings.navTabs.filter((t) => t.id !== id);
    const next: SiteSettings = { ...get().settings, navTabs: nextTabs };
    persistSettings(next);
    set({ settings: next });
  },

  moveNavTab: (id, direction) => {
    const list = [...get().settings.navTabs];
    const idx = list.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= list.length) return;
    const [item] = list.splice(idx, 1);
    list.splice(swapIdx, 0, item);
    const next: SiteSettings = { ...get().settings, navTabs: list };
    persistSettings(next);
    set({ settings: next });
  },

  resetNavTabs: () => {
    const next: SiteSettings = {
      ...get().settings,
      navTabs: DEFAULT_NAV_TABS.map((t) => ({ ...t })),
    };
    persistSettings(next);
    set({ settings: next });
  },

  setHomeSectionVisible: (key, visible) => {
    const next: SiteSettings = {
      ...get().settings,
      homeSectionsVisibility: {
        ...get().settings.homeSectionsVisibility,
        [key]: visible,
      },
    };
    persistSettings(next);
    set({ settings: next });
  },

  resetDefaults: () => {
    const next = { ...DEFAULT_SITE_SETTINGS };
    persistSettings(next);
    set({ settings: next });
  },
}));
