import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, FileText, CreditCard, ListChecks, Clock, Trash2 } from 'lucide-react';
import { eventService } from '../services/eventService';
import { mediaService } from '../services/mediaService';
import { useApp } from '../context/AppContext';
import { getOptimizedImageUrl } from '../utils/imagekit';
import Button from '../components/common/Button';
import ImageUploader from '../components/common/ImageUploader';

export default function MyEvents() {
  const { showToast } = useApp();
  const [events, setEvents] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState(null);
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [quoteComment, setQuoteComment] = useState('');

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const [evRes, enqRes] = await Promise.all([
        eventService.getEvents(),
        eventService.getEnquiries(),
      ]);
      const evList = evRes.events || [];
      setEvents(evList);
      setEnquiries(enqRes.enquiries || []);
      if (evList.length > 0 && !selectedId) {
        setSelectedId(evList[0].id || evList[0]._id);
      }
    } catch (err) {
      showToast(err.message || 'Could not load your events', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedId, showToast]);

  const loadDetail = useCallback(async (id) => {
    if (!id) return;
    try {
      const res = await eventService.getEventById(id);
      setDetail(res);
    } catch (err) {
      showToast(err.message || 'Could not load event details', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const handleToggleChecklist = async (idx) => {
    if (!detail?.event) return;
    const updated = (detail.event.checklist || []).map((item, i) =>
      i === idx ? { ...item, done: !item.done } : item
    );
    await eventService.updateEvent(detail.event.id || detail.event._id, { checklist: updated });
    loadDetail(detail.event.id || detail.event._id);
  };

  const handleQuotationDecision = async (quotationId, decision) => {
    try {
      if (decision === 'APPROVED') {
        const res = await eventService.approveQuotation(quotationId, quoteComment);
        showToast(res.message || 'Quotation approved');
      } else {
        const res = await eventService.rejectQuotation(quotationId, decision, quoteComment);
        showToast(res.message || 'Response recorded');
      }
      setQuoteComment('');
      loadDetail(selectedId);
      loadList();
    } catch (err) {
      showToast(err.message || 'Could not submit quotation response', 'error');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-[#77716A]">
        Loading your celebration portal...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <div className="pb-6 border-b border-[#E9E2D8] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#77716A]">Customer Event Portal</p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
            My Events, Quotations &amp; Milestones
          </h1>
        </div>
        <Button to="/plan" variant="primary">
          Start New Event Enquiry
        </Button>
      </div>

      {events.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-2xl p-10 text-center space-y-4">
          <h2 className="font-serif text-2xl text-[#171717]">No Tracked Events Yet</h2>
          <p className="text-sm text-[#77716A] max-w-md mx-auto">
            Submit an event enquiry or customize a package to track functions, quotations, checklists, and payment milestones here.
          </p>
          <div className="flex justify-center gap-3">
            <Button to="/plan" variant="primary">Plan an Event</Button>
            <Button to="/packages" variant="secondary">Explore Packages</Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Event & Enquiry Selector */}
          <aside className="lg:col-span-4 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#77716A]">
              Your Celebrations ({events.length})
            </h2>
            <div className="space-y-2.5">
              {events.map((ev) => {
                const evId = ev.id || ev._id;
                const active = evId === selectedId;
                return (
                  <button
                    key={evId}
                    type="button"
                    onClick={() => setSelectedId(evId)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#171717] text-[#FFFFFF] border-[#171717]'
                        : 'bg-[#FFFFFF] text-[#171717] border-[#E9E2D8] hover:border-[#C4A477]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] opacity-75">{ev.eventCode}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#C4A477]/20 font-medium">
                        {ev.bookingStatus}
                      </span>
                    </div>
                    <p className="mt-1 font-serif text-lg">{ev.eventName}</p>
                    <p className="text-xs opacity-75 mt-1">
                      {ev.eventType} · {ev.city} · {ev.guestCount} guests
                    </p>
                  </button>
                );
              })}
            </div>

            {enquiries.length > 0 && (
              <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-4 space-y-2">
                <p className="text-xs font-semibold text-[#171717]">Recent Enquiries</p>
                {enquiries.slice(0, 5).map((enq) => (
                  <div key={enq.id || enq._id} className="text-xs py-1.5 border-t border-[#E9E2D8] first:border-t-0">
                    <p className="font-medium">{enq.referenceNumber}</p>
                    <p className="text-[#77716A]">{enq.eventType} · {enq.status.replace(/_/g, ' ')}</p>
                  </div>
                ))}
              </div>
            )}
          </aside>

          {/* Event Portal Workspace */}
          <div className="lg:col-span-8 space-y-6">
            {detail?.event && (
              <>
                <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E9E2D8]">
                    <div>
                      <p className="text-xs text-[#77716A]">{detail.event.eventCode} · {detail.event.city}</p>
                      <h2 className="font-serif text-2xl text-[#171717]">{detail.event.eventName}</h2>
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className="px-3 py-1 rounded-full bg-[#F7F3EC] border border-[#E9E2D8] font-medium">
                        Booking: {detail.event.bookingStatus}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-[#F7F3EC] border border-[#E9E2D8] font-medium">
                        Payment: {detail.event.paymentStatus}
                      </span>
                    </div>
                  </div>

                  <div role="tablist" aria-label="Event portal sections" className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-4">
                    {[
                      { id: 'overview', label: 'Overview & Checklist', icon: ListChecks },
                      { id: 'functions', label: `Functions (${(detail.functions || []).length})`, icon: Calendar },
                      { id: 'quotations', label: `Quotations (${(detail.quotations || []).length})`, icon: FileText },
                      { id: 'payments', label: `Payments (${(detail.payments || []).length})`, icon: CreditCard },
                    ].map((t) => {
                      const Icon = t.icon;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          role="tab"
                          aria-selected={tab === t.id}
                          onClick={() => setTab(t.id)}
                          className={`h-9 px-3.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap border cursor-pointer ${
                            tab === t.id
                              ? 'bg-[#171717] text-[#FFFFFF] border-[#171717]'
                              : 'bg-[#FFFFFF] text-[#77716A] border-[#E9E2D8]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {tab === 'overview' && (
                  <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-6 space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                      <div className="p-3.5 rounded-lg bg-[#F7F3EC]">
                        <p className="text-[#77716A]">Event Manager</p>
                        <p className="font-semibold mt-0.5">
                          {detail.event.assignedManagerId?.name || 'To be assigned by desk'}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-lg bg-[#F7F3EC]">
                        <p className="text-[#77716A]">Guest Estimate</p>
                        <p className="font-semibold mt-0.5">{detail.event.guestCount} guests</p>
                      </div>
                      <div className="p-3.5 rounded-lg bg-[#F7F3EC]">
                        <p className="text-[#77716A]">Budget Guidance</p>
                        <p className="font-semibold mt-0.5">{detail.event.budget}</p>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#77716A] mb-3">
                        Event Inspiration &amp; Cover Photos
                      </h3>
                      <div className="space-y-4">
                        <div className="max-w-sm">
                          <ImageUploader
                            value={detail.event.coverImage || ''}
                            fileId={detail.event.coverImageFileId || ''}
                            folder="events"
                            category={detail.event.eventType}
                            eventId={detail.event.id || detail.event._id}
                            label="Event Cover Photo"
                            compact
                            onUploaded={async (res) => {
                              await eventService.updateEvent(detail.event.id || detail.event._id, {
                                coverImage: res.url,
                                coverImageFileId: res.fileId || '',
                              });
                              showToast('Event cover photo updated');
                              loadDetail(detail.event.id || detail.event._id);
                            }}
                            onRemove={
                              detail.event.coverImage
                                ? async () => {
                                    if (detail.event.coverImageFileId) {
                                      mediaService.deleteMedia(detail.event.coverImageFileId).catch(() => {});
                                    }
                                    await eventService.updateEvent(detail.event.id || detail.event._id, {
                                      coverImage: '',
                                      coverImageFileId: '',
                                    });
                                    showToast('Event cover photo removed');
                                    loadDetail(detail.event.id || detail.event._id);
                                  }
                                : undefined
                            }
                          />
                        </div>

                        {(detail.event.gallery || []).length > 0 && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {detail.event.gallery.map((g, idx) => (
                              <div key={`${g.url}-${idx}`} className="relative aspect-[4/3] rounded-lg overflow-hidden border border-[#EAE2D5]">
                                <img
                                  src={getOptimizedImageUrl(g.url, { width: 420 })}
                                  alt={g.title || 'Event reference'}
                                  loading="lazy"
                                  className="w-full h-full object-cover"
                                />
                                <button
                                  type="button"
                                  aria-label="Remove event photo"
                                  onClick={async () => {
                                    if (g.fileId) mediaService.deleteMedia(g.fileId).catch(() => {});
                                    const nextGallery = detail.event.gallery.filter((_, i) => i !== idx);
                                    await eventService.updateEvent(detail.event.id || detail.event._id, { gallery: nextGallery });
                                    showToast('Photo removed');
                                    loadDetail(detail.event.id || detail.event._id);
                                  }}
                                  className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-[#FFFFFF]/90 text-[#8A2C2C] flex items-center justify-center cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#77716A] mb-3">
                        Planning Checklist
                      </h3>
                      <div className="space-y-2">
                        {(detail.event.checklist || []).map((item, idx) => (
                          <label key={idx} className="flex items-center gap-3 p-3 rounded-lg border border-[#E9E2D8] cursor-pointer text-sm">
                            <input
                              type="checkbox"
                              checked={Boolean(item.done)}
                              onChange={() => handleToggleChecklist(idx)}
                              className="w-4 h-4 accent-[#171717]"
                            />
                            <span className={item.done ? 'line-through text-[#77716A]' : 'text-[#171717]'}>
                              {item.title}
                            </span>
                            <span className="ml-auto text-[11px] text-[#77716A]">{item.owner}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {tab === 'functions' && (
                  <div className="space-y-4">
                    {(detail.functions || []).map((fn) => (
                      <div key={fn.id || fn._id} className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-[11px] font-semibold text-[#C4A477]">{fn.functionType}</span>
                            <h3 className="font-serif text-xl text-[#171717]">{fn.title}</h3>
                          </div>
                          <span className="text-xs text-[#77716A] flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> {fn.date} · {fn.startTime}–{fn.endTime}
                          </span>
                        </div>
                        <p className="text-xs text-[#77716A]">
                          Venue: {fn.venueId?.name || fn.customVenueName || 'To be confirmed'} · {fn.guestCount} guests
                        </p>
                        {(fn.runSheet || []).length > 0 && (
                          <div className="pt-2 border-t border-[#E9E2D8]">
                            <p className="text-xs font-semibold mb-1.5">Run Sheet</p>
                            {fn.runSheet.map((r, i) => (
                              <p key={i} className="text-xs text-[#77716A]">
                                <strong>{r.time}</strong> — {r.activity} ({r.owner})
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {tab === 'quotations' && (
                  <div className="space-y-5">
                    {(detail.quotations || []).length === 0 ? (
                      <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-6 text-sm text-[#77716A]">
                        No formal quotations issued yet. Our team is coordinating vendor pricing for your event.
                      </div>
                    ) : (
                      detail.quotations.map((q) => {
                        const activeVer =
                          q.versions.find((v) => v.versionNumber === q.currentVersion) ||
                          q.versions[q.versions.length - 1];
                        return (
                          <div key={q.id || q._id} className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-6 space-y-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-xs text-[#77716A]">
                                  {q.quotationNumber} · Version {q.currentVersion} (of {q.versions.length} retained)
                                </p>
                                <h3 className="font-serif text-xl text-[#171717]">{activeVer?.title}</h3>
                              </div>
                              <span className="px-3 py-1 rounded-full bg-[#F7F3EC] text-xs font-semibold">
                                {q.status}
                              </span>
                            </div>

                            {activeVer && (
                              <>
                                <div className="divide-y divide-[#E9E2D8] text-xs">
                                  {activeVer.items.map((item, idx) => (
                                    <div key={idx} className="py-2 flex justify-between gap-2">
                                      <span>
                                        {item.itemName} ({item.quantity} {item.unit} × ₹{Number(item.unitPrice).toLocaleString('en-IN')})
                                      </span>
                                      <strong className="tabular-nums">₹{Number(item.subtotal).toLocaleString('en-IN')}</strong>
                                    </div>
                                  ))}
                                </div>
                                <div className="p-4 rounded-lg bg-[#F7F3EC] text-xs space-y-1">
                                  <div className="flex justify-between"><span>Subtotal</span><span>₹{Number(activeVer.subtotal).toLocaleString('en-IN')}</span></div>
                                  <div className="flex justify-between"><span>Platform Coordination Fee</span><span>₹{Number(activeVer.platformFee).toLocaleString('en-IN')}</span></div>
                                  <div className="flex justify-between"><span>Discount</span><span>-₹{Number(activeVer.discount).toLocaleString('en-IN')}</span></div>
                                  <div className="flex justify-between"><span>Taxes</span><span>₹{Number(activeVer.taxes).toLocaleString('en-IN')}</span></div>
                                  <div className="flex justify-between text-sm font-bold pt-2 border-t border-[#E9E2D8]">
                                    <span>Grand Total</span>
                                    <span>₹{Number(activeVer.grandTotal).toLocaleString('en-IN')}</span>
                                  </div>
                                </div>
                              </>
                            )}

                            {q.status === 'SENT' && (
                              <div className="pt-3 border-t border-[#E9E2D8] space-y-3">
                                <input
                                  type="text"
                                  value={quoteComment}
                                  onChange={(e) => setQuoteComment(e.target.value)}
                                  placeholder="Optional comment or requested adjustment..."
                                  className="w-full h-10 px-3 rounded-md border border-[#E9E2D8] text-xs"
                                />
                                <div className="flex flex-wrap gap-2.5">
                                  <Button
                                    onClick={() => handleQuotationDecision(q.id || q._id, 'APPROVED')}
                                    variant="primary"
                                  >
                                    <CheckCircle2 className="w-4 h-4 mr-1.5" /> Approve Quotation
                                  </Button>
                                  <Button
                                    onClick={() => handleQuotationDecision(q.id || q._id, 'REVISION_REQUESTED')}
                                    variant="secondary"
                                  >
                                    Request Revision
                                  </Button>
                                  <button
                                    type="button"
                                    onClick={() => handleQuotationDecision(q.id || q._id, 'REJECTED')}
                                    className="h-10 px-4 rounded-md border border-[#8A2C2C]/40 text-xs text-[#8A2C2C] cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {tab === 'payments' && (
                  <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-6">
                    <h3 className="font-serif text-xl text-[#171717] mb-4">Payment Milestones</h3>
                    {(detail.payments || []).length === 0 ? (
                      <p className="text-xs text-[#77716A]">
                        Payment milestones are generated after quotation approval and booking confirmation.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#E9E2D8] text-xs">
                        {detail.payments.map((p) => (
                          <div key={p.id || p._id} className="py-3 flex items-center justify-between gap-4">
                            <div>
                              <p className="font-semibold text-[#171717]">{p.milestoneName}</p>
                              <p className="text-[#77716A]">
                                {p.invoiceNumber || 'Milestone'} · Status: {p.status}
                              </p>
                            </div>
                            <div className="text-right tabular-nums">
                              <p className="font-semibold text-[#171717]">₹{Number(p.amount).toLocaleString('en-IN')}</p>
                              <p className="text-[#77716A]">Paid: ₹{Number(p.paidAmount || 0).toLocaleString('en-IN')}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
