import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Wallet, Receipt, Star, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import StatusBadge from '../components/StatusBadge';
import VerifiedBadge from '../components/VerifiedBadge';
import BookingTimeline from '../components/BookingTimeline';

const PROVIDER_NEXT = {
  Requested: { next: 'Accepted', label: 'Accept Job' },
  Accepted: { next: 'On the way', label: 'Mark On the Way' },
  'On the way': { next: 'In Progress', label: 'Start In Progress' },
  'In Progress': { next: 'Completed', label: 'Complete Job' }
};

export default function BookingDetailPage() {
  const { id } = useParams();
  const { user, refreshMe } = useAuth();
  const { t } = useLanguage();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [paying, setPaying] = useState(false);

  // Stable idempotency key per booking payment session so retries never double-charge
  const [idempotencyKey] = useState(() => `pay-${id}-${Date.now()}`);

  // Review form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadBooking = useCallback(async () => {
    try {
      const { data } = await api.get(`/bookings/${id}`);
      setBooking(data.booking);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load booking.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  useEffect(() => {
    const onEvent = (ev) => {
      if (ev.detail?.booking?._id === id) {
        loadBooking();
      }
    };
    window.addEventListener('sahulat:booking-event', onEvent);
    return () => window.removeEventListener('sahulat:booking-event', onEvent);
  }, [id, loadBooking]);

  const handleWalletPay = async () => {
    setError('');
    setNotice('');
    setPaying(true);
    try {
      const keyName = `sahulat_payment_key:${user._id}:${id}`;
      const idempotencyKey =
        sessionStorage.getItem(keyName) || `pay-${id}-${Date.now()}`;
      sessionStorage.setItem(keyName, idempotencyKey);
      const { data } = await api.post(
        `/wallet/pay/${id}`,
        { idempotencyKey },
        { headers: { 'Idempotency-Key': idempotencyKey } }
      );
      setBooking(data.booking);
      setNotice(
        data.idempotentReplay
          ? 'Idempotent replay confirmed: no double charge occurred.'
          : `Paid PKR ${booking.amount.toLocaleString()} from Sahulat Wallet!`
      );
      await refreshMe();
    } catch (err) {
      setError(err.response?.data?.message || 'Payment failed.');
    } finally {
      setPaying(false);
    }
  };

  const handleStatusChange = async (nextStatus) => {
    setError('');
    setNotice('');
    try {
      const { data } = await api.patch(`/bookings/${id}/status`, { status: nextStatus });
      setBooking(data.booking);
      setNotice(`Status updated to "${nextStatus}".`);
    } catch (err) {
      setError(err.response?.data?.message || 'Status update failed.');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setError('');
    setSubmittingReview(true);
    try {
      await api.post('/reviews', { bookingId: id, rating, comment });
      setNotice('Thank you! Your review has been published and provider rating updated.');
      loadBooking();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return <div className="max-w-4xl mx-auto px-4 py-12 text-center text-sm text-slate-500">Loading booking...</div>;
  }

  if (!booking) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center text-sm text-rose-600">
        {error || 'Booking not found.'}
      </div>
    );
  }

  const isCustomerOwner = user?.role === 'customer' && String(booking.customer?._id) === String(user._id);
  const isAssignedProvider = user?.role === 'provider' && String(booking.provider?._id) === String(user._id);
  const canProviderAcceptOpen =
    user?.role === 'provider' && !booking.provider && booking.status === 'Requested' && user.providerProfile?.isVerified;
  const nextProviderAction = PROVIDER_NEXT[booking.status];

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {notice}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {/* Summary Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded">
                {booking.trackingNumber}
              </span>
              <StatusBadge status={booking.status} />
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  booking.paymentStatus === 'paid'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {booking.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}
              </span>
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 mt-2">{booking.serviceSnapshot?.title}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{booking.serviceSnapshot?.category}</p>
          </div>

          <div className="text-end">
            <div className="text-xs text-slate-400">Total Amount</div>
                        <div className="text-xs text-slate-400">{t('totalAmount')}</div>
            <div className="text-2xl font-extrabold text-slate-900">
              PKR {Number(booking.amount).toLocaleString()}
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-xs text-slate-600">
          <div className="space-y-1">
            <div>
              <strong>Customer:</strong> {booking.customer?.name} ({booking.customer?.phone || 'N/A'})
                          <strong>{t('customer')}:</strong> {booking.customer?.name} ({booking.customer?.phone || 'N/A'})
            </div>
            <div>
              <strong>Area &amp; Address:</strong> {booking.area} — {booking.address}
                          <strong>{t('areaAndAddress')}:</strong> {booking.area} — {booking.address}
            </div>
            <div>
              <strong>Scheduled:</strong> {booking.scheduledDate} · {booking.scheduledSlot}
                          <strong>{t('scheduled')}:</strong> {booking.scheduledDate} · {booking.scheduledSlot}
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <strong>Provider:</strong> {booking.provider?.name || 'Open Marketplace Queue'}
                            <strong>{t('providerLabel')}:</strong> {booking.provider?.name || t('openMarketplaceQueue')}
              {booking.provider && <VerifiedBadge isVerified={booking.provider.providerProfile?.isVerified} compact />}
            </div>
            {booking.notes && (
              <div>
                <strong>Notes:</strong> {booking.notes}
              </div>
            )}
            {booking.paymentReference && (
              <div>
                <strong>Payment Ref:</strong> <span className="font-mono">{booking.paymentReference}</span>
                              <strong>{t('paymentReference')}:</strong> <span className="font-mono">{booking.paymentReference}</span>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
          {isCustomerOwner && booking.paymentStatus === 'unpaid' && booking.status !== 'Cancelled' && (
            <button
              onClick={handleWalletPay}
              disabled={paying}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              <Wallet className="w-4 h-4" />
              {paying ? 'Processing...' : `Pay PKR ${booking.amount.toLocaleString()} from Sahulat Wallet`}
                          {paying ? t('paymentProcessing') : `PKR ${booking.amount.toLocaleString()} · ${t('payFromWallet')}`}
                      {isCustomerOwner && booking.paymentStatus === 'processing' && (
                        <span className="text-xs font-semibold text-amber-700">{t('paymentProcessingLabel')}</span>
                      )}
            </button>
          )}

          {isCustomerOwner && booking.paymentStatus === 'paid' && (
            <button
              onClick={handleWalletPay}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold cursor-pointer"
              title="Tests backend idempotency key replay protection"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Test Idempotent Retry
            </button>
          )}

          {isCustomerOwner && ['Requested', 'Accepted'].includes(booking.status) && (
            <button
              onClick={() => handleStatusChange('Cancelled')}
              className="px-4 py-2.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold cursor-pointer"
            >
              Cancel Booking
                          {t('cancelBooking')}
            </button>
          )}

          {(isAssignedProvider || canProviderAcceptOpen) && nextProviderAction && (
            <button
              onClick={() => handleStatusChange(nextProviderAction.next)}
              className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
            >
              {nextProviderAction.label}
            </button>
          )}

          <Link
            to={`/bookings/${booking._id}/receipt`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold"
          >
            <Receipt className="w-4 h-4" /> View Receipt &amp; QR Code
                      <Receipt className="w-4 h-4" /> {t('viewReceiptQr')}
          </Link>
        </div>
      </div>

      {/* Review & Rating Form (Stretch Goal) */}
      {isCustomerOwner && booking.status === 'Completed' && booking.provider && !booking.reviewSubmitted && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="font-bold text-slate-900 text-base mb-1 flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-500 fill-amber-400" /> Rate Your Experience
                      <Star className="w-4 h-4 text-amber-500 fill-amber-400" /> {t('rateExperience')}
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Help households choose reliable providers. Your rating aggregates onto {booking.provider.name}&apos;s profile.
                      {t('reviewPrompt')} {booking.provider.name}
          </p>
          <form onSubmit={handleSubmitReview} className="space-y-3">
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setRating(num)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                    rating === num
                      ? 'bg-amber-400 text-slate-950 border-amber-500'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {num} ★
                </button>
              ))}
            </div>
            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share feedback on punctuality and service quality..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              disabled={submittingReview}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
                          {submittingReview ? t('submittingReview') : t('submitReview')}
            </button>
          </form>
        </div>
      )}

      {/* Immutable Status History */}
      <BookingTimeline history={booking.statusHistory} />
    </div>
  );
}
