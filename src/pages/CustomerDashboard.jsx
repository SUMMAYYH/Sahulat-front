import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Receipt, Eye, Search, Wallet } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import StatusBadge from '../components/StatusBadge';
import VerifiedBadge from '../components/VerifiedBadge';

const STATUSES = ['All', 'Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'];
const STATUS_KEYS = {
  All: 'all',
  Requested: 'statusRequested',
  Accepted: 'statusAccepted',
  'On the way': 'statusOnTheWay',
  'In Progress': 'statusInProgress',
  Completed: 'statusCompleted',
  Cancelled: 'statusCancelled'
};

export default function CustomerDashboard() {
  const { user, refreshMe } = useAuth();
  const { t } = useLanguage();
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadBookings = useCallback(async () => {
    try {
      const { data } = await api.get('/bookings', {
        params: { status: statusFilter, search }
      });
      setBookings(data.bookings || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  useEffect(() => {
    const onBookingEvent = () => {
      loadBookings();
      refreshMe();
    };
    window.addEventListener('sahulat:booking-event', onBookingEvent);
    return () => window.removeEventListener('sahulat:booking-event', onBookingEvent);
  }, [loadBookings, refreshMe]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase text-emerald-700">{t('customerPortal')}</span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
            {t('greeting')}, {user?.name}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t('area')}: <strong>{user?.area}</strong> · {t('liveUpdates')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/wallet"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
          >
            <Wallet className="w-4 h-4 text-emerald-600" />
            {t('wallet')}: PKR {Number(user?.walletBalance || 0).toLocaleString()}
          </Link>
          <Link
            to="/services"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
          >
            <Plus className="w-4 h-4" /> {t('bookAService')}
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                statusFilter === s
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t(STATUS_KEYS[s])}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute inset-s-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SH-2026-..."
            className="ps-9 pe-3 py-2 rounded-xl border border-slate-300 bg-white text-xs w-56"
          />
        </div>
      </div>

      {/* Bookings List */}
      {loading ? (
        <div className="text-sm text-slate-500 py-8 text-center">Loading your bookings...</div>
      ) : bookings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <p className="text-sm text-slate-600 mb-3">{t('noBookings')}</p>
          <Link to="/services" className="text-xs font-bold text-emerald-700 underline">
            {t('browseSahulatServices')} →
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {bookings.map((b) => (
            <div
              key={b._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-emerald-300 transition"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                    {b.trackingNumber}
                  </span>
                  <StatusBadge status={b.status} />
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      b.paymentStatus === 'paid'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {b.paymentStatus === 'paid'
                      ? `${t('paid')} · ${t('wallet')}`
                      : b.paymentStatus === 'processing'
                      ? t('paymentProcessingLabel')
                      : t('unpaid')}
                  </span>
                </div>
                <h2 className="font-bold text-slate-900 text-base">{b.serviceSnapshot?.title}</h2>
                <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>{t('category')}: {b.serviceSnapshot?.category}</span>
                  <span>{t('area')}: {b.area}</span>
                  <span>{t('scheduled')}: {b.scheduledDate} ({b.scheduledSlot})</span>
                  <span className="inline-flex items-center gap-1.5">
                    {t('providerLabel')}: <strong>{b.provider?.name || t('awaitingProvider')}</strong>
                    {b.provider && <VerifiedBadge isVerified={b.provider.providerProfile?.isVerified} compact />}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="text-end me-2">
                  <div className="text-[11px] text-slate-400">{t('amount')}</div>
                  <div className="text-base font-extrabold text-slate-900">
                    PKR {Number(b.amount).toLocaleString()}
                  </div>
                </div>
                <Link
                  to={`/bookings/${b._id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  <Eye className="w-3.5 h-3.5" /> {t('managePay')}
                </Link>
                <Link
                  to={`/bookings/${b._id}/receipt`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold"
                >
                  <Receipt className="w-3.5 h-3.5" /> {t('receipt')}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
