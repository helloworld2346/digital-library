import { ClipboardCheck, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export function QuizPage() {
  return (
    <main
      className="relative min-h-[65vh] overflow-hidden py-16"
      style={{
        backgroundColor: '#F7F8FA',
        backgroundImage:
          'radial-gradient(rgba(15, 23, 42, 0.055) 1px, transparent 1px), radial-gradient(circle at 18% 20%, rgba(185, 28, 28, 0.05), transparent 42%), radial-gradient(circle at 82% 80%, rgba(217, 119, 6, 0.06), transparent 42%)',
        backgroundSize: '24px 24px, 100% 100%, 100% 100%',
      }}
    >
      <div className="mx-auto max-w-2xl px-4 text-center">
        <div className="rounded-lg border border-black/[0.08] bg-white p-8 shadow-apple-md sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg bg-ruby-50 text-ruby-700 ring-1 ring-ruby-700/15">
            <ClipboardCheck className="h-7 w-7" />
          </div>
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-ruby-700">
            Sư đoàn 5 - Quân khu 7
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-apple-ink">
            Thi trắc nghiệm trực tuyến
          </h1>
          <p className="mt-2.5 text-[14px] leading-relaxed text-apple-muted">
            Phân khu kiểm tra nhận thức chính trị, điều lệnh và chuyên môn nghiệp vụ
            trên mạng nội bộ LAN đang được xây dựng và sẽ sớm ra mắt.
          </p>
          <div className="mt-6">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-lg bg-ruby-700 px-4 py-2 text-[13.5px] font-semibold text-white shadow-apple-sm hover:bg-ruby-800 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Quay về Trang chủ</span>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
