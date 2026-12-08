import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, ArrowLeft, ExternalLink } from 'lucide-react';
import api from '../api/axios';
import VerifiedBadge from '../components/VerifiedBadge';
import { useLanguage } from '../context/LanguageContext';
import StatusBadge from '../components/StatusBadge';

export default function ReceiptPage() {
  const { id } = useParams();
  const { t, isUrdu } = useLanguage();
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/bookings/${id}/receipt`)
      .then(({ data }) => setReceipt(data.receipt))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load receipt.'));
  }, [id]);

  if (error) {
    return <div className="max-w-2xl mx-auto px-4 py-12 text-center text-sm text-rose-600">{error}</div>;
  }

  if (!receipt) {
    return <div className="max-w-2xl mx-auto px-4 py-12 text-center text-sm text-slate-500">{t('bookingFormLoading')}</div>;
  }

  const publicUrl = `${window.location.origin}/track/${receipt.trackingNumber}`;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-4 no-print">
        <Link to={`/bookings/${id}`} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900">
          <ArrowLeft className="w-4 h-4" /> {t('backToBooking')}
        </Link>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
        >
          <Printer className="w-4 h-4" /> {t('printReceipt')}
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between border-b border-slate-200 pb-5">
          <div>
            <div className="text-xl font-extrabold text-emerald-700">SAHULAT</div>
            <div className="text-xs text-slate-500">{t('officialReceipt')}</div>
          </div>
          <div className="text-end">
            <div className="font-mono text-sm font-extrabold text-slate-900">{receipt.trackingNumber}</div>
            <div className="text-xs text-slate-500">
              {new Date(receipt.createdAt).toLocaleDateString('en-PK', { dateStyle: 'medium' })}
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <div className="text-slate-400 font-bold uppercase">{t('customer')}</div>
            <div className="font-bold text-slate-900">{receipt.customer?.name}</div>
            <div className="text-slate-600">{receipt.customer?.phone || receipt.customer?.email}</div>
            <div className="text-slate-600">
              {receipt.area} — {receipt.address}
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-slate-400 font-bold uppercase">{t('serviceProvider')}</div>
            <div className="flex items-center gap-1.5 font-bold text-slate-900">
              {receipt.provider?.name || t('pendingAssignment')}
              {receipt.provider && <VerifiedBadge isVerified={receipt.provider.providerProfile?.isVerified} compact />}
            </div>
            <div className="text-slate-600">
              {t('scheduled')}: {receipt.scheduledDate} ({receipt.scheduledSlot})
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              {t('bookingStatus')}: <StatusBadge status={receipt.status} />
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-600">
              {isUrdu && receipt.service?.titleUrdu ? receipt.service.titleUrdu : receipt.service?.title} ({receipt.service?.category})
            </span>
            <span className="font-bold text-slate-900">PKR {Number(receipt.amount).toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span>{t('platformCommission')}</span>
            <span>PKR {Number(receipt.platformFee).toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span>{t('providerShare')}</span>
            <span>PKR {Number(receipt.providerPayout).toLocaleString()}</span>
          </div>
          <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-extrabold text-slate-900">
            <span>
              {t('totalAmount')} (
              {t(
                receipt.paymentStatus === 'paid'
                  ? 'paid'
                  : receipt.paymentStatus === 'processing'
                  ? 'paymentProcessingLabel'
                  : 'unpaid'
              )}
              )
            </span>
            <span className="text-emerald-700">PKR {Number(receipt.amount).toLocaleString()}</span>
          </div>
          {receipt.paymentReference && (
            <div className="text-[11px] text-slate-500 pt-1">
              {t('walletReference')}: <span className="font-mono">{receipt.paymentReference}</span>
            </div>
          )}
        </div>

        {/* QR Code Stretch Goal */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-dashed border-slate-300">
          <div className="space-y-1">
            <div className="text-xs font-bold text-slate-900">{t('scanToTrack')}</div>
            <p className="text-[11px] text-slate-500 max-w-xs">
              {t('publicTrackingPrivacy')}
            </p>
            <Link
              to={receipt.publicTrackingPath}
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline no-print"
            >
              {t('openTrackingPage')} <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
          <div className="p-2.5 bg-white border border-slate-200 rounded-xl">
            <QRCodeSVG value={publicUrl} size={96} level="M" />
          </div>
        </div>
      </div>
    </div>
  );
}
