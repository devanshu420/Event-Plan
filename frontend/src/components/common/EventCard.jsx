import { Link } from 'react-router-dom';
import { Heart, ArrowUpRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import ImageCard from './ImageCard';

export default function EventCard({ event, className = '' }) {
  const { isItemSaved, toggleSave } = useApp();
  const saved = isItemSaved('event', event.id);

  const handleToggleSave = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    await toggleSave({
      itemType: 'event',
      itemId: event.id,
      title: event.title,
      category: event.category,
      location: event.location,
      image: event.image,
    });
  };

  return (
    <article
      className={`group flex flex-col h-full min-w-0 bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl overflow-hidden shadow-[0_1px_4px_rgba(23,23,23,0.03)] transition-all duration-300 hover:border-[#C9A66B] hover:shadow-md ${className}`}
    >
      <Link
        to={`/events/${event.categorySlug}`}
        className="relative block w-full aspect-[4/3] overflow-hidden shrink-0"
      >
        <ImageCard
          src={event.image}
          alt={`${event.title} in ${event.location}`}
          fallbackTitle={event.title}
          optimizeWidth={640}
          className="w-full h-full aspect-[4/3]"
          imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        >
          <button
            type="button"
            onClick={handleToggleSave}
            aria-label={saved ? `Remove ${event.title} from saved` : `Save ${event.title}`}
            aria-pressed={saved}
            className="absolute top-2 right-2 sm:top-3 sm:right-3 z-10 w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-full bg-[#FFFFFF]/90 backdrop-blur-xs text-[#171717] hover:bg-[#FFFFFF] transition-colors cursor-pointer"
          >
            <Heart
              className={`w-4 h-4 sm:w-[18px] sm:h-[18px] transition-colors ${
                saved ? 'fill-[#171717] text-[#171717]' : 'text-[#171717]'
              }`}
              aria-hidden="true"
            />
          </button>
        </ImageCard>
      </Link>

      <div className="flex flex-col flex-1 p-3 sm:p-5">
        <p className="flex items-center gap-1 text-[11px] sm:text-xs text-[#77716A] min-h-[16px]">
          <span className="shrink-0 font-medium text-[#C9A66B] sm:text-[#77716A]">{event.category}</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="hidden sm:inline truncate">{event.location}</span>
        </p>

        <Link to={`/events/${event.categorySlug}`} className="block mt-1 sm:mt-2">
          <h3 className="font-serif text-[15px] sm:text-xl font-medium text-[#171717] leading-snug min-h-[2.6rem] sm:min-h-[3.5rem] line-clamp-2 group-hover:text-[#77716A] transition-colors">
            {event.title}
          </h3>
        </Link>

        <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-[#77716A] leading-relaxed line-clamp-2 min-h-[2.25rem] sm:min-h-[2.75rem]">
          {event.description}
        </p>

        <div className="mt-auto pt-2.5 sm:pt-3 border-t border-[#EAE2D5] flex items-center justify-between gap-1.5">
          <span className="text-[10px] sm:text-xs text-[#77716A] tabular-nums truncate">
            {event.guestRange}
          </span>

          <Link
            to={`/plan?type=${encodeURIComponent(
              event.category === 'Corporate Events'
                ? 'Corporate'
                : event.category.replace(/s$/, '')
            )}&ref=${encodeURIComponent(event.title)}`}
            className="inline-flex items-center gap-0.5 sm:gap-1 text-[11px] sm:text-xs font-medium text-[#171717] hover:text-[#77716A] transition-colors whitespace-nowrap shrink-0"
          >
            <span className="sm:hidden">Quote</span>
            <span className="hidden sm:inline">Explore &amp; Plan</span>
            <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
