import type { ReactNode } from 'react';

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  accent?: 'ruby' | 'emerald';
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  icon,
  accent = 'ruby',
}: SectionHeadingProps) {
  const isEmerald = accent === 'emerald';
  const primaryColor = isEmerald ? '#14534B' : '#B91C1C';
  const accentColor = isEmerald ? '#10B981' : '#D97706';

  return (
    <div className="mx-auto max-w-2xl text-center">
      {/* Eyebrow Badge with Subtle Tech Corner Brackets */}
      <div className="inline-flex items-center gap-2">
        <span
          aria-hidden="true"
          className={`h-2.5 w-1.5 border-l-[1.5px] border-t-[1.5px] border-b-[1.5px] ${
            isEmerald ? 'border-[#14534B]/40' : 'border-ruby-700/40'
          }`}
        />
        <span
          className={`inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.16em] ${
            isEmerald
              ? 'bg-[#14534B]/10 text-[#14534B]'
              : 'bg-ruby-700/10 text-ruby-700'
          }`}
        >
          {icon}
          <span>{eyebrow}</span>
        </span>
        <span
          aria-hidden="true"
          className={`h-2.5 w-1.5 border-r-[1.5px] border-t-[1.5px] border-b-[1.5px] ${
            isEmerald ? 'border-[#14534B]/40' : 'border-ruby-700/40'
          }`}
        />
      </div>

      <h2 className="mt-2 text-2xl font-bold tracking-tight text-apple-ink sm:text-[28px]">
        {title}
      </h2>

      {subtitle && (
        <p className="mt-1 text-[13.5px] leading-relaxed text-apple-muted">
          {subtitle}
        </p>
      )}

      {/* Sleek Dual-Chevron & Precision Slash Horizon Accent */}
      <div
        aria-hidden="true"
        className="mx-auto mt-2.5 flex max-w-[260px] items-center justify-center gap-2.5"
      >
        <span
          className="h-[1px] flex-1"
          style={{
            background: `linear-gradient(to right, transparent, ${primaryColor}60)`,
          }}
        />

        <div className="flex items-center gap-1.5">
          <span
            className="h-2.5 w-[1.5px] rotate-[24deg] rounded-full opacity-55"
            style={{ backgroundColor: primaryColor }}
          />
          <span
            className="h-2.5 w-[1.5px] rotate-[24deg] rounded-full opacity-80"
            style={{ backgroundColor: primaryColor }}
          />
          <span
            className="mx-1 h-2 w-2 rotate-45 ring-2 ring-offset-1"
            style={{
              backgroundColor: accentColor,
              boxShadow: `0 0 8px ${accentColor}88`,
            }}
          />
          <span
            className="h-2.5 w-[1.5px] -rotate-[24deg] rounded-full opacity-80"
            style={{ backgroundColor: primaryColor }}
          />
          <span
            className="h-2.5 w-[1.5px] -rotate-[24deg] rounded-full opacity-55"
            style={{ backgroundColor: primaryColor }}
          />
        </div>

        <span
          className="h-[1px] flex-1"
          style={{
            background: `linear-gradient(to left, transparent, ${primaryColor}60)`,
          }}
        />
      </div>
    </div>
  );
}
