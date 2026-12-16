import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import ImageCard from './ImageCard';

export default function CategoryCard({ title, subtitle, image, to, meta }) {
  return (
    <Link
      to={to}
      className="group relative block rounded-xl overflow-hidden border border-[#E9E2D8] bg-[#FFFFFF] transition-colors duration-200 hover:border-[#C4A477]"
    >
      <ImageCard
        src={image}
        alt={title}
        fallbackTitle={title}
        className="aspect-[4/3]"
        imgClassName="group-hover:scale-[1.04]"
      >
        <div className="absolute inset-0 bg-gradient-to-t from-[#171717]/80 via-[#171717]/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-3">
          <div>
            {meta && (
              <p className="text-[11px] text-[#FFFFFF]/80 mb-0.5">{meta}</p>
            )}
            <h3 className="font-serif text-lg sm:text-xl font-medium text-[#FFFFFF] leading-tight">
              {title}
            </h3>
            {subtitle && (
              <p className="mt-1 text-xs text-[#FFFFFF]/85 line-clamp-2 max-w-xs">
                {subtitle}
              </p>
            )}
          </div>
          <span className="w-8 h-8 rounded-full bg-[#FFFFFF]/15 border border-[#FFFFFF]/30 text-[#FFFFFF] flex items-center justify-center shrink-0 group-hover:bg-[#FFFFFF] group-hover:text-[#171717] transition-colors">
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </span>
        </div>
      </ImageCard>
    </Link>
  );
}
