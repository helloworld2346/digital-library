import { useSiteSettingsStore } from '../../store/siteSettingsStore';

export function UnitBanner() {
  const settings = useSiteSettingsStore((s) => s.settings);

  if (!settings.unitBannerVisible) return null;

  const bannerSrc = settings.unitBannerImageUrl || '/assets/unit-banner.jpg';

  return (
    <section className="bg-white py-8 sm:py-10">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="relative overflow-hidden rounded-lg border border-black/[0.08] bg-apple-surface shadow-apple-md">
          <img
            src={bannerSrc}
            alt={settings.unitBannerTitle || 'Banner giới thiệu đơn vị'}
            className="h-auto max-h-[320px] w-full object-cover"
          />
        </div>
      </div>
    </section>
  );
}
