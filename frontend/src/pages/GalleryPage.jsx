import { useEffect, useState } from 'react';
import { catalogService } from '../services/catalogService';
import Button from '../components/common/Button';
import ImageCard from '../components/common/ImageCard';

const GALLERY_CATEGORIES = ['All', 'Weddings', 'Decoration', 'Food & Menus', 'Intimate Events', 'Birthdays', 'Lighting & Stage'];

export default function GalleryPage() {
  const [assets, setAssets] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    catalogService
      .getPublicMedia({ category: activeCategory === 'All' ? '' : activeCategory })
      .then((res) => setAssets(res.assets || []))
      .finally(() => setLoading(false));
  }, [activeCategory]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="pb-6 border-b border-[#E9E2D8] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#77716A]">Visual Inspiration &amp; Production Showcase</p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
            Celebration Gallery
          </h1>
        </div>
        <Button to="/plan" variant="primary">
          Plan a Similar Setup
        </Button>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-5">
        {GALLERY_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`h-9 px-4 rounded-full text-xs font-medium border whitespace-nowrap cursor-pointer ${
              activeCategory === cat
                ? 'bg-[#171717] text-[#FFFFFF] border-[#171717]'
                : 'bg-[#FFFFFF] text-[#77716A] border-[#E9E2D8]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-[#77716A]">Loading gallery...</p>
      ) : assets.length === 0 ? (
        <p className="text-sm text-[#77716A] py-10 text-center">No media items in this category yet.</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
          {assets.map((item) => (
            <figure key={item.id || item._id} className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl overflow-hidden">
              <ImageCard
                src={item.url}
                alt={item.title}
                fallbackTitle={item.title}
                optimizeWidth={720}
                className="aspect-[4/3]"
              >
                {item.isDemo && (
                  <span className="absolute top-2 right-2 sm:top-3 sm:right-3 px-2 py-0.5 rounded bg-[#FFFFFF]/90 text-[10px] font-semibold">
                    Demo Showcase
                  </span>
                )}
              </ImageCard>
              <figcaption className="p-3 sm:p-4 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-[#171717] truncate">{item.title}</p>
                  <p className="text-[11px] sm:text-xs text-[#77716A] truncate">{item.category}</p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
