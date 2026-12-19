import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Star, Plus, Trash2, Eye, EyeOff } from 'lucide-react';
import { eventService } from '../../services/eventService';
import { getOptimizedImageUrl } from '../../utils/imagekit';
import Button from '../common/Button';
import ImageUploader from '../common/ImageUploader';

export function AdminListingsModerationTab({ showToast }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await eventService.getAdminListings();
      setListings(res.listings || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <p className="text-xs text-[#77716A]">Loading vendor listings...</p>;

  return (
    <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl divide-y divide-[#EAE2D5]">
      {listings.length === 0 ? (
        <p className="p-6 text-xs text-[#77716A]">No vendor listings submitted yet.</p>
      ) : (
        listings.map((l) => (
          <div key={l.id || l._id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
            <div className="flex items-start gap-3">
              {l.coverImage && (
                <img
                  src={getOptimizedImageUrl(l.coverImage, { width: 200 })}
                  alt={l.title}
                  className="w-20 h-16 rounded-lg object-cover shrink-0 bg-[#EAE2D5]"
                />
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-[#171717]">{l.title}</p>
                  <span className="px-2 py-0.5 rounded-full bg-[#F8F5EF] border border-[#EAE2D5] text-[10px] font-semibold uppercase">
                    {l.approvalStatus}
                  </span>
                  {l.isFeatured && (
                    <span className="px-2 py-0.5 rounded-full bg-[#C9A66B]/25 text-[#171717] text-[10px] font-semibold">
                      Featured
                    </span>
                  )}
                </div>
                <p className="text-[#77716A] mt-0.5">
                  Vendor: {l.vendorId?.businessName || 'Partner'} · {l.listingType} · {l.city}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {l.approvalStatus !== 'approved' && (
                <button
                  type="button"
                  onClick={async () => {
                    await eventService.moderateAdminListing(l.id || l._id, { approvalStatus: 'approved' });
                    showToast('Listing approved');
                    load();
                  }}
                  className="h-9 px-3 rounded-md bg-[#2E6F40] text-[#FFFFFF] font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                </button>
              )}
              {l.approvalStatus !== 'rejected' && (
                <button
                  type="button"
                  onClick={async () => {
                    await eventService.moderateAdminListing(l.id || l._id, {
                      approvalStatus: 'rejected',
                      rejectionReason: 'Incomplete listing images or details',
                    });
                    showToast('Listing rejected');
                    load();
                  }}
                  className="h-9 px-3 rounded-md border border-[#8A2C2C]/40 text-[#8A2C2C] font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  await eventService.moderateAdminListing(l.id || l._id, { isFeatured: !l.isFeatured });
                  showToast(l.isFeatured ? 'Removed from featured' : 'Marked featured');
                  load();
                }}
                className="h-9 px-3 rounded-md border border-[#EAE2D5] font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <Star className="w-3.5 h-3.5 text-[#C9A66B]" />
                <span>{l.isFeatured ? 'Unfeature' : 'Feature'}</span>
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export function AdminCategoriesAndCmsTab({ showToast }) {
  const [categories, setCategories] = useState([]);
  const [cms, setCms] = useState({ banners: [], sections: [], collections: [], locations: [] });
  const [loading, setLoading] = useState(true);

  const [catForm, setCatForm] = useState({ name: '', parentCategory: '', description: '', image: '', imageFileId: '', isFeatured: false });
  const [bannerForm, setBannerForm] = useState({ title: '', subtitle: '', kicker: '', ctaLabel: 'Get a Quote', ctaLink: '/plan', imageUrl: '', imageFileId: '' });
  const [colForm, setColForm] = useState({ kind: 'COLLECTION', title: '', subtitle: '', categorySlug: 'weddings', itemCountLabel: '10 looks', imageUrl: '', imageFileId: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, cmsRes] = await Promise.all([
        eventService.getAdminCategories(),
        eventService.getAdminCms(),
      ]);
      setCategories(catRes.categories || []);
      setCms(cmsRes);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <p className="text-xs text-[#77716A]">Loading categories and CMS...</p>;

  const mainCategories = categories.filter((c) => Number(c.level || 1) === 1);

  return (
    <div className="space-y-8 text-xs">
      {/* Category & Subcategory Management */}
      <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-5 sm:p-6 space-y-5">
        <h2 className="font-serif text-xl text-[#171717]">Vendor Categories &amp; Subcategories ({categories.length})</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await eventService.createAdminCategory({
              ...catForm,
              parentCategory: catForm.parentCategory || null,
            });
            showToast('Category created');
            setCatForm({ name: '', parentCategory: '', description: '', image: '', imageFileId: '', isFeatured: false });
            load();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-xl bg-[#F8F5EF] border border-[#EAE2D5]"
        >
          <input
            type="text"
            required
            placeholder="Category / Subcategory name"
            value={catForm.name}
            onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
            className="h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
          />
          <select
            value={catForm.parentCategory}
            onChange={(e) => setCatForm((p) => ({ ...p, parentCategory: e.target.value }))}
            className="h-10 px-2.5 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
          >
            <option value="">Main Category (Level 1)</option>
            {mainCategories.map((m) => (
              <option key={m.id || m._id} value={m.id || m._id}>Subcategory of {m.name}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Short description"
            value={catForm.description}
            onChange={(e) => setCatForm((p) => ({ ...p, description: e.target.value }))}
            className="h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
          />
          <Button type="submit" variant="primary"><Plus className="w-3.5 h-3.5" /> Add Category</Button>
          <div className="sm:col-span-2 lg:col-span-4">
            <ImageUploader
              value={catForm.image}
              fileId={catForm.imageFileId}
              folder="categories"
              label="Category Cover Image (ImageKit)"
              compact
              onUploaded={(res) => setCatForm((p) => ({ ...p, image: res.url, imageFileId: res.fileId || '' }))}
            />
          </div>
        </form>

        <div className="divide-y divide-[#EAE2D5] max-h-96 overflow-y-auto pr-1">
          {categories.map((cat) => (
            <div key={cat.id || cat._id} className="py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {cat.image && (
                  <img
                    src={getOptimizedImageUrl(cat.image, { width: 80 })}
                    alt=""
                    className="w-10 h-10 rounded-lg object-cover shrink-0 bg-[#EAE2D5]"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-[#171717] truncate">
                    {cat.level === 2 ? '↳ ' : ''}{cat.name}
                  </p>
                  <p className="text-[11px] text-[#77716A]">
                    Level {cat.level} · {cat.slug} {cat.isFeatured ? '· Featured' : ''} {!cat.isActive ? '· Inactive' : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    await eventService.updateAdminCategory(cat.id || cat._id, { isFeatured: !cat.isFeatured });
                    showToast('Updated featured status');
                    load();
                  }}
                  className="px-2.5 py-1 rounded border border-[#EAE2D5] cursor-pointer"
                >
                  {cat.isFeatured ? 'Unfeature' : 'Feature'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await eventService.updateAdminCategory(cat.id || cat._id, { isActive: !cat.isActive });
                    showToast(cat.isActive ? 'Category deactivated' : 'Category activated');
                    load();
                  }}
                  className="px-2.5 py-1 rounded border border-[#EAE2D5] cursor-pointer"
                >
                  {cat.isActive ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Homepage Sections Visibility */}
      <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="font-serif text-xl text-[#171717]">Homepage Sections Visibility &amp; Limits</h2>
        <div className="divide-y divide-[#EAE2D5]">
          {(cms.sections || []).map((sec) => (
            <div key={sec.sectionKey} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-[#171717]">{sec.title}</p>
                <p className="text-[11px] text-[#77716A]">
                  Key: {sec.sectionKey} · Mobile: {sec.maxMobileItems} · Desktop: {sec.maxDesktopItems}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await eventService.updateAdminSection(sec.sectionKey, { isVisible: !sec.isVisible });
                  showToast('Section visibility updated');
                  load();
                }}
                className="h-9 px-3 rounded-md border border-[#EAE2D5] inline-flex items-center gap-1.5 cursor-pointer"
              >
                {sec.isVisible ? <Eye className="w-3.5 h-3.5 text-[#2E6F40]" /> : <EyeOff className="w-3.5 h-3.5 text-[#77716A]" />}
                <span>{sec.isVisible ? 'Visible' : 'Hidden'}</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Homepage Banners */}
      <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="font-serif text-xl text-[#171717]">Hero &amp; Promotional Banners</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!bannerForm.imageUrl) {
              showToast('Please upload a banner image first', 'error');
              return;
            }
            await eventService.createAdminBanner(bannerForm);
            showToast('Banner added');
            setBannerForm({ title: '', subtitle: '', kicker: '', ctaLabel: 'Get a Quote', ctaLink: '/plan', imageUrl: '', imageFileId: '' });
            load();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#F8F5EF] border border-[#EAE2D5]"
        >
          <input type="text" required placeholder="Headline" value={bannerForm.title} onChange={(e) => setBannerForm((p) => ({ ...p, title: e.target.value }))} className="h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]" />
          <input type="text" placeholder="Kicker" value={bannerForm.kicker} onChange={(e) => setBannerForm((p) => ({ ...p, kicker: e.target.value }))} className="h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]" />
          <input type="text" placeholder="Subtitle" value={bannerForm.subtitle} onChange={(e) => setBannerForm((p) => ({ ...p, subtitle: e.target.value }))} className="sm:col-span-2 h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]" />
          <div className="sm:col-span-2">
            <ImageUploader
              value={bannerForm.imageUrl}
              fileId={bannerForm.imageFileId}
              folder="banners"
              label="Banner Image (ImageKit)"
              compact
              onUploaded={(res) => setBannerForm((p) => ({ ...p, imageUrl: res.url, imageFileId: res.fileId || '' }))}
            />
          </div>
          <Button type="submit" variant="primary" className="w-fit">Publish Banner</Button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(cms.banners || []).map((b) => (
            <div key={b.id || b._id} className="border border-[#EAE2D5] rounded-xl p-3 flex items-center gap-3">
              <img src={getOptimizedImageUrl(b.imageUrl, { width: 200 })} alt={b.title} className="w-20 h-14 rounded-lg object-cover shrink-0 bg-[#EAE2D5]" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[#171717] truncate">{b.title}</p>
                <p className="text-[11px] text-[#77716A]">{b.placement} · {b.isActive ? 'Active' : 'Inactive'}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await eventService.deleteAdminBanner(b.id || b._id);
                  showToast('Banner deleted');
                  load();
                }}
                className="text-[#8A2C2C] p-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Stories, Trending Events & Inspiration Collections */}
      <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="font-serif text-xl text-[#171717]">Stories, Trending Events &amp; Collections</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!colForm.imageUrl) {
              showToast('Please upload an image first', 'error');
              return;
            }
            await eventService.createAdminCollection(colForm);
            showToast('Collection item added');
            setColForm({ kind: 'COLLECTION', title: '', subtitle: '', categorySlug: 'weddings', itemCountLabel: '10 looks', imageUrl: '', imageFileId: '' });
            load();
          }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-[#F8F5EF] border border-[#EAE2D5]"
        >
          <select value={colForm.kind} onChange={(e) => setColForm((p) => ({ ...p, kind: e.target.value }))} className="h-10 px-2.5 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]">
            <option value="COLLECTION">Inspiration Collection</option>
            <option value="TRENDING_EVENT">Trending Event</option>
            <option value="STORY">Story Category</option>
          </select>
          <input type="text" required placeholder="Title" value={colForm.title} onChange={(e) => setColForm((p) => ({ ...p, title: e.target.value }))} className="h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]" />
          <input type="text" placeholder="Category slug (weddings, birthdays...)" value={colForm.categorySlug} onChange={(e) => setColForm((p) => ({ ...p, categorySlug: e.target.value }))} className="h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]" />
          <input type="text" placeholder="Subtitle / Description" value={colForm.subtitle} onChange={(e) => setColForm((p) => ({ ...p, subtitle: e.target.value }))} className="sm:col-span-3 h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]" />
          <div className="sm:col-span-3">
            <ImageUploader
              value={colForm.imageUrl}
              fileId={colForm.imageFileId}
              folder="collections"
              label="Collection / Story Image (ImageKit)"
              compact
              onUploaded={(res) => setColForm((p) => ({ ...p, imageUrl: res.url, imageFileId: res.fileId || '' }))}
            />
          </div>
          <Button type="submit" variant="primary" className="w-fit">Add Item</Button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-80 overflow-y-auto pr-1">
          {(cms.collections || []).map((col) => (
            <div key={col.id || col._id} className="border border-[#EAE2D5] rounded-xl p-3 flex items-center gap-3">
              <img src={getOptimizedImageUrl(col.imageUrl, { width: 160 })} alt={col.title} className="w-14 h-12 rounded-lg object-cover shrink-0 bg-[#EAE2D5]" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[#171717] truncate">{col.title}</p>
                <p className="text-[11px] text-[#77716A]">{col.kind} · {col.categorySlug}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await eventService.deleteAdminCollection(col.id || col._id);
                  showToast('Item deleted');
                  load();
                }}
                className="text-[#8A2C2C] p-1 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
