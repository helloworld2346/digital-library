import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, LogIn, ShieldCheck, User, WifiOff, X } from 'lucide-react';
import { useUIStore } from '../../store/uiStore';
import { useAuthStore } from '../../store/authStore';

export function AdminNoticeModal() {
  const navigate = useNavigate();
  const { isAdminPanelOpen, setAdminPanelOpen } = useUIStore();
  const { user, login, loginDemo } = useAuthStore();

  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDemoFallback, setShowDemoFallback] = useState(false);

  if (!isAdminPanelOpen) return null;

  const handleClose = () => {
    setError(null);
    setAdminPanelOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }
    setSubmitting(true);
    setError(null);
    const result = await login(username, password);
    setSubmitting(false);

    if (result.ok) {
      setPassword('');
      setAdminPanelOpen(false);
      navigate('/admin');
      return;
    }

    setError(result.error || 'Đăng nhập không thành công.');
    if (result.networkError) {
      setShowDemoFallback(true);
    }
  };

  const handleDemoLogin = () => {
    loginDemo();
    setError(null);
    setAdminPanelOpen(false);
    navigate('/admin');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Đăng nhập Quản trị viên"
    >
      <div
        onClick={handleClose}
        className="fixed inset-0 bg-black/30 backdrop-blur-[2px]"
      />
      <div className="relative z-10 w-full max-w-md rounded-xl glass-surface-strong border border-black/[0.08] p-6 shadow-apple-lg">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-ruby-50 text-ruby-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-[16.5px] font-semibold text-apple-ink">
                {user ? 'Tài khoản Quản trị viên' : 'Đăng nhập Quản trị viên'}
              </h3>
              <p className="text-[12px] text-apple-muted">
                Cổng Thư viện Số - Sư đoàn 5
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Đóng"
            className="rounded-lg p-1.5 text-apple-muted hover:bg-black/[0.05] hover:text-apple-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-[12.5px] font-medium text-apple-ink mb-1.5">
              Tên đăng nhập
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-apple-muted" />
              <input
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="h-10 w-full rounded-lg border border-black/[0.1] bg-white pl-9 pr-3 text-[13.5px] text-apple-ink focus:border-ruby-700/40 focus:outline-none focus:ring-2 focus:ring-ruby-700/15"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-apple-ink mb-1.5">
              Mật khẩu
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-apple-muted" />
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu quản trị"
                className="h-10 w-full rounded-lg border border-black/[0.1] bg-white pl-9 pr-3 text-[13.5px] text-apple-ink focus:border-ruby-700/40 focus:outline-none focus:ring-2 focus:ring-ruby-700/15"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-ruby-200 bg-ruby-50 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ruby-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-ruby-700 text-[13.5px] font-semibold text-white shadow-apple-sm hover:bg-ruby-800 disabled:opacity-60 transition-colors"
          >
            <LogIn className="h-4 w-4" />
            <span>{submitting ? 'Đang xác thực...' : 'Đăng nhập hệ thống'}</span>
          </button>
        </form>

        <div className="mt-4 border-t border-black/[0.06] pt-4">
          <button
            type="button"
            onClick={handleDemoLogin}
            className={`flex w-full items-center justify-center gap-2 rounded-lg border px-3.5 py-2 text-[12.5px] font-medium transition-colors ${
              showDemoFallback
                ? 'border-amber-400/60 bg-amber-50 text-amber-900 hover:bg-amber-100'
                : 'border-black/[0.08] bg-apple-surface/80 text-apple-muted hover:text-apple-ink hover:bg-apple-surface'
            }`}
          >
            <WifiOff className="h-3.5 w-3.5" />
            <span>Vào chế độ Quản trị thử nghiệm (Offline Demo)</span>
          </button>
          <p className="mt-2 text-center text-[11px] text-apple-muted">
            Khi máy chủ Go + PostgreSQL đang chạy, hệ thống xác thực JWT tự động.
          </p>
        </div>
      </div>
    </div>
  );
}
