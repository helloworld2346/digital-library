import { create } from 'zustand';

export type UnitBannerTheme = 'ruby' | 'slate' | 'emerald';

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
}

const STORAGE_KEY = 'dl_site_settings_v1';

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

  resetDefaults: () => {
    const next = { ...DEFAULT_SITE_SETTINGS };
    persistSettings(next);
    set({ settings: next });
  },
}));
