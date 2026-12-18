import { useState } from "react";
import { TRENDING_EVENTS } from "../../data/events";
import SectionHeading from "../common/SectionHeading";
import EventCard from "../common/EventCard";

const FILTER_TABS = [
  "All",
  "Weddings",
  "Birthdays",
  "Engagements",
  "Anniversaries",
  "Corporate Events",
];

export default function TrendingEvents() {
  const [activeFilter, setActiveFilter] = useState("All");

  const filtered =
    activeFilter === "All"
      ? TRENDING_EVENTS
      : TRENDING_EVENTS.filter((item) => item.category === activeFilter);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 reveal-section">
      <SectionHeading
        kicker="Visual Discovery Feed"
        title="Trending Event Inspiration"
        subtitle="Save looks that resonate with your celebration style — our Orai planners turn saved ideas into customised proposals."
        actionLabel="Explore All"
        actionTo="/explore"
      />

      <div
        role="tablist"
        aria-label="Filter inspiration by event category"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-6"
      >
        {FILTER_TABS.map((tab) => {
          const active = activeFilter === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveFilter(tab)}
              className={`min-h-[40px] px-4 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? "bg-[#171717] text-[#FFFFFF] border-[#171717]"
                  : "bg-[#FFFFFF] text-[#77716A] border-[#E9E2D8] hover:text-[#171717] hover:border-[#C4A477]"
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 items-stretch">
        {filtered.map((event) => (
          <EventCard key={event.id} event={event} />
        ))}
      </div>
    </section>
  );
}
