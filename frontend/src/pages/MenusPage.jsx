import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Utensils, ShieldAlert } from 'lucide-react';
import { catalogService } from '../services/catalogService';
import { getOptimizedImageUrl } from '../utils/imagekit';
import Button from '../components/common/Button';

export default function MenusPage() {
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    q: '',
    dietary: '',
    allergyHandling: false,
    hasLiveCounters: false,
  });

  const loadMenus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await catalogService.getMenus({
        q: filters.q,
        dietary: filters.dietary,
        allergyHandling: filters.allergyHandling ? 'true' : '',
        hasLiveCounters: filters.hasLiveCounters ? 'true' : '',
      });
      setMenus(res.menus || []);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadMenus();
  }, [loadMenus]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="pb-6 border-b border-[#E9E2D8] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#77716A]">Vegetarian · Jain · Vegan · Regional Malwa · Live Counters</p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
            Food, Catering &amp; Curated Menus
          </h1>
          <p className="mt-2 text-sm text-[#77716A] max-w-2xl">
            Explore sample catering menus by dietary preference, dish count, live counters, and allergy-handling protocols.
          </p>
        </div>
        <Button to="/packages" variant="primary">
          Customize in Package Builder
        </Button>
      </div>

      <search className="my-6 bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-4 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={filters.q}
          onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value }))}
          placeholder="Search cuisine or menu name..."
          aria-label="Search menus"
          className="flex-1 min-w-[200px] h-10 px-3 rounded-md border border-[#E9E2D8] text-sm"
        />
        <select
          value={filters.dietary}
          onChange={(e) => setFilters((p) => ({ ...p, dietary: e.target.value }))}
          aria-label="Dietary filter"
          className="h-10 px-3 rounded-md border border-[#E9E2D8] text-sm bg-[#FFFFFF]"
        >
          <option value="">All Dietary Preferences</option>
          <option value="VEGETARIAN">Vegetarian</option>
          <option value="JAIN">Jain (No Onion/Garlic)</option>
          <option value="VEGAN">Vegan</option>
          <option value="NON_VEGETARIAN">Non-Vegetarian</option>
        </select>
        <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={filters.allergyHandling}
            onChange={(e) => setFilters((p) => ({ ...p, allergyHandling: e.target.checked }))}
            className="w-4 h-4 accent-[#171717]"
          />
          <span>Allergy Handling</span>
        </label>
        <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={filters.hasLiveCounters}
            onChange={(e) => setFilters((p) => ({ ...p, hasLiveCounters: e.target.checked }))}
            className="w-4 h-4 accent-[#171717]"
          />
          <span>Live Counters</span>
        </label>
      </search>

      {loading ? (
        <p className="text-sm text-[#77716A]">Loading menus...</p>
      ) : menus.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-8 text-center text-sm text-[#77716A]">
          No menus matched your dietary filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {menus.map((menu) => (
            <article key={menu.id || menu._id} className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl overflow-hidden">
              {menu.images?.[0] && (
                <div className="aspect-[16/8] bg-[#EAE2D5] relative">
                  <img src={getOptimizedImageUrl(menu.images[0], { width: 720 })} alt={menu.name} loading="lazy" className="w-full h-full object-cover" />
                  {menu.isDemo && (
                    <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-[#FFFFFF]/90 text-[10px] font-semibold">
                      Demo Menu
                    </span>
                  )}
                </div>
              )}
              <div className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#77716A]">{menu.cuisineType} · {menu.dishCount} Dishes</p>
                    <h2 className="font-serif text-2xl text-[#171717] mt-0.5">{menu.name}</h2>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[10px] uppercase text-[#77716A]">Indicative Rate</p>
                    <p className="text-sm font-semibold text-[#171717]">
                      ₹{Number(menu.indicativePerPlatePrice || 0).toLocaleString('en-IN')} / plate
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(menu.dietaryTags || []).map((tag) => (
                    <span key={tag} className="px-2.5 py-0.5 rounded-full bg-[#F7F3EC] border border-[#E9E2D8] text-[11px] font-medium">
                      {tag}
                    </span>
                  ))}
                  {menu.allergyHandling && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#2E6F40]/10 text-[#2E6F40] text-[11px] font-medium inline-flex items-center gap-1">
                      <ShieldAlert className="w-3 h-3" /> Allergy Aware
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#77716A]">{menu.description}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#F7F3EC]/60 p-4 rounded-lg border border-[#E9E2D8]">
                  <div>
                    <p className="font-semibold text-[#171717] mb-1">Starters</p>
                    <p className="text-[#77716A]">{(menu.dishes?.starters || []).join(', ') || 'To be confirmed'}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#171717] mb-1">Main Course</p>
                    <p className="text-[#77716A]">{(menu.dishes?.mains || []).join(', ') || 'To be confirmed'}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#171717] mb-1">Desserts</p>
                    <p className="text-[#77716A]">{(menu.dishes?.desserts || []).join(', ') || 'To be confirmed'}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#171717] mb-1 flex items-center gap-1">
                      <Utensils className="w-3 h-3" /> Live Counters
                    </p>
                    <p className="text-[#77716A]">{(menu.liveCounters || []).join(', ') || 'Optional add-on'}</p>
                  </div>
                </div>

                <Link
                  to={`/plan?menu=${encodeURIComponent(menu.name)}`}
                  className="inline-flex h-10 px-4 items-center justify-center rounded-md bg-[#171717] text-[#FFFFFF] text-xs font-medium"
                >
                  Request Tasting &amp; Quote
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
