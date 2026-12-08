import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { QrCode, Search, MapPin, Calendar } from 'lucide-react';
import api from '../api/axios';
import StatusBadge from '../components/StatusBadge';
import VerifiedBadge from '../components/VerifiedBadge';
import BookingTimeline from '../components/BookingTimeline';
import { useLanguage } from '../context/LanguageContext';

export default function PublicTrackingPage() {
  const { trackingNumber: paramTn } = useParams();
  const navigate = useNavigate();
  const { t, isUrdu } = useLanguage();
  const [inputTn, setInputTn] = useState(paramTn || 'SH-2026-0001');
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchTracking = async (tn) => {
    const clean = (tn || '').trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/bookings/track/${encodeURIComponent(clean)}`);
      setTracking(data.tracking);
    } catch (err) {
      setTracking(null);
      setError(err.response?.data?.message || 'Tracking number not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramTn) {
      setInputTn(paramTn);
      fetchTracking(paramTn);
    }
  }, [paramTn]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const clean = inputTn.trim().toUpperCase();
    if (!clean) return;
    navigate(`/track/${encodeURIComponent(clean)}`);
    fetchTracking(clean);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-6">
        <div className="flex items-center gap-2.5 mb-2">
          <QrCode className="w-5 h-5 text-emerald-600" />
          <h1 className="text-xl font-extrabold text-slate-900">{t('trackingTitle')}</h1>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          {t('trackingDescription')}
        </p>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute inset-s-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={inputTn}
              onChange={(e) => setInputTn(e.target.value)}
              placeholder={t('trackingPlaceholder')}
              className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono uppercase"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
          >
            {t('trackAction')}
          </button>
        </form>
      </div>

      {loading && <div className="text-center text-sm text-slate-500 py-8">{t('trackingLoading')}</div>}
      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-sm text-rose-700">{error}</div>
      )}

      {tracking && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <div className="text-xs font-mono text-slate-400">{tracking.trackingNumber}</div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  {isUrdu && tracking.serviceTitleUrdu ? tracking.serviceTitleUrdu : tracking.serviceTitle}
                </h2>
                <span className="text-xs text-emerald-700 font-semibold">{tracking.category}</span>
              </div>
              <StatusBadge status={tracking.status} />
            </div>

            <div className="grid sm:grid-cols-3 gap-3 pt-4 border-t border-slate-100 text-xs text-slate-600">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-slate-400" />
                <span>{t('area')}: <strong>{tracking.area}</strong></span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span>{tracking.scheduledDate} · {tracking.scheduledSlot}</span>
              </div>
              <div className="flex items-center gap-2">
                <span>{t('providerLabel')}: <strong>{tracking.provider?.name || t('assigning')}</strong></span>
                {tracking.provider && <VerifiedBadge isVerified={tracking.provider.isVerified} compact />}
              </div>
            </div>
          </div>

          <BookingTimeline history={tracking.statusHistory} />
        </div>
      )}
    </div>
  );
}
