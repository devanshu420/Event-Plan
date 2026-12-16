import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function SectionHeading({
  kicker,
  title,
  subtitle,
  actionLabel,
  actionTo,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 ${className}`}
    >
      <div className="max-w-2xl">
        {kicker && (
          <p className="text-xs font-medium tracking-wide text-[#77716A] mb-2">
            {kicker}
          </p>
        )}
        <h2 className="font-serif text-2xl sm:text-3xl lg:text-[2.15rem] font-medium text-[#171717] leading-tight tracking-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-2.5 text-sm sm:text-[15px] text-[#77716A] leading-relaxed max-w-xl">
            {subtitle}
          </p>
        )}
      </div>

      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#171717] hover:text-[#77716A] transition-colors whitespace-nowrap shrink-0 self-start sm:self-end py-1 border-b border-[#171717]/30 hover:border-[#171717]"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
