import { useCallback, useEffect, useState } from 'react';
import { ShieldAlert, CheckCircle2, XCircle, Ban, RefreshCw, Plus, Trash2, Star } from 'lucide-react';
import { eventService } from '../services/eventService';
import { catalogService } from '../services/catalogService';
import { mediaService } from '../services/mediaService';
import { useApp } from '../context/AppContext';
import { getOptimizedImageUrl } from '../utils/imagekit';
import Button from '../components/common/Button';
import ImageUploader from '../components/common/ImageUploader';
import CategorySpecificFields from '../components/vendor/CategorySpecificFields';
import {
  VendorFunctionsAndReviewsTab,
  VendorListingsTab,
  VendorOverviewStats,
  VendorPackagesTab,
} from '../components/dashboard/VendorMarketplaceManager';
import {
  AdminCategoriesAndCmsTab,
  AdminListingsModerationTab,
} from '../components/dashboard/AdminMarketplaceManager';

export default function RoleDashboard({ mode }) {
  const { showToast } = useApp();
  if (mode === 'ADMIN' || mode === 'admin') return <AdminWorkspace showToast={showToast} />;
  if (mode === 'EVENT_MANAGER' || mode === 'event_manager') return <AdminWorkspace showToast={showToast} staffOnly />;
  return <VendorWorkspace showToast={showToast} />;
}

function AdminWorkspace({ showToast, staffOnly = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(staffOnly ? 'enquiries' : 'vendors');
  const [selectedEventId, setSelectedEventId] = useState('');
  const [eventDetail, setEventDetail] = useState(null);
  const [quoteForm, setQuoteForm] = useState({ title: 'Initial Event Quotation', itemName: 'Complete Coordination & Services', unitPrice: 250000, quantity: 1, platformFee: 25000, taxRatePercent: 18 });
  const [expenseForm, setExpenseForm] = useState({ category: 'VENDOR_COST', description: '', amount: 0 });
  const [paymentForm, setPaymentForm] = useState({ milestoneName: 'Advance Booking Deposit', amount: 50000, paidAmount: 50000, status: 'PAID' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (staffOnly) {
        const [enqRes, evRes] = await Promise.all([eventService.getEnquiries(), eventService.getEvents()]);
        setData({ enquiries: enqRes.enquiries || [], events: evRes.events || [], vendors: [], users: [], auditLogs: [], summary: {} });
      } else {
        const res = await eventService.getAdminOverview();
        setData(res);
      }
    } catch (err) {
      showToast(err.message || 'Could not load dashboard', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast, staffOnly]);

  const loadEventDetail = useCallback(async (id) => {
    if (!id) return;
    try {
      const res = await eventService.getEventById(id);
      setEventDetail(res);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (selectedEventId) loadEventDetail(selectedEventId);
  }, [selectedEventId, loadEventDetail]);

  if (loading || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-[#77716A]">
        Loading Operations Console...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      <div className="pb-6 border-b border-[#E9E2D8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#77716A]">Platform Operations &amp; Finance</p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
            {staffOnly ? 'Event Manager Workspace' : 'Admin Dashboard'}
          </h1>
        </div>
        <Button onClick={load} variant="secondary">
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh
        </Button>
      </div>

      {!staffOnly && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Total Users', value: data.summary.totalUsers },
            { label: 'Pending Vendors', value: data.summary.pendingVendors },
            { label: 'Approved Vendors', value: data.summary.approvedVendors },
            { label: 'Enquiries (New)', value: `${data.summary.totalEnquiries} (${data.summary.newEnquiries})` },
            { label: 'Events (Confirmed)', value: `${data.summary.totalEvents} (${data.summary.confirmedEvents})` },
          ].map((m) => (
            <div key={m.label} className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-4">
              <p className="text-xs text-[#77716A]">{m.label}</p>
              <p className="mt-1 font-serif text-2xl text-[#171717] tabular-nums">{m.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Finance KPIs (explicit distinction between Revenue, Direct Cost, and Gross Contribution) */}
      {!staffOnly && data.summary.finance && (
        <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <p className="text-[#77716A]">Net Collected Revenue</p>
              <p className="text-lg font-semibold text-[#171717] tabular-nums">
                ₹{Number(data.summary.finance.collectedRevenue).toLocaleString('en-IN')}
              </p>
            </div>
            <div>
              <p className="text-[#77716A]">Outstanding Receivables</p>
              <p className="text-lg font-semibold text-[#171717] tabular-nums">
                ₹{Number(data.summary.finance.outstandingReceivables).toLocaleString('en-IN')}
              </p>
            </div>
            <div>
              <p className="text-[#77716A]">Recorded Direct Cost</p>
              <p className="text-lg font-semibold text-[#171717] tabular-nums">
                ₹{Number(data.summary.finance.directCost).toLocaleString('en-IN')}
              </p>
            </div>
            <div>
              <p className="text-[#77716A]">Gross Contribution</p>
              <p className="text-lg font-semibold text-[#2E6F40] tabular-nums">
                ₹{Number(data.summary.finance.grossContribution).toLocaleString('en-IN')}
              </p>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-[#77716A]">{data.summary.finance.note}</p>
        </div>
      )}

      {/* Navigation Tabs */}
      <div role="tablist" aria-label="Admin sections" className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {[
          !staffOnly && { id: 'vendors', label: `Vendor Approvals (${data.vendors.length})` },
          !staffOnly && { id: 'listings', label: 'Listings Moderation' },
          !staffOnly && { id: 'cms', label: 'Categories & CMS' },
          { id: 'enquiries', label: `Enquiries (${data.enquiries.length})` },
          { id: 'events', label: `Events, Quotes & Finance (${data.events.length})` },
          !staffOnly && { id: 'users', label: `Users & Roles (${data.users.length})` },
          !staffOnly && { id: 'logs', label: `Audit & Notifications` },
        ]
          .filter(Boolean)
          .map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`h-10 px-4 rounded-md text-xs font-medium border whitespace-nowrap cursor-pointer ${
                tab === t.id
                  ? 'bg-[#171717] text-[#FFFFFF] border-[#171717]'
                  : 'bg-[#FFFFFF] text-[#77716A] border-[#E9E2D8]'
              }`}
            >
              {t.label}
            </button>
          ))}
      </div>

      {/* Vendors Approval & Operational Lifecycle */}
      {tab === 'vendors' && !staffOnly && (
        <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl divide-y divide-[#E9E2D8]">
          {data.vendors.map((v) => (
            <div key={v.id || v._id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-[#171717]">{v.businessName}</p>
                  <span className="px-2 py-0.5 rounded-full bg-[#F7F3EC] text-[11px] font-medium">
                    {v.approvalStatus} · {v.operationalStatus}
                  </span>
                </div>
                <p className="text-xs text-[#77716A] mt-1">
                  {v.vendorType} · {v.city} · Owner: {v.ownerName} ({v.userId?.email || ''})
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {v.approvalStatus !== 'APPROVED' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await eventService.approveVendor(v.id || v._id);
                      showToast('Vendor approved and activated');
                      load();
                    }}
                    className="h-9 px-3 rounded-md bg-[#2E6F40] text-[#FFFFFF] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                  </button>
                )}
                {v.approvalStatus !== 'REJECTED' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await eventService.rejectVendor(v.id || v._id, 'Incomplete verification documents');
                      showToast('Vendor rejected');
                      load();
                    }}
                    className="h-9 px-3 rounded-md border border-[#8A2C2C]/40 text-[#8A2C2C] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                )}
                {v.operationalStatus === 'ACTIVE' && v.approvalStatus === 'APPROVED' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await eventService.suspendVendor(v.id || v._id, 'Admin review hold');
                      showToast('Vendor suspended');
                      load();
                    }}
                    className="h-9 px-3 rounded-md border border-[#E9E2D8] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" /> Suspend
                  </button>
                )}
                {v.operationalStatus === 'SUSPENDED' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await eventService.activateVendor(v.id || v._id);
                      showToast('Vendor reactivated');
                      load();
                    }}
                    className="h-9 px-3 rounded-md bg-[#171717] text-[#FFFFFF] text-xs font-medium cursor-pointer"
                  >
                    Reactivate
                  </button>
                )}
                {v.approvalStatus === 'APPROVED' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await eventService.toggleVendorFeatured(v.id || v._id, !v.isFeatured);
                      showToast(v.isFeatured ? 'Removed from featured' : 'Marked as featured vendor');
                      load();
                    }}
                    className="h-9 px-3 rounded-md border border-[#EAE2D5] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Star className="w-3.5 h-3.5 text-[#C9A66B]" />
                    <span>{v.isFeatured ? 'Unfeature' : 'Feature'}</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'listings' && !staffOnly && <AdminListingsModerationTab showToast={showToast} />}
      {tab === 'cms' && !staffOnly && <AdminCategoriesAndCmsTab showToast={showToast} />}

      {/* Enquiries Management */}
      {tab === 'enquiries' && (
        <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl divide-y divide-[#E9E2D8]">
          {data.enquiries.map((enq) => (
            <div key={enq.id || enq._id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#C4A477]">{enq.referenceNumber}</p>
                <p className="text-sm font-medium text-[#171717]">
                  {enq.title} · {enq.eventType} ({enq.city})
                </p>
                <p className="text-xs text-[#77716A] mt-0.5">
                  {enq.contactInfo?.fullName} ({enq.contactInfo?.phone}) · {enq.preferredDates?.preferredDate} · {enq.guestBreakdown?.total} guests
                </p>
              </div>
              <select
                value={enq.status}
                onChange={async (e) => {
                  await eventService.updateEnquiryStatus(enq.id || enq._id, { status: e.target.value });
                  showToast('Enquiry status updated');
                  load();
                }}
                aria-label="Enquiry status"
                className="h-10 px-3 rounded-md border border-[#E9E2D8] text-xs bg-[#FFFFFF]"
              >
                {[
                  'NEW',
                  'CONTACTED',
                  'REQUIREMENTS_COLLECTED',
                  'VENDOR_COORDINATION',
                  'QUOTATION_IN_PROGRESS',
                  'QUOTED',
                  'APPROVED',
                  'REJECTED',
                  'CONVERTED',
                  'CANCELLED',
                ].map((s) => (
                  <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}

      {/* Events, Quotations, Reservations & Finance */}
      {tab === 'events' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl divide-y divide-[#E9E2D8]">
            {data.events.map((ev) => {
              const id = ev.id || ev._id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedEventId(id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    selectedEventId === id ? 'bg-[#F7F3EC]' : 'hover:bg-[#F7F3EC]/50'
                  }`}
                >
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-[#C4A477]">{ev.eventCode}</span>
                    <span className="font-medium">{ev.bookingStatus}</span>
                  </div>
                  <p className="font-serif text-lg text-[#171717] mt-0.5">{ev.eventName}</p>
                  <p className="text-xs text-[#77716A]">{ev.eventType} · {ev.city} · {ev.guestCount} guests</p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 space-y-5">
            {!eventDetail ? (
              <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-8 text-center text-sm text-[#77716A]">
                Select an event on the left to manage quotations, vendor reservations, payments, and expenses.
              </div>
            ) : (
              <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E9E2D8]">
                  <div>
                    <h2 className="font-serif text-2xl text-[#171717]">{eventDetail.event.eventName}</h2>
                    <p className="text-xs text-[#77716A]">
                      Status: {eventDetail.event.bookingStatus} · Payment: {eventDetail.event.paymentStatus}
                    </p>
                  </div>
                  {eventDetail.event.bookingStatus !== 'CONFIRMED' && (
                    <Button
                      onClick={async () => {
                        try {
                          const res = await eventService.confirmEvent(eventDetail.event.id || eventDetail.event._id);
                          showToast(res.message);
                          loadEventDetail(selectedEventId);
                          load();
                        } catch (err) {
                          showToast(err.message || 'Cannot confirm event', 'error');
                        }
                      }}
                      variant="primary"
                    >
                      Verify Availability &amp; Confirm Booking
                    </Button>
                  )}
                </div>

                {/* Create Quotation / New Version */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#77716A]">
                    Issue Server-Validated Quotation
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                    <input
                      type="text"
                      value={quoteForm.itemName}
                      onChange={(e) => setQuoteForm((p) => ({ ...p, itemName: e.target.value }))}
                      placeholder="Line item"
                      className="sm:col-span-2 h-10 px-3 rounded-md border border-[#E9E2D8]"
                    />
                    <input
                      type="number"
                      value={quoteForm.unitPrice}
                      onChange={(e) => setQuoteForm((p) => ({ ...p, unitPrice: Number(e.target.value) }))}
                      placeholder="Unit price"
                      className="h-10 px-3 rounded-md border border-[#E9E2D8]"
                    />
                    <Button
                      onClick={async () => {
                        try {
                          const activeQuote = eventDetail.quotations?.[0];
                          const payload = {
                            eventId: eventDetail.event.id || eventDetail.event._id,
                            title: quoteForm.title,
                            items: [
                              {
                                itemName: quoteForm.itemName,
                                category: 'Event Package',
                                quantity: quoteForm.quantity,
                                unit: 'package',
                                unitPrice: quoteForm.unitPrice,
                              },
                            ],
                            platformFee: quoteForm.platformFee,
                            taxRatePercent: quoteForm.taxRatePercent,
                          };
                          if (activeQuote) {
                            await eventService.addQuotationVersion(activeQuote.id || activeQuote._id, payload);
                            showToast('New quotation revision created');
                          } else {
                            await eventService.createQuotation(payload);
                            showToast('Quotation v1 sent to customer');
                          }
                          loadEventDetail(selectedEventId);
                        } catch (err) {
                          showToast(err.message || 'Quotation error', 'error');
                        }
                      }}
                      variant="secondary"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" /> Send Quote
                    </Button>
                  </div>
                </div>

                {/* Record Payment & Expense */}
                {!staffOnly && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#E9E2D8] text-xs">
                    <div className="space-y-2">
                      <p className="font-semibold text-[#171717]">Record Customer Payment</p>
                      <input
                        type="text"
                        value={paymentForm.milestoneName}
                        onChange={(e) => setPaymentForm((p) => ({ ...p, milestoneName: e.target.value }))}
                        className="w-full h-9 px-2.5 rounded-md border border-[#E9E2D8]"
                      />
                      <div className="flex gap-2">
                        <input
                          type="number"
                          value={paymentForm.amount}
                          onChange={(e) => setPaymentForm((p) => ({ ...p, amount: Number(e.target.value), paidAmount: Number(e.target.value) }))}
                          className="flex-1 h-9 px-2.5 rounded-md border border-[#E9E2D8]"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await eventService.addPaymentMilestone(selectedEventId, paymentForm);
                            showToast('Payment milestone recorded');
                            loadEventDetail(selectedEventId);
                            load();
                          }}
                          className="h-9 px-3 rounded-md bg-[#171717] text-[#FFFFFF] font-medium cursor-pointer"
                        >
                          Add Payment
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="font-semibold text-[#171717]">Record Vendor / Direct Expense</p>
                      <input
                        type="text"
                        placeholder="Expense description"
                        value={expenseForm.description}
                        onChange={(e) => setExpenseForm((p) => ({ ...p, description: e.target.value }))}
                        className="w-full h-9 px-2.5 rounded-md border border-[#E9E2D8]"
                      />
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="Amount"
                          value={expenseForm.amount}
                          onChange={(e) => setExpenseForm((p) => ({ ...p, amount: Number(e.target.value) }))}
                          className="flex-1 h-9 px-2.5 rounded-md border border-[#E9E2D8]"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await eventService.addExpense(selectedEventId, expenseForm);
                            showToast('Expense recorded');
                            setExpenseForm({ category: 'VENDOR_COST', description: '', amount: 0 });
                            loadEventDetail(selectedEventId);
                            load();
                          }}
                          className="h-9 px-3 rounded-md border border-[#171717] font-medium cursor-pointer"
                        >
                          Add Expense
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Users & Roles */}
      {tab === 'users' && !staffOnly && (
        <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl overflow-hidden">
          <div tabindex="0" role="region" aria-label="Platform users table" className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#F7F3EC] border-b border-[#E9E2D8]">
                <tr>
                  <th className="p-3.5 font-semibold">User</th>
                  <th className="p-3.5 font-semibold">Contact</th>
                  <th className="p-3.5 font-semibold">Verified</th>
                  <th className="p-3.5 font-semibold">Role</th>
                  <th className="p-3.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E2D8]">
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <th className="p-3.5 font-medium text-[#171717]">{u.name}</th>
                    <td className="p-3.5 text-[#77716A]">{u.email} · {u.phone}</td>
                    <td className="p-3.5 text-[#77716A]">
                      Email: {u.isEmailVerified ? 'Yes' : 'No'} · Mobile: {u.isMobileVerified ? 'Yes' : 'No'}
                    </td>
                    <td className="p-3.5">
                      <select
                        value={u.role}
                        onChange={async (e) => {
                          try {
                            await eventService.updateUserRole(u.id, e.target.value);
                            showToast('User role updated');
                            load();
                          } catch (err) {
                            showToast(err.message, 'error');
                          }
                        }}
                        aria-label={`Role for ${u.name}`}
                        className="h-8 px-2 rounded border border-[#E9E2D8] bg-[#FFFFFF]"
                      >
                        {['CUSTOMER', 'VENDOR', 'EVENT_MANAGER', 'ADMIN'].map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3.5">
                      <select
                        value={u.accountStatus || 'ACTIVE'}
                        onChange={async (e) => {
                          try {
                            await eventService.updateUserAccountStatus(u.id, e.target.value);
                            showToast('Account status updated');
                            load();
                          } catch (err) {
                            showToast(err.message, 'error');
                          }
                        }}
                        aria-label={`Account status for ${u.name}`}
                        className="h-8 px-2 rounded border border-[#E9E2D8] bg-[#FFFFFF]"
                      >
                        {['ACTIVE', 'SUSPENDED', 'DEACTIVATED'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Audit Logs */}
      {tab === 'logs' && !staffOnly && (
        <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl text-[#171717]">Recent Security &amp; Operational Audit Logs</h2>
            <Button
              onClick={async () => {
                const res = await eventService.retryAdminNotifications();
                showToast(`Retried ${res.retried} email(s), ${res.succeeded} succeeded`);
              }}
              variant="secondary"
            >
              Retry Failed Emails
            </Button>
          </div>
          <div className="divide-y divide-[#E9E2D8] text-xs">
            {(data.auditLogs || []).slice(0, 30).map((log) => (
              <div key={log.id || log._id} className="py-2.5 flex justify-between gap-4">
                <div>
                  <span className="font-semibold text-[#171717]">{log.action}</span>{' '}
                  <span className="text-[#77716A]">on {log.targetType} ({log.targetId})</span>
                </div>
                <span className="text-[#77716A] shrink-0">
                  {log.actorRole} · {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function VendorWorkspace({ showToast }) {
  const [profile, setProfile] = useState(null);
  const [overview, setOverview] = useState(null);
  const [services, setServices] = useState([]);
  const [listings, setListings] = useState([]);
  const [packages, setPackages] = useState([]);
  const [allFunctions, setAllFunctions] = useState([]);
  const [functionMappings, setFunctionMappings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [assignments, setAssignments] = useState({ events: [], functions: [], quotations: [] });
  const [enquiries, setEnquiries] = useState([]);
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [serviceForm, setServiceForm] = useState({
    title: '',
    category: '',
    pricingModel: 'FIXED',
    unitPrice: 15000,
    unitLabel: 'per event',
    description: '',
    images: [],
    imageFileIds: [],
  });
  const [availForm, setAvailForm] = useState({ date: '', status: 'BLOCKED', notes: '' });
  const [profileEdit, setProfileEdit] = useState({
    businessName: '',
    city: '',
    serviceAreas: '',
    teamSize: 1,
    experienceYears: 0,
    startingPrice: '',
    description: '',
    categorySpecificDetails: {},
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [meRes, assignRes, enqRes, fnRes] = await Promise.all([
        eventService.getMyVendorProfile(),
        eventService.getMyVendorAssignments(),
        eventService.getMyVendorEnquiries(),
        catalogService.getWeddingFunctions().catch(() => ({ weddingFunctions: [] })),
      ]);
      setProfile(meRes.vendor);
      setOverview(meRes.overview || null);
      setServices(meRes.services || []);
      setListings(meRes.listings || []);
      setPackages(meRes.packages || []);
      setFunctionMappings(meRes.functionMappings || []);
      setReviews(meRes.reviews || []);
      setAllFunctions(fnRes.weddingFunctions || []);
      setAvailability(meRes.availability || []);
      setAssignments(assignRes);
      setEnquiries(enqRes.enquiries || []);
      if (meRes.vendor) {
        setProfileEdit({
          businessName: meRes.vendor.businessName || '',
          city: meRes.vendor.city || '',
          serviceAreas: (meRes.vendor.serviceAreas || []).join(', '),
          teamSize: meRes.vendor.teamSize || 1,
          experienceYears: meRes.vendor.experienceYears || 0,
          startingPrice: meRes.vendor.pricing?.startingPrice || '',
          description: meRes.vendor.description || '',
          categorySpecificDetails: meRes.vendor.categorySpecificDetails || {},
        });
      }
    } catch (err) {
      showToast(err.message || 'Could not load vendor portal', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading || !profile) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center text-sm text-[#77716A]">
        Loading Vendor Portal...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      <div className="pb-6 border-b border-[#E9E2D8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#77716A]">{profile.vendorType} · {profile.city}</p>
          <h1 className="mt-1 font-serif text-3xl text-[#171717]">{profile.businessName}</h1>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-full bg-[#FFFFFF] border border-[#E9E2D8] font-medium">
            Approval: {profile.approvalStatus}
          </span>
          <span className="px-3 py-1.5 rounded-full bg-[#FFFFFF] border border-[#E9E2D8] font-medium">
            Status: {profile.operationalStatus}
          </span>
        </div>
      </div>

      {profile.approvalStatus !== 'APPROVED' && (
        <div className="p-4 rounded-xl bg-[#C4A477]/15 border border-[#C4A477]/40 text-xs text-[#171717] flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-[#8A2C2C] shrink-0 mt-0.5" />
          <div>
            <strong>Pending Admin Approval:</strong> Only approved and active vendor profiles appear in public listings.
            {profile.rejectionReason && <p className="mt-1 text-[#8A2C2C]">Reason: {profile.rejectionReason}</p>}
          </div>
        </div>
      )}

      <VendorOverviewStats overview={overview} />

      <div role="tablist" aria-label="Vendor portal tabs" className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'overview', label: 'Overview & Profile' },
          { id: 'listings', label: `Listings (${listings.length})` },
          { id: 'packages', label: `Packages (${packages.length})` },
          { id: 'services', label: `Services (${services.length})` },
          { id: 'functions', label: `Functions, Enquiries & Reviews` },
          { id: 'availability', label: `Availability (${availability.length})` },
          { id: 'assignments', label: `Assignments (${assignments.events.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`h-10 px-4 rounded-md text-xs font-medium border whitespace-nowrap cursor-pointer ${
              tab === t.id ? 'bg-[#171717] text-[#FFFFFF] border-[#171717]' : 'bg-[#FFFFFF] text-[#77716A] border-[#E9E2D8]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-6 space-y-4">
              <h2 className="font-serif text-xl text-[#171717]">Vendor Profile Image</h2>
              <p className="text-xs text-[#77716A]">
                Brand portrait or storefront image displayed in vendor discovery.
              </p>
              <ImageUploader
                value={profile.profileImage || ''}
                fileId={profile.profileImageFileId || ''}
                folder="vendors"
                category={profile.vendorType}
                vendorId={profile.id || profile._id}
                isPublic
                label=""
                previewVariant="avatar"
                onUploaded={async (res) => {
                  await eventService.updateMyVendorProfile({
                    profileImage: res.url,
                    profileImageFileId: res.fileId || '',
                  });
                  showToast('Vendor profile image updated');
                  load();
                }}
                onRemove={
                  profile.profileImage
                    ? async () => {
                        if (profile.profileImageFileId) {
                          mediaService.deleteMedia(profile.profileImageFileId).catch(() => {});
                        }
                        await eventService.updateMyVendorProfile({
                          profileImage: '',
                          profileImageFileId: '',
                        });
                        showToast('Vendor image removed');
                        load();
                      }
                    : undefined
                }
              />
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await eventService.updateMyVendorProfile({
                  ...profileEdit,
                  pricing: { startingPrice: profileEdit.startingPrice ? Number(profileEdit.startingPrice) : null },
                });
                showToast('Vendor profile updated');
                load();
              }}
              className="lg:col-span-8 bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-6 space-y-4 text-xs"
            >
              <h2 className="font-serif text-xl text-[#171717]">Business Profile &amp; Service Areas</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium mb-1">Business Name</label>
                  <input type="text" value={profileEdit.businessName} onChange={(e) => setProfileEdit((p) => ({ ...p, businessName: e.target.value }))} className="w-full h-10 px-3 rounded-md border border-[#EAE2D5]" />
                </div>
                <div>
                  <label className="block font-medium mb-1">Base City</label>
                  <input type="text" value={profileEdit.city} onChange={(e) => setProfileEdit((p) => ({ ...p, city: e.target.value }))} className="w-full h-10 px-3 rounded-md border border-[#EAE2D5]" />
                </div>
                <div>
                  <label className="block font-medium mb-1">Service Areas (comma separated)</label>
                  <input type="text" value={profileEdit.serviceAreas} onChange={(e) => setProfileEdit((p) => ({ ...p, serviceAreas: e.target.value }))} className="w-full h-10 px-3 rounded-md border border-[#EAE2D5]" />
                </div>
                <div>
                  <label className="block font-medium mb-1">Indicative Starting Price (₹)</label>
                  <input type="number" value={profileEdit.startingPrice} onChange={(e) => setProfileEdit((p) => ({ ...p, startingPrice: e.target.value }))} className="w-full h-10 px-3 rounded-md border border-[#EAE2D5]" />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Description</label>
                <textarea rows={3} value={profileEdit.description} onChange={(e) => setProfileEdit((p) => ({ ...p, description: e.target.value }))} className="w-full p-3 rounded-md border border-[#EAE2D5]" />
              </div>
              <CategorySpecificFields
                categoryName={profile.vendorType}
                isGroupOnly={Boolean(profile.isGroupOnly)}
                minTeamSize={profile.minTeamSize || 1}
                details={profileEdit.categorySpecificDetails || {}}
                onChange={(nextDetails) =>
                  setProfileEdit((p) => ({ ...p, categorySpecificDetails: nextDetails }))
                }
              />
              <Button type="submit" variant="primary">Save Business Profile</Button>
            </form>
          </div>

          {/* Vendor Portfolio Gallery (ImageKit) */}
          <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-6 space-y-4">
            <div>
              <h2 className="font-serif text-xl text-[#171717]">Portfolio Gallery</h2>
              <p className="text-xs text-[#77716A] mt-0.5">
                Upload high-resolution photos of your setups and events via ImageKit.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {(profile.portfolio || []).map((item, idx) => (
                <div key={`${item.url}-${idx}`} className="relative aspect-[4/3] rounded-xl overflow-hidden border border-[#EAE2D5] bg-[#EAE2D5]/40">
                  <img
                    src={getOptimizedImageUrl(item.url, { width: 480 })}
                    alt={item.title || `Portfolio ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    aria-label="Remove portfolio photo"
                    onClick={async () => {
                      if (item.fileId) {
                        mediaService.deleteMedia(item.fileId).catch(() => {});
                      }
                      const nextPortfolio = (profile.portfolio || []).filter((_, i) => i !== idx);
                      await eventService.updateMyVendorProfile({ portfolio: nextPortfolio });
                      showToast('Portfolio image removed');
                      load();
                    }}
                    className="absolute top-2 right-2 w-8 h-8 rounded-full bg-[#FFFFFF]/90 text-[#8A2C2C] flex items-center justify-center shadow-xs cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            <div className="max-w-sm">
              <ImageUploader
                folder="portfolio"
                category={profile.vendorType}
                vendorId={profile.id || profile._id}
                isPublic
                label="Add Portfolio Photo"
                hint="JPG, PNG, or WebP up to 10MB"
                compact
                onUploaded={async (res) => {
                  const nextPortfolio = [
                    ...(profile.portfolio || []),
                    { type: 'IMAGE', url: res.url, fileId: res.fileId || '', title: profile.businessName },
                  ];
                  await eventService.updateMyVendorProfile({ portfolio: nextPortfolio });
                  showToast('Portfolio image added');
                  load();
                }}
              />
            </div>
          </div>
        </div>
      )}

      {tab === 'listings' && (
        <VendorListingsTab profile={profile} listings={listings} showToast={showToast} onReload={load} />
      )}

      {tab === 'packages' && (
        <VendorPackagesTab packages={packages} listings={listings} showToast={showToast} onReload={load} />
      )}

      {tab === 'functions' && (
        <VendorFunctionsAndReviewsTab
          allFunctions={allFunctions}
          functionMappings={functionMappings}
          reviews={reviews}
          enquiries={enquiries}
          showToast={showToast}
          onReload={load}
        />
      )}

      {tab === 'services' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await eventService.createVendorService({
                ...serviceForm,
                category: serviceForm.category || profile.vendorType,
              });
              showToast('Service added');
              setServiceForm({ title: '', category: '', pricingModel: 'FIXED', unitPrice: 15000, unitLabel: 'per event', description: '', images: [], imageFileIds: [] });
              load();
            }}
            className="lg:col-span-5 bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-5 space-y-3 text-xs"
          >
            <h2 className="font-serif text-xl text-[#171717]">Add Service</h2>
            <input type="text" required placeholder="Service title" value={serviceForm.title} onChange={(e) => setServiceForm((p) => ({ ...p, title: e.target.value }))} className="w-full h-10 px-3 rounded-md border border-[#E9E2D8]" />
            <div className="grid grid-cols-2 gap-2">
              <select value={serviceForm.pricingModel} onChange={(e) => setServiceForm((p) => ({ ...p, pricingModel: e.target.value }))} className="h-10 px-2 rounded-md border border-[#E9E2D8] bg-[#FFFFFF]">
                {['FIXED', 'PER_PERSON', 'PER_HOUR', 'PER_DAY', 'PER_UNIT', 'PER_KM', 'CUSTOM'].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <input type="number" min="0" placeholder="Unit Price (₹)" value={serviceForm.unitPrice} onChange={(e) => setServiceForm((p) => ({ ...p, unitPrice: Number(e.target.value) }))} className="h-10 px-3 rounded-md border border-[#E9E2D8]" />
            </div>
            <input type="text" placeholder="Unit label (e.g., per plate, per shift)" value={serviceForm.unitLabel} onChange={(e) => setServiceForm((p) => ({ ...p, unitLabel: e.target.value }))} className="w-full h-10 px-3 rounded-md border border-[#E9E2D8]" />
            <textarea rows={2} placeholder="Inclusions & details" value={serviceForm.description} onChange={(e) => setServiceForm((p) => ({ ...p, description: e.target.value }))} className="w-full p-3 rounded-md border border-[#E9E2D8]" />
            <ImageUploader
              value={serviceForm.images?.[0] || ''}
              fileId={serviceForm.imageFileIds?.[0] || ''}
              folder="services"
              category={profile.vendorType}
              vendorId={profile.id || profile._id}
              isPublic
              label="Service Photo (Optional)"
              compact
              onUploaded={(res) => {
                setServiceForm((p) => ({
                  ...p,
                  images: [res.url],
                  imageFileIds: res.fileId ? [res.fileId] : [],
                }));
              }}
              onRemove={() => setServiceForm((p) => ({ ...p, images: [], imageFileIds: [] }))}
            />
            <Button type="submit" variant="primary" className="w-full">Add Service</Button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {services.map((s) => (
              <div key={s.id || s._id} className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-4 flex items-start justify-between gap-3 text-xs">
                <div>
                  <p className="text-sm font-semibold text-[#171717]">{s.title}</p>
                  <p className="text-[#77716A] mt-0.5">{s.pricingModel} · ₹{Number(s.unitPrice).toLocaleString('en-IN')} ({s.unitLabel})</p>
                  <p className="mt-1">{s.description}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await eventService.deleteVendorService(s.id || s._id);
                    showToast('Service removed');
                    load();
                  }}
                  className="text-[#8A2C2C] underline shrink-0 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'availability' && (
        <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-6 space-y-5 text-xs">
          <h2 className="font-serif text-xl text-[#171717]">Manage Blocked / Available Dates</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await eventService.updateMyAvailability(availForm);
              showToast('Availability saved');
              load();
            }}
            className="flex flex-wrap gap-3"
          >
            <input type="date" required value={availForm.date} onChange={(e) => setAvailForm((p) => ({ ...p, date: e.target.value }))} className="h-10 px-3 rounded-md border border-[#E9E2D8]" />
            <select value={availForm.status} onChange={(e) => setAvailForm((p) => ({ ...p, status: e.target.value }))} className="h-10 px-3 rounded-md border border-[#E9E2D8] bg-[#FFFFFF]">
              <option value="BLOCKED">Block Date</option>
              <option value="AVAILABLE">Mark Available</option>
            </select>
            <input type="text" placeholder="Optional note" value={availForm.notes} onChange={(e) => setAvailForm((p) => ({ ...p, notes: e.target.value }))} className="flex-1 min-w-[160px] h-10 px-3 rounded-md border border-[#E9E2D8]" />
            <Button type="submit" variant="primary">Save Date</Button>
          </form>
          <div className="divide-y divide-[#E9E2D8]">
            {availability.map((a) => (
              <div key={a.id || a._id} className="py-2.5 flex justify-between">
                <span><strong>{a.date}</strong> · {a.slot}</span>
                <span className="font-medium">{a.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'assignments' && (
        <div className="space-y-4">
          {assignments.events.length === 0 && enquiries.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-8 text-center text-sm text-[#77716A]">
              No events or enquiries assigned to your business yet.
            </div>
          ) : (
            assignments.events.map((ev) => (
              <div key={ev.id || ev._id} className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div>
                  <p className="font-semibold text-[#C4A477]">{ev.eventCode}</p>
                  <p className="font-serif text-lg text-[#171717]">{ev.eventName}</p>
                  <p className="text-[#77716A]">{ev.eventType} · {ev.city} · {ev.guestCount} guests</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await eventService.respondVendorAssignment(ev.id || ev._id, 'ACCEPTED');
                      showToast('Assignment accepted');
                      load();
                    }}
                    className="h-9 px-3 rounded-md bg-[#2E6F40] text-[#FFFFFF] font-medium cursor-pointer"
                  >
                    Accept Assignment
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await eventService.respondVendorAssignment(ev.id || ev._id, 'REJECTED');
                      showToast('Assignment declined');
                      load();
                    }}
                    className="h-9 px-3 rounded-md border border-[#8A2C2C]/40 text-[#8A2C2C] font-medium cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
