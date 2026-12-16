import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

interface CustomSelectProps<T extends string = string> {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel?: string;
  icon?: ReactNode;
  className?: string;
  align?: 'left' | 'right';
  size?: 'sm' | 'md';
}

export function CustomSelect<T extends string = string>({
  value,
  options,
  onChange,
  ariaLabel,
  icon,
  className = 'w-full',
  align = 'left',
  size = 'sm',
}: CustomSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = options.find((opt) => opt.value === value) || options[0];

  useEffect(() => {
    if (!open) return;
    function handleOutsideClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const sizeClass = size === 'md' ? 'h-10 text-[13.5px]' : 'h-9 text-[12.5px]';

  return (
    <div ref={containerRef} className={`relative block ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex ${sizeClass} w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 font-medium text-apple-ink transition-all duration-150 ${
          open
            ? 'border-ruby-700/45 ring-2 ring-ruby-700/12'
            : 'border-black/[0.1] hover:border-black/[0.2] hover:bg-apple-surface/40'
        }`}
      >
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          {icon && <span className="shrink-0 text-apple-muted">{icon}</span>}
          <span className="truncate">{selectedOption?.label}</span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-apple-muted transition-transform duration-200 ${
            open ? 'rotate-180 text-ruby-700' : ''
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute top-full z-[80] mt-1.5 min-w-full w-max max-w-[min(360px,88vw)] max-h-64 overflow-y-auto overscroll-contain rounded-xl border border-black/[0.1] bg-white p-1 shadow-[0_16px_40px_-10px_rgba(0,0,0,0.22)] ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-[13px] transition-colors ${
                    isSelected
                      ? 'bg-ruby-50 font-semibold text-ruby-700'
                      : 'text-apple-ink hover:bg-apple-surface'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-ruby-700" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
