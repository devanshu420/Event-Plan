import { Link, useLocation } from 'react-router-dom';
import { EVENT_STORIES } from '../../data/events';

export default function EventStories() {
  const location = useLocation();

  return (
    <section
      aria-label="Event categories"
      className="border-b border-[#E9E2D8] bg-[#F7F3EC]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
        <div className="flex items-center gap-4 sm:gap-7 overflow-x-auto no-scrollbar pb-0.5">
          {EVENT_STORIES.map((story) => {
            const active = location.pathname === story.path;
            return (
              <Link
                key={story.id}
                to={story.path}
                className="group flex flex-col items-center gap-2 shrink-0 min-w-[74px] sm:min-w-[84px]"
              >
                <span
                  className={`p-[3px] rounded-full transition-colors duration-200 ${
                    active
                      ? 'bg-[#171717]'
                      : 'bg-[#C4A477]/65 group-hover:bg-[#C4A477]'
                  }`}
                >
                  <span className="block p-[2px] rounded-full bg-[#F7F3EC]">
                    <img
                      src={story.image}
                      alt={story.label}
                      loading="eager"
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  </span>
                </span>
                <span
                  className={`text-xs whitespace-nowrap transition-colors ${
                    active
                      ? 'font-semibold text-[#171717]'
                      : 'font-medium text-[#77716A] group-hover:text-[#171717]'
                  }`}
                >
                  {story.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
