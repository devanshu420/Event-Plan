import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Star,
  Sparkles,
  CheckCircle2,
  MapPin,
  Users,
  ThumbsUp,
  Flag,
  MessageSquare,
  Building2,
  PackageCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { eventService } from '../../services/eventService';
import { getOptimizedImageUrl } from '../../utils/imagekit';
import ImageUploader from '../common/ImageUploader';
import ImageCard from '../common/ImageCard';
import Button from '../common/Button';

function formatDetailLabel(key) {
  return String(key || '')
    .replace(/([A-Z])/g, ' $1')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (m) => m.toUpperCase())
    .trim();
}

export default function VendorMarketplaceDetails({
  vendor,
  listings = [],
  packages = [],
  functionMappings = [],
  reviews: initialReviews = [],
  onRatingUpdated,
}) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useApp();
  const vendorId = vendor?.id || vendor?._id;
  const vendorName = vendor?.businessName || '';

  const [reviews, setReviews] = useState(initialReviews);
  const [ratingSummary, setRatingSummary] = useState(
    vendor?.rating || { average: 0, totalReviews: 0, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } }
  );
  const [eligibility, setEligibility] = useState({ checked: false, eligible: false, reason: '', eligibleBookings: [] });

  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [ratingValue, setRatingValue] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewImages, setReviewImages] = useState([]);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reportedIds, setReportedIds] = useState({});

  useEffect(() => {
    setReviews(initialReviews || []);
  }, [initialReviews]);

  useEffect(() => {
    if (vendor?.rating) {
      setRatingSummary(vendor.rating);
    }
  }, [vendor?.rating]);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated || !vendorId) {
      setEligibility({ checked: true, eligible: false, reason: 'Sign in with a completed booking to leave a verified review.', eligibleBookings: [] });
      return;
    }
    eventService
      .checkReviewEligibility(vendorId)
      .then((res) => {
        if (!active) return;
        const bookings = res?.eligibleBookings || [];
        setEligibility({
          checked: true,
          eligible: Boolean(res?.eligible),
          reason: res?.reason || '',
          eligibleBookings: bookings,
        });
        if (bookings.length > 0) {
          setSelectedBookingId(bookings[0].id || bookings[0]._id);
        }
      })
      .catch(() => {
        if (active) {
          setEligibility({ checked: true, eligible: false, reason: '', eligibleBookings: [] });
        }
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, vendorId]);

  const specEntries = Object.entries(vendor?.categorySpecificDetails || {}).filter(([, val]) => {
    if (val === null || val === undefined || val === '' || val === false) return false;
    if (Array.isArray(val) && val.length === 0) return false;
    return true;
  });

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!selectedBookingId) {
      setReviewError('Please select a completed booking to review.');
      return;
    }
    if (!reviewComment.trim()) {
      setReviewError('Please share your experience in the review comment.');
      return;
    }
    setSubmittingReview(true);
    setReviewError('');
    try {
      const res = await eventService.submitVendorReview({
        vendorId,
        bookingId: selectedBookingId,
        rating: ratingValue,
        title: reviewTitle.trim(),
        comment: reviewComment.trim(),
        images: reviewImages,
      });
      if (res?.review) {
        setReviews((prev) => [res.review, ...prev]);
      }
      if (res?.rating) {
        setRatingSummary(res.rating);
        if (typeof onRatingUpdated === 'function') onRatingUpdated(res.rating);
      }
      setReviewTitle('');
      setReviewComment('');
      setReviewImages([]);
      setEligibility((prev) => {
        const remaining = (prev.eligibleBookings || []).filter((b) => (b.id || b._id) !== selectedBookingId);
        return {
          ...prev,
          eligible: remaining.length > 0,
          eligibleBookings: remaining,
        };
      });
      showToast('Thank you! Your verified review has been published.');
    } catch (err) {
      setReviewError(err.message || 'Could not submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleHelpful = async (reviewId) => {
    if (!isAuthenticated) {
      showToast('Please sign in to mark reviews helpful.');
      return;
    }
    try {
      const res = await eventService.toggleHelpfulReview(reviewId);
      setReviews((prev) =>
        prev.map((r) => ((r.id || r._id) === reviewId ? { ...r, helpfulCount: res.helpfulCount ?? r.helpfulCount } : r))
      );
    } catch (err) {
      showToast(err.message || 'Unable to update vote.');
    }
  };

  const handleReport = async (reviewId) => {
    if (!isAuthenticated) {
      showToast('Please sign in to report a review.');
      return;
    }
    try {
      await eventService.reportReview(reviewId, 'Inappropriate or inaccurate review');
      setReportedIds((prev) => ({ ...prev, [reviewId]: true }));
      showToast('Review flagged for admin moderation.');
    } catch (err) {
      showToast(err.message || 'Unable to report review.');
    }
  };

  const totalReviews = Number(ratingSummary?.totalReviews || 0);
  const averageRating = Number(ratingSummary?.average || 0);

  return (
    <div className="mt-10 pt-8 border-t border-[#EAE2D5] space-y-10">
      {/* Service Areas & Category Specifications */}
      {(specEntries.length > 0 || (vendor?.serviceAreas || []).length > 0 || (vendor?.serviceDistricts || []).length > 0) && (
        <section className="space-y-4">
          <h2 className="font-serif text-xl sm:text-2xl text-[#171717]">Business Specifications &amp; Coverage</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {specEntries.length > 0 && (
              <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-2xl p-4 sm:p-5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#C9A66B]">
                  {vendor?.primaryCategoryId?.name || vendor?.vendorType || 'Category'} Capabilities
                </p>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  {specEntries.map(([key, val]) => (
                    <div key={key} className="p-2.5 rounded-xl bg-[#F8F5EF] border border-[#EAE2D5]/70">
                      <p className="text-[11px] text-[#77716A]">{formatDetailLabel(key)}</p>
                      <p className="font-medium text-[#171717] mt-0.5 break-words">
                        {typeof val === 'boolean' ? 'Available' : Array.isArray(val) ? val.join(', ') : String(val)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-2xl p-4 sm:p-5 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#C9A66B] inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" /> Serviceable Locations
              </p>
              <p className="text-xs text-[#77716A]">
                Primary Base: <strong className="text-[#171717]">{[vendor?.city, vendor?.district, vendor?.state].filter(Boolean).join(', ')}</strong>
              </p>
              {(vendor?.serviceAreas || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {vendor.serviceAreas.map((area) => (
                    <span key={area} className="px-2.5 py-1 rounded-full bg-[#F8F5EF] border border-[#EAE2D5] text-xs text-[#171717]">
                      {area}
                    </span>
                  ))}
                </div>
              )}
              {(vendor?.serviceDistricts || []).length > 0 && (
                <p className="text-[11px] text-[#77716A]">
                  Districts Covered: {vendor.serviceDistricts.join(', ')}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Wedding Functions Supported */}
      {functionMappings.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-serif text-xl sm:text-2xl text-[#171717]">Wedding Functions Covered</h2>
          <div className="flex flex-wrap gap-2">
            {functionMappings.map((mapping) => {
              const fn = mapping.functionId;
              if (!fn) return null;
              return (
                <Link
                  key={mapping.id || mapping._id || fn.slug}
                  to={`/vendors?functionSlug=${encodeURIComponent(fn.slug)}`}
                  className="px-3.5 py-2 rounded-full bg-[#FFFFFF] border border-[#EAE2D5] hover:border-[#C9A66B] text-xs font-medium text-[#171717] inline-flex items-center gap-1.5 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#C9A66B]" />
                  <span>{fn.name}</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Approved Vendor Listings (Venues, Hall Properties, Dedicated Setups) */}
      {listings.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl sm:text-2xl text-[#171717] inline-flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#C9A66B]" />
              Approved Venues &amp; Listings ({listings.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {listings.map((item) => {
              const lid = item.id || item._id;
              const quoteHref = `/plan?vendorId=${encodeURIComponent(vendorId)}&vendorName=${encodeURIComponent(vendorName)}&listingId=${encodeURIComponent(lid)}&city=${encodeURIComponent(item.city || vendor?.city || 'Orai')}&type=Wedding`;
              return (
                <div key={lid} className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-2xl overflow-hidden flex flex-col sm:flex-row">
                  <div className="sm:w-44 shrink-0">
                    <ImageCard
                      src={item.coverImage || item.gallery?.[0]?.url || vendor?.profileImage}
                      alt={item.title}
                      fallbackTitle={item.title}
                      optimizeWidth={420}
                      className="aspect-[4/3] sm:h-full"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-medium text-[#C9A66B]">
                        {item.categoryId?.name || item.listingType} · {item.city || vendor?.city}
                      </p>
                      <h3 className="font-serif text-lg text-[#171717] mt-0.5">{item.title}</h3>
                      {item.description && (
                        <p className="text-xs text-[#77716A] line-clamp-2 mt-1">{item.description}</p>
                      )}
                      {item.specifications?.guestCapacity > 0 && (
                        <p className="text-[11px] text-[#77716A] mt-1.5 inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-[#C9A66B]" />
                          Capacity: {item.specifications.guestCapacity} guests
                        </p>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F8F5EF]">
                      <span className="text-sm font-semibold text-[#171717]">
                        {item.pricing?.startingPrice
                          ? `₹${Number(item.pricing.startingPrice).toLocaleString('en-IN')}`
                          : item.pricing?.perPlatePrice
                            ? `₹${Number(item.pricing.perPlatePrice).toLocaleString('en-IN')}/plate`
                            : 'Custom Quote'}
                      </span>
                      <Button to={quoteHref} variant="outline" size="sm">
                        Get a Quote
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Packages */}
      {packages.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-serif text-xl sm:text-2xl text-[#171717] inline-flex items-center gap-2">
            <PackageCheck className="w-5 h-5 text-[#C9A66B]" />
            Curated Packages ({packages.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {packages.map((pkg) => {
              const pid = pkg.id || pkg._id;
              return (
                <div key={pid} className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-lg text-[#171717]">{pkg.title}</h3>
                      {pkg.price > 0 && (
                        <span className="text-sm font-semibold text-[#171717] shrink-0">
                          ₹{Number(pkg.price).toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                    {pkg.unitLabel && <p className="text-[11px] text-[#77716A]">{pkg.unitLabel}</p>}
                    {pkg.description && <p className="text-xs text-[#77716A] mt-2">{pkg.description}</p>}
                    {(pkg.inclusions || []).length > 0 && (
                      <ul className="mt-3 space-y-1">
                        {pkg.inclusions.slice(0, 5).map((inc) => (
                          <li key={inc} className="text-xs text-[#171717] flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#2E6F40] shrink-0" />
                            <span>{inc}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <Button
                    to={`/plan?vendorId=${encodeURIComponent(vendorId)}&vendorName=${encodeURIComponent(vendorName)}&packageId=${encodeURIComponent(pid)}&packageName=${encodeURIComponent(pkg.title)}&city=${encodeURIComponent(vendor?.city || 'Orai')}&type=Wedding`}
                    variant="secondary"
                    size="sm"
                    className="w-full"
                  >
                    Request Package Quote
                  </Button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Customer Ratings & Verified Reviews */}
      <section id="reviews" className="space-y-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C9A66B]">
            Verified Customer Feedback
          </p>
          <h2 className="font-serif text-xl sm:text-2xl text-[#171717] mt-1">
            Ratings &amp; Reviews
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Rating Summary Card */}
          <div className="lg:col-span-4 bg-[#FFFFFF] border border-[#EAE2D5] rounded-2xl p-5 space-y-4 self-start">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#F8F5EF] border border-[#EAE2D5] flex flex-col items-center justify-center">
                <span className="font-serif text-2xl font-semibold text-[#171717]">
                  {totalReviews > 0 ? averageRating.toFixed(1) : '—'}
                </span>
                <div className="flex items-center gap-0.5">
                  <Star className="w-3 h-3 fill-[#C9A66B] text-[#C9A66B]" />
                </div>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#171717]">
                  {totalReviews > 0 ? `${averageRating.toFixed(1)} out of 5` : 'No Verified Reviews Yet'}
                </p>
                <p className="text-xs text-[#77716A]">
                  {totalReviews > 0
                    ? `Based on ${totalReviews} verified booking review${totalReviews === 1 ? '' : 's'}`
                    : 'Reviews open automatically after a completed Utsava booking.'}
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#EAE2D5]">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = Number(ratingSummary?.distribution?.[star] || 0);
                const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
                return (
                  <div key={star} className="flex items-center gap-2 text-xs">
                    <span className="w-8 text-[#77716A] font-medium">{star} ★</span>
                    <div className="flex-1 h-2 rounded-full bg-[#F8F5EF] overflow-hidden">
                      <div className="h-full bg-[#C9A66B] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-8 text-right text-[#77716A]">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Review Submission + List */}
          <div className="lg:col-span-8 space-y-5">
            {eligibility.checked && eligibility.eligible && (
              <form
                onSubmit={handleSubmitReview}
                className="bg-[#FFFFFF] border border-[#C9A66B]/60 rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif text-lg text-[#171717]">Write a Verified Review</h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#2E6F40]/10 text-[#2E6F40] text-[11px] font-medium">
                    Verified Booking Eligible
                  </span>
                </div>

                {reviewError && (
                  <p className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{reviewError}</p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#171717] mb-1">Completed Booking</label>
                    <select
                      value={selectedBookingId}
                      onChange={(e) => setSelectedBookingId(e.target.value)}
                      className="w-full min-h-[40px] px-3 rounded-xl border border-[#EAE2D5] bg-[#F8F5EF] text-xs"
                    >
                      {eligibility.eligibleBookings.map((b) => (
                        <option key={b.id || b._id} value={b.id || b._id}>
                          {b.eventName || b.eventTitle || b.eventCode || b.bookingReference || 'Completed Event'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#171717] mb-1">Your Rating</label>
                    <div className="flex items-center gap-1.5 min-h-[40px]">
                      {[1, 2, 3, 4, 5].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setRatingValue(num)}
                          aria-label={`Rate ${num} stars`}
                          className="p-1.5 rounded-lg hover:bg-[#F8F5EF] cursor-pointer"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              num <= ratingValue ? 'fill-[#C9A66B] text-[#C9A66B]' : 'text-[#EAE2D5]'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="ml-1 text-xs font-semibold text-[#171717]">{ratingValue}/5</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#171717] mb-1">Review Title</label>
                  <input
                    type="text"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="Summarize your celebration experience"
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#EAE2D5] bg-[#F8F5EF] text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#171717] mb-1">Your Review *</label>
                  <textarea
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share details on hospitality, quality, punctuality, and execution..."
                    className="w-full p-3 rounded-xl border border-[#EAE2D5] bg-[#F8F5EF] text-xs"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <ImageUploader
                    folder="general"
                    category="Review"
                    vendorId={vendorId}
                    label="Add Optional Event Photo"
                    compact
                    onUploaded={(uploaded) => {
                      if (uploaded?.url) {
                        setReviewImages((prev) => [...prev, { url: uploaded.url, fileId: uploaded.fileId }]);
                      }
                    }}
                  />
                  {reviewImages.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {reviewImages.map((img, i) => (
                        <img
                          key={img.fileId || i}
                          src={getOptimizedImageUrl(img.url, { width: 160 })}
                          alt="Review attachment"
                          className="w-16 h-16 rounded-lg object-cover border border-[#EAE2D5]"
                        />
                      ))}
                    </div>
                  )}
                </div>

                <Button type="submit" variant="primary" size="sm" disabled={submittingReview}>
                  {submittingReview ? 'Publishing Review...' : 'Publish Verified Review'}
                </Button>
              </form>
            )}

            {reviews.length === 0 ? (
              <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-2xl p-6 text-center text-xs text-[#77716A]">
                No verified reviews have been submitted for {vendorName} yet. Only customers with completed bookings can publish genuine ratings.
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => {
                  const rid = rev.id || rev._id;
                  return (
                    <article key={rid} className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-2xl p-4 sm:p-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-[#171717]">
                              {rev.customerId?.name || 'Verified Customer'}
                            </p>
                            {rev.isVerifiedBooking && (
                              <span className="px-2 py-0.5 rounded-full bg-[#2E6F40]/10 text-[#2E6F40] text-[10px] font-medium">
                                Verified Booking
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#77716A]">
                            {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${
                                i < Number(rev.rating || 0) ? 'fill-[#C9A66B] text-[#C9A66B]' : 'text-[#EAE2D5]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      {rev.title && <h4 className="text-sm font-medium text-[#171717]">{rev.title}</h4>}
                      <p className="text-xs sm:text-sm text-[#4A4641] leading-relaxed">{rev.comment}</p>

                      {(rev.images || []).length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {rev.images.map((img, i) => (
                            <img
                              key={img.fileId || i}
                              src={getOptimizedImageUrl(img.url || img, { width: 240 })}
                              alt="Customer event photo"
                              className="w-20 h-20 rounded-xl object-cover border border-[#EAE2D5]"
                            />
                          ))}
                        </div>
                      )}

                      {rev.vendorResponse?.message && (
                        <div className="p-3 rounded-xl bg-[#F8F5EF] border border-[#EAE2D5] text-xs space-y-1">
                          <p className="font-semibold text-[#171717] inline-flex items-center gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-[#C9A66B]" />
                            Response from {vendorName}
                          </p>
                          <p className="text-[#4A4641]">{rev.vendorResponse.message}</p>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-[#F8F5EF] text-xs text-[#77716A]">
                        <button
                          type="button"
                          onClick={() => handleHelpful(rid)}
                          className="inline-flex items-center gap-1.5 hover:text-[#171717] cursor-pointer"
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span>Helpful ({rev.helpfulCount || 0})</span>
                        </button>
                        <button
                          type="button"
                          disabled={reportedIds[rid]}
                          onClick={() => handleReport(rid)}
                          className="inline-flex items-center gap-1 hover:text-red-600 disabled:opacity-50 cursor-pointer"
                        >
                          <Flag className="w-3 h-3" />
                          <span>{reportedIds[rid] ? 'Reported' : 'Report'}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
