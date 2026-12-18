import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import ImageCard from './ImageCard';

export default function CategoryCard({ title, subtitle, image, to, meta, className = '' }) {
  return (
    <Link
      to={to}
      className={`group relative block rounded-xl overflow-hidden border border-[#EAE2D5] bg-[#FFFFFF] shadow-[0_1px_4px_rgba(23,23,23,0.03)] transition-all duration-200 hover:border-[#C9A66B] hover:shadow-md ${className}`}
    >
      <ImageCard
        src={image}
        alt={title}
        fallbackTitle={title}
        optimizeWidth={640}
        className="aspect-[4/3]"
        imgClassName="group-hover:scale-[1.04]"
      >
        <div className="absolute inset-0 bg-gradient-to-t from-[#171717]/85 via-[#171717]/25 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-3 sm:p-5 flex items-end justify-between gap-2 sm:gap-3">
          <div className="min-w-0">
            {meta && (
              <p className="text-[10px] sm:text-[11px] text-[#C9A66B] font-medium mb-0.5">{meta}</p>
            )}
            <h3 className="font-serif text-sm sm:text-xl font-medium text-[#FFFFFF] leading-tight line-clamp-2">
              {title}
            </h3>
            {subtitle && (
              <p className="hidden sm:block mt-1 text-xs text-[#FFFFFF]/85 line-clamp-2 max-w-xs">
                {subtitle}
              </p>
            )}
          </div>
          <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#FFFFFF]/15 border border-[#FFFFFF]/30 text-[#FFFFFF] flex items-center justify-center shrink-0 group-hover:bg-[#FFFFFF] group-hover:text-[#171717] transition-colors">
            <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
          </span>
        </div>
      </ImageCard>
    </Link>
  );
}
