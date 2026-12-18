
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
      className={`
        group flex flex-col h-full min-w-0
        bg-white border border-[#E9E2D8]
        rounded-xl overflow-hidden
        transition-all duration-300
        hover:border-[#C4A477]
        ${className}
      `}
    >
      {/* Image Section - Equal height for every card */}
      <Link
        to={`/events/${event.categorySlug}`}
        className="relative block w-full aspect-[4/3] overflow-hidden shrink-0"
      >
        <ImageCard
          src={event.image}
          alt={`${event.title} in ${event.location}`}
          fallbackTitle={event.title}
          className="w-full h-full aspect-[4/3]"
          imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        >
          <button
            type="button"
            onClick={handleToggleSave}
            aria-label={
              saved
                ? `Remove ${event.title} from saved`
                : `Save ${event.title}`
            }
            aria-pressed={saved}
            className="
              absolute top-3 right-3 z-10
              w-10 h-10 flex items-center justify-center
              rounded-full bg-white/90 backdrop-blur-sm
              text-[#171717]
              hover:bg-white transition-colors
              cursor-pointer
            "
          >
            <Heart
              className={`w-[18px] h-[18px] transition-colors ${
                saved
                  ? 'fill-[#171717] text-[#171717]'
                  : 'text-[#171717]'
              }`}
            />
          </button>
        </ImageCard>
      </Link>

      {/* Content Section */}
      <div className="flex flex-col flex-1 p-4 sm:p-5">

        {/* Category and Location */}
        <p className="flex items-center gap-1.5 text-xs text-[#77716A] min-h-[18px]">
          <span className="shrink-0">{event.category}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{event.location}</span>
        </p>

        {/* Title - Consistent height */}
        <Link
          to={`/events/${event.categorySlug}`}
          className="block mt-2"
        >
          <h3
            className="
              font-serif text-lg sm:text-xl
              font-medium text-[#171717]
              leading-snug
              min-h-[3.5rem]
              line-clamp-2
              group-hover:text-[#77716A]
              transition-colors
            "
          >
            {event.title}
          </h3>
        </Link>

        {/* Description - Consistent height */}
        <p
          className="
            mt-2 text-sm text-[#77716A]
            leading-relaxed line-clamp-2
            min-h-[2.75rem]
          "
        >
          {event.description}
        </p>

        {/* Footer - Always at bottom */}
        <div
          className="
            mt-auto pt-3
            border-t border-[#E9E2D8]
            flex items-center justify-between
            gap-2
          "
        >
          <span className="text-xs text-[#77716A] tabular-nums truncate">
            {event.guestRange}
          </span>

          <Link
            to={`/plan?type=${encodeURIComponent(
              event.category === 'Corporate Events'
                ? 'Corporate'
                : event.category.replace(/s$/, '')
            )}&ref=${encodeURIComponent(event.title)}`}
            className="
              inline-flex items-center gap-1
              text-xs font-medium text-[#171717]
              hover:text-[#77716A]
              transition-colors whitespace-nowrap shrink-0
            "
          >
            <span>Explore &amp; Plan</span>
            <ArrowUpRight
              className="w-3.5 h-3.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </article>
  );
}


















// import { Link } from 'react-router-dom';
// import { Heart, ArrowUpRight } from 'lucide-react';
// import { useApp } from '../../context/AppContext';
// import ImageCard from './ImageCard';

// export default function EventCard({ event, className = '' }) {
//   const { isItemSaved, toggleSave } = useApp();
//   const saved = isItemSaved('event', event.id);

//   const handleToggleSave = async (e) => {
//     e.preventDefault();
//     e.stopPropagation();
//     await toggleSave({
//       itemType: 'event',
//       itemId: event.id,
//       title: event.title,
//       category: event.category,
//       location: event.location,
//       image: event.image,
//     });
//   };

//   return (
//     <article
//       className={`group flex flex-col bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl overflow-hidden transition-colors duration-200 hover:border-[#C4A477] ${className}`}
//     >
//       <Link
//         to={`/events/${event.categorySlug}`}
//         className="block relative overflow-hidden"
//       >
//         <ImageCard
//           src={event.image}
//           alt={`${event.title} in ${event.location}`}
//           fallbackTitle={event.title}
//           className={event.aspect === 'tall' ? 'aspect-[4/5]' : 'aspect-[4/3]'}
//           imgClassName="group-hover:scale-[1.03]"
//         >
//           <button
//             type="button"
//             onClick={handleToggleSave}
//             aria-label={saved ? `Remove ${event.title} from saved` : `Save ${event.title}`}
//             aria-pressed={saved}
//             className="absolute top-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-[#FFFFFF]/90 text-[#171717] hover:bg-[#FFFFFF] transition-colors cursor-pointer"
//           >
//             <Heart
//               className={`w-[18px] h-[18px] transition-colors ${
//                 saved ? 'fill-[#171717] text-[#171717]' : 'text-[#171717]'
//               }`}
//             />
//           </button>
//         </ImageCard>
//       </Link>

//       <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
//         <div>
//           <p className="text-xs text-[#77716A] flex items-center gap-1.5 flex-wrap">
//             <span>{event.category}</span>
//             <span aria-hidden="true">·</span>
//             <span>{event.location}</span>
//           </p>
//           <Link to={`/events/${event.categorySlug}`} className="block mt-1.5">
//             <h3 className="font-serif text-lg sm:text-xl font-medium text-[#171717] leading-snug group-hover:text-[#77716A] transition-colors">
//               {event.title}
//             </h3>
//           </Link>
//           <p className="mt-2 text-sm text-[#77716A] leading-relaxed line-clamp-2">
//             {event.description}
//           </p>
//         </div>

//         <div className="pt-3 border-t border-[#E9E2D8] flex items-center justify-between gap-2">
//           <span className="text-xs text-[#77716A] tabular-nums">
//             {event.guestRange}
//           </span>
//           <Link
//             to={`/plan?type=${encodeURIComponent(event.category === 'Corporate Events' ? 'Corporate' : event.category.replace(/s$/, ''))}&ref=${encodeURIComponent(event.title)}`}
//             className="inline-flex items-center gap-1 text-xs font-medium text-[#171717] hover:text-[#77716A] transition-colors whitespace-nowrap"
//           >
//             <span>Explore &amp; Plan</span>
//             <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
//           </Link>
//         </div>
//       </div>
//     </article>
//   );
// }
