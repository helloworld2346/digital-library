import { Shield, Award, ImageIcon } from 'lucide-react';

export function UnitBanner() {
  return (
    <section className="bg-white py-10 sm:py-12">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div
          className="relative overflow-hidden rounded-xl border border-ruby-900/20 text-white shadow-apple-lg"
          style={{
            background:
              'linear-gradient(120deg, #6E0E0E 0%, #991B1B 48%, #7F1212 100%)',
          }}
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
                    Truyền thống 23-11-1965 - Quân khu 7
                  </span>
                  <h2 className="mt-0.5 text-xl font-bold tracking-tight text-white sm:text-2xl">
                    SƯ ĐOÀN 5 — ANH HÙNG LỰC LƯỢNG VŨ TRANG NHÂN DÂN
                  </h2>
                </div>
              </div>

              <div className="rounded-lg border border-amber-200/25 bg-black/20 px-4 py-3.5 backdrop-blur-sm">
                <p className="font-serif text-[17px] font-semibold italic leading-snug text-amber-100 sm:text-[19px]">
                  &ldquo;Đoàn kết trung dũng, cơ động linh hoạt, tự lực tự cường, đánh thắng mọi kẻ
                  thù&rdquo;
                </p>
              </div>

              <p className="max-w-2xl text-[13.5px] leading-relaxed text-white/85">
                Không gian Thư viện Số điện tử góp phần xây dựng môi trường văn hóa đọc chính quy,
                hiện đại; lưu giữ, lan tỏa giá trị truyền thống và nâng cao tri thức cho cán bộ,
                chiến sĩ toàn Sư đoàn.
              </p>
            </div>

            {/* Right: Ready-to-replace Unit Photo Frame */}
            <div className="lg:col-span-5">
              <div className="relative flex aspect-[16/9] w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-amber-200/30 bg-black/25 p-5 text-center backdrop-blur-sm">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-amber-200/30 bg-white/10 text-amber-200">
                  <ImageIcon className="h-5 w-5" />
                </div>
                <p className="mt-3 text-[13.5px] font-semibold text-white">
                  Khung ảnh giới thiệu đơn vị &amp; Slogan
                </p>
                <p className="mt-1 max-w-xs text-[12px] text-white/70">
                  Ảnh mẫu tạm thời — bạn có thể thay bằng ảnh hoạt động đơn vị (16:9) bất cứ lúc nào.
                </p>
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-amber-200">
                  <Shield className="h-3 w-3" />
                  <span>public/assets/unit-banner.jpg</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
