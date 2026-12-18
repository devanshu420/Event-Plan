import { Link } from 'react-router-dom';
import { Heart, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import ImageCard from './ImageCard';

export default function VendorCard({ vendor, className = '' }) {
  const { isItemSaved, toggleSave } = useApp();
  const itemType = vendor.serviceSlug === 'venues' ? 'venue' : 'vendor';
  const saved = isItemSaved(itemType, vendor.slug || vendor.id);

  const handleToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleSave({
      itemType,
      itemId: vendor.slug || vendor.id,
      title: vendor.businessName,
      category: vendor.category,
      location: vendor.location,
      image: vendor.images?.[0] || '',
    });
  };

  return (
    <article
      className={`group bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl overflow-hidden flex flex-col h-full shadow-[0_1px_4px_rgba(23,23,23,0.03)] transition-all duration-200 hover:border-[#C9A66B] hover:shadow-md ${className}`}
    >
      <Link to={`/vendor/${vendor.slug || vendor.id}`} className="block relative shrink-0">
        <ImageCard
          src={vendor.images?.[0]}
          alt={`${vendor.businessName} — ${vendor.category} in ${vendor.location}`}
          fallbackTitle={vendor.businessName}
          optimizeWidth={640}
          className="aspect-[4/3]"
          imgClassName="group-hover:scale-[1.03]"
        >
          <button
            type="button"
            onClick={handleToggle}
            aria-label={saved ? `Unsave ${vendor.businessName}` : `Save ${vendor.businessName}`}
            aria-pressed={saved}
            className="absolute top-2 right-2 sm:top-3 sm:right-3 w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-full bg-[#FFFFFF]/90 text-[#171717] hover:bg-[#FFFFFF] transition-colors cursor-pointer"
          >
            <Heart
              className={`w-4 h-4 sm:w-[18px] sm:h-[18px] ${
                saved ? 'fill-[#171717] text-[#171717]' : 'text-[#171717]'
              }`}
              aria-hidden="true"
            />
          </button>
        </ImageCard>
      </Link>

      <div className="p-3 sm:p-5 flex-1 flex flex-col justify-between gap-2.5 sm:gap-3">
        <div>
          <p className="text-[11px] sm:text-xs text-[#77716A] flex items-center gap-1 flex-wrap">
            <span className="truncate">{vendor.category}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">{vendor.location}</span>
          </p>

          <Link to={`/vendor/${vendor.slug || vendor.id}`} className="block mt-1 sm:mt-1.5">
            <h3 className="font-serif text-[15px] sm:text-lg font-medium text-[#171717] leading-snug line-clamp-2 min-h-[2.4rem] sm:min-h-0 group-hover:text-[#77716A] transition-colors">
              {vendor.businessName}
            </h3>
          </Link>

          {vendor.startingPrice && (
            <p className="mt-1.5 sm:mt-2 text-[11px] sm:text-xs text-[#77716A] tabular-nums line-clamp-1">
              {vendor.startingPrice}
            </p>
          )}
        </div>

        <div className="pt-2.5 sm:pt-3 border-t border-[#EAE2D5] flex items-center justify-between gap-2">
          <span className="text-[10px] sm:text-xs text-[#77716A] truncate">
            {vendor.capacity || 'Managed via Utsava'}
          </span>
          <Link
            to={`/vendor/${vendor.slug || vendor.id}`}
            className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-medium text-[#171717] hover:text-[#77716A] transition-colors whitespace-nowrap shrink-0"
          >
            <span>View</span>
            <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
