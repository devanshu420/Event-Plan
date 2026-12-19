import { Link } from 'react-router-dom';
import { Heart, ArrowRight, Star, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import ImageCard from './ImageCard';

export default function VendorCard({ vendor, className = '' }) {
  const { isItemSaved, toggleSave } = useApp();
  const slug = vendor.slug || vendor.id || vendor._id;
  const vendorId = vendor.id || vendor._id;
  const name = vendor.businessName || vendor.title;
  const category = vendor.primaryCategoryId?.name || vendor.vendorType || vendor.category || 'Vendor';
  const location = vendor.city || vendor.location || 'Orai';
  const primaryImage =
    vendor.profileImage ||
    vendor.coverImage ||
    vendor.portfolio?.[0]?.url ||
    vendor.images?.[0]?.url ||
    vendor.images?.[0] ||
    '';
  const priceLabel = vendor.pricing?.displayLabel || vendor.startingPrice || 'Custom Quote';
  const avgRating = Number(vendor.rating?.average || 0);
  const totalReviews = Number(vendor.rating?.totalReviews || 0);

  const itemType = vendor.serviceSlug === 'venues' ? 'venue' : 'vendor';
  const saved = isItemSaved(itemType, slug);

  const handleToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleSave({
      itemType,
      itemId: slug,
      title: name,
      category,
      location,
      image: primaryImage,
    });
  };

  return (
    <article
      className={`group bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl overflow-hidden flex flex-col h-full shadow-[0_1px_4px_rgba(23,23,23,0.03)] transition-all duration-200 hover:border-[#C9A66B] hover:shadow-md ${className}`}
    >
      <Link to={`/vendor/${slug}`} className="block relative shrink-0">
        <ImageCard
          src={primaryImage}
          alt={`${name} — ${category} in ${location}`}
          fallbackTitle={name}
          optimizeWidth={640}
          className="aspect-[4/3]"
          imgClassName="group-hover:scale-[1.03]"
        >
          {vendor.isFeatured && (
            <span className="absolute top-2 left-2 sm:top-3 sm:left-3 px-2 py-0.5 rounded-full bg-[#171717]/85 text-[#C9A66B] text-[10px] font-semibold inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              <span>Featured</span>
            </span>
          )}
          <button
            type="button"
            onClick={handleToggle}
            aria-label={saved ? `Unsave ${name}` : `Save ${name}`}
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
          <div className="flex items-center justify-between gap-1.5 text-[11px] sm:text-xs text-[#77716A]">
            <span className="truncate">{category} · {location}</span>
            {totalReviews > 0 && (
              <span className="inline-flex items-center gap-0.5 font-semibold text-[#171717] shrink-0">
                <Star className="w-3 h-3 fill-[#C9A66B] text-[#C9A66B]" aria-hidden="true" />
                <span>{avgRating.toFixed(1)}</span>
                <span className="text-[#77716A] font-normal">({totalReviews})</span>
              </span>
            )}
          </div>

          <Link to={`/vendor/${slug}`} className="block mt-1 sm:mt-1.5">
            <h3 className="font-serif text-[15px] sm:text-lg font-medium text-[#171717] leading-snug line-clamp-2 min-h-[2.4rem] sm:min-h-0 group-hover:text-[#77716A] transition-colors">
              {name}
            </h3>
          </Link>

          <p className="mt-1.5 text-[11px] sm:text-xs text-[#77716A] tabular-nums line-clamp-1">
            {priceLabel}
          </p>
        </div>

        <div className="pt-2.5 sm:pt-3 border-t border-[#EAE2D5] flex items-center justify-between gap-2">
          <Link
            to={`/plan?vendorId=${encodeURIComponent(vendorId)}&vendorName=${encodeURIComponent(name)}&city=${encodeURIComponent(location)}`}
            className="text-[11px] sm:text-xs font-semibold text-[#171717] underline underline-offset-4 hover:text-[#77716A] whitespace-nowrap"
          >
            Get a Quote
          </Link>
          <Link
            to={`/vendor/${slug}`}
            className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-medium text-[#171717] hover:text-[#77716A] transition-colors whitespace-nowrap shrink-0"
          >
            <span>View Details</span>
            <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
