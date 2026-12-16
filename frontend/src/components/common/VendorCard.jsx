import { Link } from 'react-router-dom';
import { Heart, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import ImageCard from './ImageCard';

export default function VendorCard({ vendor }) {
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
    <article className="group bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl overflow-hidden flex flex-col transition-colors duration-200 hover:border-[#C4A477]">
      <Link to={`/vendor/${vendor.slug || vendor.id}`} className="block relative">
        <ImageCard
          src={vendor.images?.[0]}
          alt={`${vendor.businessName} — ${vendor.category} in ${vendor.location}`}
          fallbackTitle={vendor.businessName}
          className="aspect-[4/3]"
          imgClassName="group-hover:scale-[1.03]"
        >
          <button
            type="button"
            onClick={handleToggle}
            aria-label={saved ? `Unsave ${vendor.businessName}` : `Save ${vendor.businessName}`}
            aria-pressed={saved}
            className="absolute top-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-[#FFFFFF]/90 text-[#171717] hover:bg-[#FFFFFF] transition-colors cursor-pointer"
          >
            <Heart
              className={`w-[18px] h-[18px] ${
                saved ? 'fill-[#171717] text-[#171717]' : 'text-[#171717]'
              }`}
            />
          </button>
        </ImageCard>
      </Link>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
        <div>
          <p className="text-xs text-[#77716A] flex items-center gap-1.5 flex-wrap">
            <span>{vendor.category}</span>
            <span aria-hidden="true">·</span>
            <span>{vendor.location}</span>
            {vendor.isDemo && (
              <>
                <span aria-hidden="true">·</span>
                <span>Demo Showcase</span>
              </>
            )}
          </p>

          <Link to={`/vendor/${vendor.slug || vendor.id}`} className="block mt-1.5">
            <h3 className="font-serif text-lg font-medium text-[#171717] leading-snug group-hover:text-[#77716A] transition-colors">
              {vendor.businessName}
            </h3>
          </Link>

          {vendor.startingPrice && (
            <p className="mt-2 text-xs text-[#77716A] tabular-nums">
              {vendor.startingPrice}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-[#E9E2D8] flex items-center justify-between">
          <span className="text-xs text-[#77716A]">
            {vendor.capacity || 'Managed via Utsava'}
          </span>
          <Link
            to={`/vendor/${vendor.slug || vendor.id}`}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#171717] hover:text-[#77716A] transition-colors whitespace-nowrap"
          >
            <span>View Details</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
