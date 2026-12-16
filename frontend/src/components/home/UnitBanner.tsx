import { Award } from 'lucide-react';
import { useSiteSettingsStore, type UnitBannerTheme } from '../../store/siteSettingsStore';

const THEME_GRADIENTS: Record<UnitBannerTheme, string> = {
  ruby: 'linear-gradient(120deg, #6E0E0E 0%, #991B1B 48%, #7F1212 100%)',
  slate: 'linear-gradient(120deg, #111827 0%, #1E293B 50%, #0F172A 100%)',
  emerald: 'linear-gradient(120deg, #064E3B 0%, #0F5132 50%, #0B3B2D 100%)',
};

export function UnitBanner() {
  const settings = useSiteSettingsStore((s) => s.settings);

  if (!settings.unitBannerVisible) return null;

  return (
    <section className="bg-white py-10 sm:py-12">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div
          className="relative overflow-hidden rounded-xl border border-ruby-900/20 text-white shadow-apple-lg"
          style={{ background: THEME_GRADIENTS[settings.unitBannerTheme] || THEME_GRADIENTS.ruby }}
        >
          {/* Subtle Đông Sơn drum watermark (Transparent PNG) */}
          <img
            src="/assets/trong-dong.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 h-[380px] w-[380px] object-contain opacity-[0.22] select-none"
          />

          <div className="relative z-10 grid grid-cols-1 items-center gap-8 p-6 sm:p-9 lg:grid-cols-12 lg:p-10">
            {/* Left: Unit Identity & Slogan */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center gap-3.5">
                <img
                  src="/assets/logo-su-doan-5.png"
                  alt="Biểu trưng Sư đoàn 5 - Quân khu 7"
                  className="h-14 w-14 shrink-0 object-contain drop-shadow-md sm:h-16 sm:w-16"
                />
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-amber-300">
                    <Award className="h-3.5 w-3.5" />
                    {settings.unitBannerBadge}
                  </span>
                  <h2 className="mt-0.5 text-xl font-bold tracking-tight text-white sm:text-2xl">
                    {settings.unitBannerTitle}
                  </h2>
                </div>
              </div>

              <div className="rounded-lg border border-amber-200/25 bg-black/20 px-4 py-3.5 backdrop-blur-sm">
                <p className="font-serif text-[17px] font-semibold italic leading-snug text-amber-100 sm:text-[19px]">
                  &ldquo;{settings.unitBannerSlogan}&rdquo;
                </p>
              </div>

              <p className="max-w-2xl text-[13.5px] leading-relaxed text-white/85">
                {settings.unitBannerDescription}
              </p>
            </div>

            {/* Right: Unit Photo Frame */}
            <div className="lg:col-span-5">
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-amber-200/30 bg-black/25">
                <img
                  src={settings.unitBannerImageUrl || '/assets/unit-banner.jpg'}
                  alt="Ảnh giới thiệu đơn vị & Slogan"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
