import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Heart, Check, ArrowLeft, MapPin, ShieldCheck, Users } from 'lucide-react';
import { catalogService } from '../services/catalogService';
import { useApp } from '../context/AppContext';
import { getOptimizedImageUrl } from '../utils/imagekit';
import Button from '../components/common/Button';
import VendorMarketplaceDetails from '../components/vendor/VendorMarketplaceDetails';

export default function VendorDetails() {
  const { slug } = useParams();
  const { isItemSaved, toggleSave } = useApp();
  const [vendor, setVendor] = useState(null);
  const [services, setServices] = useState([]);
  const [listings, setListings] = useState([]);
  const [packages, setPackages] = useState([]);
  const [functionMappings, setFunctionMappings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    catalogService
      .getVendorById(slug)
      .then((res) => {
        setVendor(res.vendor);
        setServices(res.services || []);
        setListings(res.listings || []);
        setPackages(res.packages || []);
        setFunctionMappings(res.functionMappings || []);
        setReviews(res.reviews || []);
        setActiveImage(0);
      })
      .catch((err) => {
        setError(err.message || 'Vendor profile not found.');
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center text-sm text-[#77716A]">
        Loading partner details...
      </div>
    );
  }

  if (error || !vendor) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl text-[#171717]">Vendor Not Available</h1>
        <p className="text-sm text-[#77716A]">{error || 'This vendor profile is unavailable.'}</p>
        <Button to="/vendors" variant="primary">Browse Approved Vendors</Button>
      </div>
    );
  }

  const gallery = [
    ...(vendor.profileImage ? [vendor.profileImage] : []),
    ...(vendor.portfolio || []).map((p) => p.url).filter(Boolean),
  ].filter((url, idx, arr) => arr.indexOf(url) === idx);
  const saved = isItemSaved('VENDOR', vendor.slug || vendor.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <Link
        to="/vendors"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#77716A] hover:text-[#171717] mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Vendor Directory</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        <div className="lg:col-span-7 space-y-3">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#E9E2D8] bg-[#FFFFFF] flex items-center justify-center">
            {gallery[activeImage] ? (
              <img
                src={getOptimizedImageUrl(gallery[activeImage], { width: 1000 })}
                alt={`${vendor.businessName} portfolio`}
                className="w-full h-full object-cover"
              />
            ) : (
              <p className="text-xs text-[#77716A]">No portfolio images uploaded yet</p>
            )}
          </div>
          {gallery.length > 1 && (
            <div className="grid grid-cols-3 gap-3">
              {gallery.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`aspect-[4/3] rounded-lg overflow-hidden border cursor-pointer ${
                    activeImage === idx ? 'border-[#171717] ring-1 ring-[#171717]' : 'border-[#E9E2D8]'
                  }`}
                >
                  <img src={getOptimizedImageUrl(img, { width: 320 })} alt="" loading="lazy" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#FFFFFF] border border-[#E9E2D8] text-xs font-medium">
                {vendor.vendorType}
              </span>
              {vendor.isVerified && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2E6F40]">
                  <ShieldCheck className="w-4 h-4" /> Admin Verified
                </span>
              )}
              {vendor.isDemo && (
                <span className="text-xs text-[#77716A]">Demo Showcase</span>
              )}
            </div>
            <h1 className="mt-3 font-serif text-3xl text-[#171717]">{vendor.businessName}</h1>
            <p className="mt-1.5 text-xs text-[#77716A] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#C4A477]" />
              <span>{vendor.city} · Service Areas: {(vendor.serviceAreas || []).join(', ')}</span>
            </p>
          </div>

          <p className="text-sm text-[#171717]/85 leading-relaxed">{vendor.description}</p>

          <div className="grid grid-cols-2 gap-3 text-xs bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-4">
            <div>
              <p className="text-[#77716A]">Indicative Pricing</p>
              <p className="font-semibold text-[#171717] mt-0.5">{vendor.pricing?.displayLabel || 'Custom Quotation'}</p>
            </div>
            <div>
              <p className="text-[#77716A]">Team &amp; Experience</p>
              <p className="font-semibold text-[#171717] mt-0.5 flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> {vendor.teamSize || 1}+ team · {vendor.experienceYears || 0} yrs
              </p>
            </div>
          </div>

          {services.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#77716A]">Services Offered</h2>
              {services.map((svc) => (
                <div key={svc.id || svc._id} className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#E9E2D8] flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#171717]">{svc.title}</p>
                    <p className="text-xs text-[#77716A] mt-0.5">{svc.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-semibold text-[#171717]">
                      {svc.unitPrice ? `₹${Number(svc.unitPrice).toLocaleString('en-IN')}` : 'Custom'}
                    </p>
                    <p className="text-[10px] text-[#77716A]">{svc.unitLabel}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-[#F7F3EC] border border-[#E9E2D8] text-xs text-[#77716A]">
            <Check className="w-3.5 h-3.5 inline mr-1 text-[#C4A477]" />
            The Utsava event management team coordinates availability checks, quotations, and final arrangements with this partner.
          </div>

          <div className="flex gap-3">
            <Button
              to={`/plan?vendorId=${encodeURIComponent(vendor.id || vendor._id)}&vendorName=${encodeURIComponent(vendor.businessName)}&city=${encodeURIComponent(vendor.city)}&type=Wedding`}
              variant="primary"
              className="flex-1"
            >
              Get a Quote
            </Button>
            <button
              type="button"
              onClick={() =>
                toggleSave({
                  itemType: 'VENDOR',
                  itemId: vendor.slug || vendor.id,
                  title: vendor.businessName,
                  category: vendor.vendorType,
                  location: vendor.city,
                  image: gallery[0] || '',
                })
              }
              aria-label={saved ? 'Remove from saved' : 'Save vendor'}
              className="h-11 px-4 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
            >
              <Heart className={`w-4 h-4 ${saved ? 'fill-[#171717] text-[#171717]' : ''}`} />
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>
      </div>

      <VendorMarketplaceDetails
        vendor={vendor}
        listings={listings}
        packages={packages}
        functionMappings={functionMappings}
        reviews={reviews}
        onRatingUpdated={(nextRating) =>
          setVendor((prev) => (prev ? { ...prev, rating: nextRating } : prev))
        }
      />
    </div>
  );
}
