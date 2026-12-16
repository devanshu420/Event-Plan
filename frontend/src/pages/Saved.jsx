import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, ArrowRight, Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import ImageCard from '../components/common/ImageCard';
import Button from '../components/common/Button';

const FILTERS = [
  { id: 'all', label: 'All Saved' },
  { id: 'event', label: 'Event Ideas' },
  { id: 'venue', label: 'Venues' },
  { id: 'vendor', label: 'Vendors' },
];

export default function Saved() {
  const { savedItems, savedLoading, removeSave } = useApp();
  const { isAuthenticated } = useAuth();
  const [filter, setFilter] = useState('all');

  const filtered =
    filter === 'all'
      ? savedItems
      : savedItems.filter((item) => item.itemType === filter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E9E2D8]">
        <div>
          <p className="text-xs font-medium text-[#77716A] mb-1.5">
            Your Moodboard
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
            Saved Inspiration &amp; Shortlist
          </h1>
        </div>
        <Button to="/plan" variant="primary" size="md">
          <span>Plan From Shortlist</span>
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>

      {!isAuthenticated && savedItems.length > 0 && (
        <div className="mt-6 p-4 rounded-xl bg-[#FFFFFF] border border-[#E9E2D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[#77716A]">
            You are browsing as a guest. Sign in or create an account to save these items permanently to your profile and share them with your planner.
          </p>
          <Link
            to="/login"
            className="text-xs font-medium text-[#171717] underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            Sign in to sync
          </Link>
        </div>
      )}

      <div className="mt-6 mb-8 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {FILTERS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[40px] px-4 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === tab.id
                ? 'bg-[#171717] text-[#FFFFFF] border-[#171717]'
                : 'bg-[#FFFFFF] text-[#77716A] border-[#E9E2D8] hover:text-[#171717]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {savedLoading ? (
        <p className="py-16 text-center text-sm text-[#77716A]">
          Loading your saved collection...
        </p>
      ) : filtered.length === 0 ? (
        <div className="py-16 px-6 bg-[#FFFFFF] border border-[#E9E2D8] rounded-2xl text-center max-w-xl mx-auto">
          <div className="w-12 h-12 rounded-full bg-[#F7F3EC] flex items-center justify-center mx-auto text-[#77716A] mb-4">
            <Heart className="w-5 h-5" />
          </div>
          <h2 className="font-serif text-2xl font-medium text-[#171717]">
            Nothing saved here yet
          </h2>
          <p className="mt-2 text-sm text-[#77716A] leading-relaxed">
            Tap the heart icon on any celebration look, Indore venue, or service partner to build your personal moodboard.
          </p>
          <div className="mt-6">
            <Button to="/explore" variant="primary">
              Explore Celebration Ideas
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filtered.map((item) => {
            const detailUrl =
              item.itemType === 'event'
                ? '/explore'
                : `/vendor/${item.itemId}`;
            return (
              <article
                key={`${item.itemType}-${item.itemId}`}
                className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl overflow-hidden flex flex-col"
              >
                <Link to={detailUrl} className="block">
                  <ImageCard
                    src={item.image}
                    alt={item.title || item.itemId}
                    fallbackTitle={item.title}
                    className="aspect-[4/3]"
                  />
                </Link>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#77716A] capitalize">
                      {item.itemType}
                      {item.category ? ` · ${item.category}` : ''}
                    </p>
                    <Link to={detailUrl} className="block mt-1">
                      <h3 className="font-serif text-lg font-medium text-[#171717] leading-snug">
                        {item.title || item.itemId}
                      </h3>
                    </Link>
                    {item.location && (
                      <p className="mt-1 text-xs text-[#77716A]">{item.location}</p>
                    )}
                  </div>
                  <div className="pt-3 border-t border-[#E9E2D8] flex items-center justify-between">
                    <Link
                      to={`/plan?ref=${encodeURIComponent(item.title || item.itemId)}`}
                      className="text-xs font-medium text-[#171717] hover:underline"
                    >
                      Plan with this
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeSave(item.itemType, item.itemId)}
                      aria-label={`Remove ${item.title || item.itemId}`}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-md text-[#77716A] hover:text-[#8A2C2C] hover:bg-[#FDF2F2] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
