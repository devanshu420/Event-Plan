import { Link, useLocation } from 'react-router-dom';
import { getOptimizedImageUrl } from '../../utils/imagekit';

export default function EventStories({ stories = [] }) {
  const location = useLocation();

  if (!stories || stories.length === 0) return null;

  return (
    <section
      aria-label="Event categories"
      className="border-b border-[#EAE2D5] bg-[#F8F5EF]"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 sm:py-5">
        <div className="flex items-center gap-3.5 sm:gap-7 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-0.5">
          {stories.map((story) => {
            const path = story.path || `/events/${story.categorySlug}`;
            const label = story.title || story.label;
            const active = location.pathname === path;
            const optimizedImg = getOptimizedImageUrl(story.imageUrl || story.image, {
              width: 180,
              height: 180,
            });
            return (
              <Link
                key={story.id || story._id || story.slug}
                to={path}
                aria-current={active ? 'page' : undefined}
                className="group snap-start flex flex-col items-center gap-1.5 sm:gap-2 shrink-0 min-w-[68px] min-[380px]:min-w-[74px] sm:min-w-[84px]"
              >
                <span
                  className={`p-[2.5px] sm:p-[3px] rounded-full transition-all duration-200 ${
                    active
                      ? 'bg-gradient-to-tr from-[#171717] to-[#C9A66B] shadow-xs'
                      : 'bg-gradient-to-tr from-[#C9A66B]/75 to-[#EAE2D5] group-hover:from-[#C9A66B] group-hover:to-[#C9A66B]'
                  }`}
                >
                  <span className="block p-[2px] rounded-full bg-[#F8F5EF]">
                    <img
                      src={optimizedImg}
                      alt={label}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 min-[380px]:w-16 min-[380px]:h-16 sm:w-[70px] sm:h-[70px] rounded-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  </span>
                </span>
                <span
                  className={`text-[11px] sm:text-xs whitespace-nowrap transition-colors ${
                    active
                      ? 'font-semibold text-[#171717]'
                      : 'font-medium text-[#77716A] group-hover:text-[#171717]'
                  }`}
                >
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
