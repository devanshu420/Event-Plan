import { useState } from 'react';
import { Plus, Trash2, Star, MessageSquare, Sparkles, CheckCircle2 } from 'lucide-react';
import { eventService } from '../../services/eventService';
import { getOptimizedImageUrl } from '../../utils/imagekit';
import Button from '../common/Button';
import ImageUploader from '../common/ImageUploader';

export function VendorOverviewStats({ overview }) {
  if (!overview) return null;
  const stats = [
    { label: 'Active Listings', value: `${overview.activeListings} / ${overview.totalListings}` },
    { label: 'Services', value: overview.totalServices },
    { label: 'Packages', value: overview.totalPackages },
    { label: 'Enquiries', value: overview.totalEnquiries },
    { label: 'Bookings', value: overview.totalBookings },
    {
      label: 'Average Rating',
      value: overview.totalReviews > 0 ? `${overview.averageRating} ★ (${overview.totalReviews})` : 'No reviews yet',
    },
    { label: 'Profile Completion', value: `${overview.profileCompletion}%` },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
      {stats.map((s) => (
        <div key={s.label} className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-3.5">
          <p className="text-[11px] text-[#77716A]">{s.label}</p>
          <p className="mt-1 font-serif text-lg sm:text-xl text-[#171717] tabular-nums">{s.value}</p>
        </div>
      ))}
    </div>
  );
}

export function VendorListingsTab({ profile, listings = [], showToast, onReload }) {
  const [form, setForm] = useState({
    title: '',
    listingType: 'VENUE',
    venueSubType: 'Marriage Garden',
    city: profile.city || 'Orai',
    district: profile.district || 'Jalaun',
    address: '',
    capacityMax: '',
    roomsCount: '',
    parkingSpaces: '',
    startingPrice: '',
    perPlatePrice: '',
    unit: 'per event',
    description: '',
    coverImage: '',
    coverImageFileId: '',
  });
  const [saving, setSaving] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await eventService.createVendorListing({
        title: form.title,
        listingType: form.listingType,
        venueSubType: form.venueSubType,
        city: form.city,
        district: form.district,
        address: form.address,
        description: form.description,
        coverImage: form.coverImage,
        coverImageFileId: form.coverImageFileId,
        images: form.coverImage ? [{ url: form.coverImage, fileId: form.coverImageFileId, isPrimary: true, section: 'cover' }] : [],
        specifications: {
          capacityMax: form.capacityMax ? Number(form.capacityMax) : null,
          roomsCount: form.roomsCount ? Number(form.roomsCount) : 0,
          parkingSpaces: form.parkingSpaces ? Number(form.parkingSpaces) : 0,
        },
        pricing: {
          startingPrice: Number(form.startingPrice) || 0,
          perPlatePrice: form.perPlatePrice ? Number(form.perPlatePrice) : null,
          unit: form.unit,
        },
      });
      showToast('Listing submitted for admin approval');
      setForm((p) => ({ ...p, title: '', address: '', description: '', coverImage: '', coverImageFileId: '' }));
      onReload();
    } catch (err) {
      showToast(err.message || 'Could not create listing', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={handleCreate} className="lg:col-span-5 bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-5 space-y-3 text-xs">
        <h2 className="font-serif text-xl text-[#171717]">Add Business Listing</h2>
        <p className="text-[#77716A]">Add individual venues, halls, catering kitchens, or studio setups.</p>
        <input
          type="text"
          required
          placeholder="Listing title (e.g., Royal Marriage Garden)"
          value={form.title}
          onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          className="w-full h-10 px-3 rounded-md border border-[#EAE2D5]"
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            value={form.listingType}
            onChange={(e) => setForm((p) => ({ ...p, listingType: e.target.value }))}
            className="h-10 px-2 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
          >
            {['VENUE', 'CATERING', 'DECORATION', 'LIGHTING', 'PHOTOGRAPHY', 'ENTERTAINMENT', 'PLANNING', 'STAFFING', 'RENTALS', 'GENERAL'].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="City"
            value={form.city}
            onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
            className="h-10 px-3 rounded-md border border-[#EAE2D5]"
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <input
            type="number"
            placeholder="Max Guests"
            value={form.capacityMax}
            onChange={(e) => setForm((p) => ({ ...p, capacityMax: e.target.value }))}
            className="h-10 px-2.5 rounded-md border border-[#EAE2D5]"
          />
          <input
            type="number"
            placeholder="Starting ₹"
            value={form.startingPrice}
            onChange={(e) => setForm((p) => ({ ...p, startingPrice: e.target.value }))}
            className="h-10 px-2.5 rounded-md border border-[#EAE2D5]"
          />
          <input
            type="text"
            placeholder="Unit"
            value={form.unit}
            onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))}
            className="h-10 px-2.5 rounded-md border border-[#EAE2D5]"
          />
        </div>
        <input
          type="text"
          placeholder="Full address"
          value={form.address}
          onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
          className="w-full h-10 px-3 rounded-md border border-[#EAE2D5]"
        />
        <textarea
          rows={2}
          placeholder="Listing description & key facilities"
          value={form.description}
          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          className="w-full p-3 rounded-md border border-[#EAE2D5]"
        />
        <ImageUploader
          value={form.coverImage}
          fileId={form.coverImageFileId}
          folder="vendors"
          category={form.listingType.toLowerCase()}
          vendorId={profile.id || profile._id}
          isPublic
          label="Primary Cover Image"
          compact
          onUploaded={(res) => setForm((p) => ({ ...p, coverImage: res.url, coverImageFileId: res.fileId || '' }))}
          onRemove={() => setForm((p) => ({ ...p, coverImage: '', coverImageFileId: '' }))}
        />
        <Button type="submit" variant="primary" disabled={saving} className="w-full">
          <Plus className="w-3.5 h-3.5" /> {saving ? 'Submitting...' : 'Create Listing'}
        </Button>
      </form>

      <div className="lg:col-span-7 space-y-3">
        {listings.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-8 text-center text-xs text-[#77716A]">
            No separate listings created yet. Add your first venue hall or service listing.
          </div>
        ) : (
          listings.map((l) => (
            <div key={l.id || l._id} className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-4 flex gap-4 text-xs">
              {l.coverImage && (
                <img
                  src={getOptimizedImageUrl(l.coverImage, { width: 240 })}
                  alt={l.title}
                  className="w-24 h-20 rounded-lg object-cover shrink-0 bg-[#EAE2D5]"
                />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#171717] truncate">{l.title}</p>
                  <span className="px-2 py-0.5 rounded-full bg-[#F8F5EF] border border-[#EAE2D5] text-[10px] font-semibold uppercase">
                    {l.approvalStatus}
                  </span>
                </div>
                <p className="text-[#77716A] mt-0.5">
                  {l.listingType} · {l.city} · {l.pricing?.displayLabel || 'Custom Quote'}
                </p>
                {l.rejectionReason && (
                  <p className="text-[#8A2C2C] mt-1">Reason: {l.rejectionReason}</p>
                )}
              </div>
              <button
                type="button"
                aria-label="Delete listing"
                onClick={async () => {
                  await eventService.deleteVendorListing(l.id || l._id);
                  showToast('Listing removed');
                  onReload();
                }}
                className="text-[#8A2C2C] self-start p-1.5 hover:bg-[#8A2C2C]/10 rounded cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function VendorPackagesTab({ packages = [], listings = [], showToast, onReload }) {
  const [form, setForm] = useState({
    title: '',
    listingId: '',
    price: 45000,
    pricingUnit: 'per event',
    minGuests: '',
    maxGuests: '',
    inclusionsCsv: '',
    menuItemsCsv: '',
    description: '',
  });

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await eventService.createVendorPackage({
        title: form.title,
        listingId: form.listingId || null,
        price: Number(form.price) || 0,
        pricingUnit: form.pricingUnit,
        minGuests: form.minGuests ? Number(form.minGuests) : null,
        maxGuests: form.maxGuests ? Number(form.maxGuests) : null,
        inclusions: form.inclusionsCsv.split(',').map((s) => s.trim()).filter(Boolean),
        menuItems: form.menuItemsCsv.split(',').map((s) => s.trim()).filter(Boolean),
        description: form.description,
      });
      showToast('Package created');
      setForm({ title: '', listingId: '', price: 45000, pricingUnit: 'per event', minGuests: '', maxGuests: '', inclusionsCsv: '', menuItemsCsv: '', description: '' });
      onReload();
    } catch (err) {
      showToast(err.message || 'Could not create package', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={handleAdd} className="lg:col-span-5 bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-5 space-y-3 text-xs">
        <h2 className="font-serif text-xl text-[#171717]">Add Pricing Package</h2>
        <input
          type="text"
          required
          placeholder="Package title (e.g., Silver Catering Thali / Full Mandap)"
          value={form.title}
          onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          className="w-full h-10 px-3 rounded-md border border-[#EAE2D5]"
        />
        {listings.length > 0 && (
          <select
            value={form.listingId}
            onChange={(e) => setForm((p) => ({ ...p, listingId: e.target.value }))}
            className="w-full h-10 px-2.5 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
          >
            <option value="">All Business Listings (General)</option>
            {listings.map((l) => (
              <option key={l.id || l._id} value={l.id || l._id}>{l.title}</option>
            ))}
          </select>
        )}
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            required
            placeholder="Price (₹)"
            value={form.price}
            onChange={(e) => setForm((p) => ({ ...p, price: Number(e.target.value) }))}
            className="h-10 px-3 rounded-md border border-[#EAE2D5]"
          />
          <input
            type="text"
            placeholder="per plate / per event"
            value={form.pricingUnit}
            onChange={(e) => setForm((p) => ({ ...p, pricingUnit: e.target.value }))}
            className="h-10 px-3 rounded-md border border-[#EAE2D5]"
          />
        </div>
        <input
          type="text"
          placeholder="Inclusions (comma separated)"
          value={form.inclusionsCsv}
          onChange={(e) => setForm((p) => ({ ...p, inclusionsCsv: e.target.value }))}
          className="w-full h-10 px-3 rounded-md border border-[#EAE2D5]"
        />
        <input
          type="text"
          placeholder="Menu items / deliverables (comma separated)"
          value={form.menuItemsCsv}
          onChange={(e) => setForm((p) => ({ ...p, menuItemsCsv: e.target.value }))}
          className="w-full h-10 px-3 rounded-md border border-[#EAE2D5]"
        />
        <textarea
          rows={2}
          placeholder="Package overview"
          value={form.description}
          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          className="w-full p-3 rounded-md border border-[#EAE2D5]"
        />
        <Button type="submit" variant="primary" className="w-full">Save Package</Button>
      </form>

      <div className="lg:col-span-7 space-y-3">
        {packages.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-8 text-center text-xs text-[#77716A]">
            No packages added yet. Create tiered pricing packages for customers.
          </div>
        ) : (
          packages.map((pkg) => (
            <div key={pkg.id || pkg._id} className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-4 flex items-start justify-between gap-3 text-xs">
              <div>
                <p className="text-sm font-semibold text-[#171717]">{pkg.title}</p>
                <p className="text-[#C9A66B] font-semibold mt-0.5">
                  ₹{Number(pkg.price).toLocaleString('en-IN')} ({pkg.pricingUnit})
                </p>
                {pkg.description && <p className="text-[#77716A] mt-1">{pkg.description}</p>}
                {(pkg.inclusions || []).length > 0 && (
                  <p className="mt-1.5 text-[11px] text-[#171717]/80">
                    Includes: {pkg.inclusions.join(' · ')}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={async () => {
                  await eventService.deleteVendorPackage(pkg.id || pkg._id);
                  showToast('Package removed');
                  onReload();
                }}
                className="text-[#8A2C2C] underline shrink-0 cursor-pointer"
              >
                Remove
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function VendorFunctionsAndReviewsTab({
  allFunctions = [],
  functionMappings = [],
  reviews = [],
  enquiries = [],
  showToast,
  onReload,
}) {
  const mappedIds = new Set(
    functionMappings.map((m) => String(m.functionId?.id || m.functionId?._id || m.functionId))
  );
  const [selectedFnIds, setSelectedFnIds] = useState([...mappedIds]);
  const [savingFns, setSavingFns] = useState(false);
  const [replyByReview, setReplyByReview] = useState({});
  const [quoteByEnq, setQuoteByEnq] = useState({});

  const toggleFn = (id) => {
    setSelectedFnIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-6">
      {/* Wedding Functions Mapping */}
      <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl text-[#171717] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#C9A66B]" /> Wedding Functions Served
            </h2>
            <p className="text-xs text-[#77716A] mt-0.5">
              Associate your business with specific wedding ceremonies so customers discover you by function.
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            disabled={savingFns}
            onClick={async () => {
              setSavingFns(true);
              try {
                await eventService.updateMyFunctionMappings({ functionIds: selectedFnIds });
                showToast('Wedding functions updated');
                onReload();
              } finally {
                setSavingFns(false);
              }
            }}
          >
            {savingFns ? 'Saving...' : 'Save Function Mappings'}
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {allFunctions.map((fn) => {
            const id = String(fn.id || fn._id);
            const active = selectedFnIds.includes(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => toggleFn(id)}
                className={`min-h-[38px] px-3.5 rounded-full text-xs font-medium border inline-flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? 'bg-[#171717] text-[#FFFFFF] border-[#171717]'
                    : 'bg-[#F8F5EF] text-[#171717] border-[#EAE2D5]'
                }`}
              >
                {active && <CheckCircle2 className="w-3.5 h-3.5 text-[#C9A66B]" />}
                <span>{fn.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Customer Enquiries & Quote Responses */}
      <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="font-serif text-xl text-[#171717] flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#C9A66B]" /> Customer Enquiries &amp; Quotes ({enquiries.length})
        </h2>
        {enquiries.length === 0 ? (
          <p className="text-xs text-[#77716A]">No customer quote requests assigned yet.</p>
        ) : (
          <div className="divide-y divide-[#EAE2D5] space-y-3">
            {enquiries.map((enq) => {
              const id = enq.id || enq._id;
              const draft = quoteByEnq[id] || { message: '', amount: '' };
              return (
                <div key={id} className="pt-3 first:pt-0 space-y-2 text-xs">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[#C9A66B]">{enq.referenceNumber}</span>{' '}
                      <span className="font-medium text-[#171717]">· {enq.title}</span>
                      <p className="text-[#77716A]">
                        {enq.eventType} · {enq.city} · {enq.preferredDates?.preferredDate} · {enq.guestBreakdown?.total} guests
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F8F5EF] border border-[#EAE2D5] h-fit font-medium">
                      {enq.status}
                    </span>
                  </div>
                  {enq.vendorResponse?.message ? (
                    <p className="p-2.5 rounded-lg bg-[#F8F5EF] text-[#171717]">
                      <strong>Your Response:</strong> {enq.vendorResponse.message}
                      {enq.vendorResponse.quotationAmount ? ` (₹${Number(enq.vendorResponse.quotationAmount).toLocaleString('en-IN')})` : ''}
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        placeholder="Write quotation message..."
                        value={draft.message}
                        onChange={(e) => setQuoteByEnq((p) => ({ ...p, [id]: { ...draft, message: e.target.value } }))}
                        className="flex-1 min-w-[200px] h-9 px-3 rounded-md border border-[#EAE2D5]"
                      />
                      <input
                        type="number"
                        placeholder="Quote ₹ (optional)"
                        value={draft.amount}
                        onChange={(e) => setQuoteByEnq((p) => ({ ...p, [id]: { ...draft, amount: e.target.value } }))}
                        className="w-36 h-9 px-3 rounded-md border border-[#EAE2D5]"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          if (!draft.message.trim()) return;
                          await eventService.respondToVendorEnquiry(id, {
                            message: draft.message,
                            quotationAmount: draft.amount ? Number(draft.amount) : null,
                          });
                          showToast('Quote response sent to customer');
                          onReload();
                        }}
                        className="h-9 px-3.5 rounded-md bg-[#171717] text-[#FFFFFF] font-medium cursor-pointer"
                      >
                        Send Quote
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Verified Customer Reviews */}
      <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="font-serif text-xl text-[#171717] flex items-center gap-2">
          <Star className="w-4 h-4 text-[#C9A66B]" /> Verified Customer Reviews ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="text-xs text-[#77716A]">No customer reviews yet. Verified reviews appear after completed bookings.</p>
        ) : (
          <div className="divide-y divide-[#EAE2D5]">
            {reviews.map((rev) => {
              const id = rev.id || rev._id;
              return (
                <div key={id} className="py-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-[#171717]">
                      {rev.customerId?.name || 'Customer'} · {'★'.repeat(rev.rating)}
                    </p>
                    <span className="text-[11px] text-[#77716A]">{new Date(rev.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-[#171717]/85">{rev.comment}</p>
                  {rev.vendorResponse?.comment ? (
                    <p className="p-2.5 rounded-lg bg-[#F8F5EF] text-[#77716A]">
                      <strong>Your Reply:</strong> {rev.vendorResponse.comment}
                    </p>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Reply to customer review..."
                        value={replyByReview[id] || ''}
                        onChange={(e) => setReplyByReview((p) => ({ ...p, [id]: e.target.value }))}
                        className="flex-1 h-9 px-3 rounded-md border border-[#EAE2D5]"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          if (!replyByReview[id]?.trim()) return;
                          await eventService.respondToReview(id, replyByReview[id]);
                          showToast('Reply posted');
                          onReload();
                        }}
                        className="h-9 px-3 rounded-md border border-[#171717] font-medium cursor-pointer"
                      >
                        Reply
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
