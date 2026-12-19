import { useEffect } from 'react';
import { AlertTriangle, ShieldCheck, X } from 'lucide-react';
import { useConfirmStore } from '../../store/confirmStore';

export function ConfirmModalHost() {
  const pending = useConfirmStore((s) => s.pending);
  const respond = useConfirmStore((s) => s.respond);

  useEffect(() => {
    if (!pending) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        respond(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pending, respond]);

  if (!pending) return null;

  const isDanger = pending.tone === 'danger';

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={() => respond(false)}
    >
      <div
        className="w-full max-w-[420px] overflow-hidden rounded-xl border border-black/[0.08] bg-white shadow-apple-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-black/[0.06] px-5 py-4">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                isDanger
                  ? 'bg-red-50 text-red-600 ring-1 ring-red-200'
                  : 'bg-ruby-700/10 text-ruby-700 ring-1 ring-ruby-700/20'
              }`}
            >
              {isDanger ? (
                <AlertTriangle className="h-4.5 w-4.5" />
              ) : (
                <ShieldCheck className="h-4.5 w-4.5" />
              )}
            </span>
            <h3
              id="confirm-modal-title"
              className="text-[15.5px] font-bold tracking-tight text-apple-ink"
            >
              {pending.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => respond(false)}
            aria-label="Đóng"
            className="rounded-md p-1 text-apple-muted hover:bg-apple-surface hover:text-apple-ink transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-4">
          <p className="text-[13.5px] leading-relaxed text-apple-ink/80">
            {pending.message}
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-black/[0.06] bg-[#FAFAFB] px-5 py-3">
          <button
            type="button"
            onClick={() => respond(false)}
            className="rounded-lg border border-black/[0.1] bg-white px-4 py-2 text-[13px] font-medium text-apple-ink hover:bg-apple-surface transition-colors"
          >
            {pending.cancelLabel || 'Hủy bỏ'}
          </button>
          <button
            type="button"
            autoFocus
            onClick={() => respond(true)}
            className={`rounded-lg px-4 py-2 text-[13px] font-semibold text-white shadow-apple-sm transition-colors ${
              isDanger
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-ruby-700 hover:bg-ruby-800'
            }`}
          >
            {pending.confirmLabel || 'Xác nhận'}
          </button>
        </div>
      </div>
    </div>
  );
}
