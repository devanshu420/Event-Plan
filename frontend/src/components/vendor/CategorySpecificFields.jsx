import { ShieldAlert } from 'lucide-react';

export function detectCategoryKind(categoryName = '', slug = '') {
  const s = `${categoryName} ${slug}`.toLowerCase();
  if (s.includes('venue') || s.includes('accommodation')) return 'VENUE';
  if (s.includes('catering') || s.includes('food')) return 'CATERING';
  if (s.includes('decoration') || s.includes('florist') || s.includes('mandap')) return 'DECORATION';
  if (s.includes('lighting') || s.includes('production')) return 'LIGHTING';
  if (s.includes('photo') || s.includes('video')) return 'PHOTOGRAPHY';
  if (s.includes('music') || s.includes('entertainment') || s.includes('dj') || s.includes('dhol')) return 'ENTERTAINMENT';
  if (s.includes('waiter') || s.includes('hospitality staff') || s.includes('security') || s.includes('housekeeping')) return 'WAITER_GROUP';
  return 'GENERAL';
}

export default function CategorySpecificFields({
  categoryName = '',
  categorySlug = '',
  isGroupOnly = false,
  minTeamSize = 1,
  details = {},
  onChange,
}) {
  const kind = detectCategoryKind(categoryName, categorySlug);

  const setField = (key, value) => {
    onChange({
      ...details,
      [key]: value,
    });
  };

  const setCsvField = (key, text) => {
    const arr = String(text || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    setField(key, arr);
  };

  const csvVal = (key) => (Array.isArray(details[key]) ? details[key].join(', ') : '');

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-[#F8F5EF]/80 border border-[#EAE2D5] space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C9A66B]">
            Category-Specific Specifications
          </p>
          <p className="text-xs text-[#77716A] mt-0.5">
            Tailored details for <strong>{categoryName || 'Selected Category'}</strong>
          </p>
        </div>
      </div>

      {(isGroupOnly || kind === 'WAITER_GROUP') && (
        <div className="p-3.5 rounded-lg bg-[#C9A66B]/15 border border-[#C9A66B]/40 text-xs text-[#171717] flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-[#8A2C2C] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>Team / Agency Registration Only:</strong> Individual waiters or solo staff cannot create public listings. Register as an organized team or agency with at least{' '}
            <strong>{Math.max(4, minTeamSize)}</strong> staff members.
          </div>
        </div>
      )}

      {kind === 'VENUE' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Venue Subtype</label>
            <select
              value={details.venueType || 'Marriage Garden'}
              onChange={(e) => setField('venueType', e.target.value)}
              className="w-full h-10 px-2.5 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            >
              {['Marriage Garden', 'Banquet Hall', 'Resort', 'Farmhouse', 'Guest House', 'Community Hall'].map((v) => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Total Area (sq.ft.)</label>
            <input
              type="number"
              min="0"
              value={details.areaSqFt || ''}
              onChange={(e) => setField('areaSqFt', Number(e.target.value) || null)}
              placeholder="e.g. 25000"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Max Guest Capacity</label>
            <input
              type="number"
              min="1"
              value={details.capacityMax || ''}
              onChange={(e) => setField('capacityMax', Number(e.target.value) || null)}
              placeholder="e.g. 600"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Guest Rooms</label>
            <input
              type="number"
              min="0"
              value={details.roomsCount || ''}
              onChange={(e) => setField('roomsCount', Number(e.target.value) || 0)}
              placeholder="e.g. 20"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Parking Spaces</label>
            <input
              type="number"
              min="0"
              value={details.parkingSpaces || ''}
              onChange={(e) => setField('parkingSpaces', Number(e.target.value) || 0)}
              placeholder="e.g. 120"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Google Maps Link</label>
            <input
              type="url"
              value={details.googleMapsUrl || ''}
              onChange={(e) => setField('googleMapsUrl', e.target.value)}
              placeholder="https://maps.google.com/..."
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div className="col-span-full flex flex-wrap gap-4 pt-1">
            {[
              ['acAvailable', 'Air-Conditioned'],
              ['powerBackup', 'DG Power Backup'],
              ['cateringAvailable', 'In-House Catering'],
              ['decorationAvailable', 'In-House Decor'],
              ['accommodationAvailable', 'Accommodation Available'],
            ].map(([k, label]) => (
              <label key={k} className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(details[k])}
                  onChange={(e) => setField(k, e.target.checked)}
                  className="w-4 h-4 accent-[#171717]"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {kind === 'CATERING' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Cuisine Types (comma separated)</label>
            <input
              type="text"
              defaultValue={csvVal('cuisines')}
              onBlur={(e) => setCsvField('cuisines', e.target.value)}
              placeholder="Bundelkhandi, North Indian, Jain, Chinese"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Live Food Counters (comma separated)</label>
            <input
              type="text"
              defaultValue={csvVal('liveCounters')}
              onBlur={(e) => setCsvField('liveCounters', e.target.value)}
              placeholder="Chaat Counter, Tandoor, Pasta, Mocktail Bar"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-medium mb-1">Min Guests</label>
              <input
                type="number"
                min="1"
                value={details.minGuestCount || ''}
                onChange={(e) => setField('minGuestCount', Number(e.target.value) || null)}
                placeholder="50"
                className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Max Capacity</label>
              <input
                type="number"
                min="1"
                value={details.servingCapacity || ''}
                onChange={(e) => setField('servingCapacity', Number(e.target.value) || null)}
                placeholder="1500"
                className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-medium mb-1">No. of Chefs</label>
              <input
                type="number"
                min="0"
                value={details.chefsCount || ''}
                onChange={(e) => setField('chefsCount', Number(e.target.value) || null)}
                placeholder="4"
                className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Waiter Teams</label>
              <input
                type="number"
                min="0"
                value={details.waiterTeamsCount || ''}
                onChange={(e) => setField('waiterTeamsCount', Number(e.target.value) || null)}
                placeholder="2"
                className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
              />
            </div>
          </div>
          <div className="col-span-full flex flex-wrap gap-4 pt-1">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={details.vegOptions !== false}
                onChange={(e) => setField('vegOptions', e.target.checked)}
                className="w-4 h-4 accent-[#171717]"
              />
              <span>Pure Veg / Jain Available</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(details.nonVegOptions)}
                onChange={(e) => setField('nonVegOptions', e.target.checked)}
                className="w-4 h-4 accent-[#171717]"
              />
              <span>Non-Veg Options Available</span>
            </label>
          </div>
        </div>
      )}

      {kind === 'DECORATION' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Decoration Specializations</label>
            <input
              type="text"
              defaultValue={csvVal('decorationSpecializations')}
              onBlur={(e) => setCsvField('decorationSpecializations', e.target.value)}
              placeholder="Mandap, Haldi, Mehendi, Stage, Entrance Gate"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Wedding Themes</label>
            <input
              type="text"
              defaultValue={csvVal('decorationThemes')}
              onBlur={(e) => setCsvField('decorationThemes', e.target.value)}
              placeholder="Royal Heritage, Minimal Floral, Marigold Courtyard"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-medium mb-1">Standard Stage Sizes</label>
            <input
              type="text"
              defaultValue={csvVal('stageSizes')}
              onBlur={(e) => setCsvField('stageSizes', e.target.value)}
              placeholder="16x12 ft, 24x16 ft, 36x20 ft"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
        </div>
      )}

      {kind === 'LIGHTING' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Lighting &amp; AV Systems</label>
            <input
              type="text"
              defaultValue={csvVal('lightingTypes')}
              onBlur={(e) => setCsvField('lightingTypes', e.target.value)}
              placeholder="Stage Truss, Fairy Lights, LED Wall, Line-Array Sound, Cold Pyro"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Installation Capacity</label>
            <input
              type="text"
              value={details.installationCapacity || ''}
              onChange={(e) => setField('installationCapacity', e.target.value)}
              placeholder="e.g., Up to 3 venues simultaneously / 62.5 kVA DG"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <label className="inline-flex items-center gap-1.5 cursor-pointer col-span-full">
            <input
              type="checkbox"
              checked={Boolean(details.generatorBackup)}
              onChange={(e) => setField('generatorBackup', e.target.checked)}
              className="w-4 h-4 accent-[#171717]"
            />
            <span>Silent DG Generator / Power Backup Included</span>
          </label>
        </div>
      )}

      {kind === 'PHOTOGRAPHY' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="sm:col-span-3">
            <label className="block font-medium mb-1">Photography &amp; Video Specializations</label>
            <input
              type="text"
              defaultValue={csvVal('photographySpecializations')}
              onBlur={(e) => setCsvField('photographySpecializations', e.target.value)}
              placeholder="Candid, Traditional, Cinematography, Drone, Pre-Wedding, Reels"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Photographers</label>
            <input
              type="number"
              min="1"
              value={details.photographersCount || ''}
              onChange={(e) => setField('photographersCount', Number(e.target.value) || null)}
              placeholder="2"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Cinematographers</label>
            <input
              type="number"
              min="0"
              value={details.cinematographersCount || ''}
              onChange={(e) => setField('cinematographersCount', Number(e.target.value) || null)}
              placeholder="2"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Delivery Timeline</label>
            <input
              type="text"
              value={details.deliveryTimeline || ''}
              onChange={(e) => setField('deliveryTimeline', e.target.value)}
              placeholder="e.g., 30 days"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
        </div>
      )}

      {kind === 'ENTERTAINMENT' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="sm:col-span-3">
            <label className="block font-medium mb-1">Entertainment Types</label>
            <input
              type="text"
              defaultValue={csvVal('entertainmentTypes')}
              onBlur={(e) => setCsvField('entertainmentTypes', e.target.value)}
              placeholder="DJ, Live Band, Folk Singers, Dhol Group, Dance Troupe"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">No. of Performers</label>
            <input
              type="number"
              min="1"
              value={details.performersCount || ''}
              onChange={(e) => setField('performersCount', Number(e.target.value) || null)}
              placeholder="4"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Performance Duration</label>
            <input
              type="text"
              value={details.performanceDuration || ''}
              onChange={(e) => setField('performanceDuration', e.target.value)}
              placeholder="e.g., 3–4 hours"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Stage Requirements</label>
            <input
              type="text"
              value={details.stageRequirements || ''}
              onChange={(e) => setField('stageRequirements', e.target.value)}
              placeholder="e.g., 16x12 ft + 220V"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
        </div>
      )}

      {(kind === 'WAITER_GROUP' || isGroupOnly) && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Team Leader Name *</label>
            <input
              type="text"
              value={details.teamLeaderName || ''}
              onChange={(e) => setField('teamLeaderName', e.target.value)}
              placeholder="Captain / Supervisor name"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Total Available Waiters/Staff *</label>
            <input
              type="number"
              min={Math.max(4, minTeamSize)}
              value={details.waiterCount || ''}
              onChange={(e) => setField('waiterCount', Number(e.target.value) || null)}
              placeholder={`Min ${Math.max(4, minTeamSize)}`}
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Trained Staff Count</label>
            <input
              type="number"
              min="0"
              value={details.trainedStaffCount || ''}
              onChange={(e) => setField('trainedStaffCount', Number(e.target.value) || null)}
              placeholder="e.g. 20"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Per Waiter Pricing (₹ / shift)</label>
            <input
              type="number"
              min="0"
              value={details.perWaiterPrice || ''}
              onChange={(e) => setField('perWaiterPrice', Number(e.target.value) || null)}
              placeholder="e.g. 1400"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Min Booking Size (staff)</label>
            <input
              type="number"
              min="2"
              value={details.minBookingSize || ''}
              onChange={(e) => setField('minBookingSize', Number(e.target.value) || null)}
              placeholder="e.g. 6"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Max Team Availability</label>
            <input
              type="number"
              min="4"
              value={details.maxTeamAvailability || ''}
              onChange={(e) => setField('maxTeamAvailability', Number(e.target.value) || null)}
              placeholder="e.g. 60"
              className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
            />
          </div>
          <div className="col-span-full flex flex-wrap gap-4 pt-1">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(details.uniformAvailable)}
                onChange={(e) => setField('uniformAvailable', e.target.checked)}
                className="w-4 h-4 accent-[#171717]"
              />
              <span>Uniformed Crew Available</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(details.supervisorAvailable)}
                onChange={(e) => setField('supervisorAvailable', e.target.checked)}
                className="w-4 h-4 accent-[#171717]"
              />
              <span>Dedicated Event Supervisor Included</span>
            </label>
          </div>
        </div>
      )}

      {kind === 'GENERAL' && (
        <div className="text-xs">
          <label className="block font-medium mb-1">Equipment, Fleet, or Specialty Details</label>
          <input
            type="text"
            value={details.notes || ''}
            onChange={(e) => setField('notes', e.target.value)}
            placeholder="e.g., German hangars, bridal cars, custom invitations, ritual kits"
            className="w-full h-10 px-3 rounded-md border border-[#EAE2D5] bg-[#FFFFFF]"
          />
        </div>
      )}
    </div>
  );
}
