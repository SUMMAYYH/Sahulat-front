import { CheckCircle2, Clock, Lock } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { useLanguage } from '../context/LanguageContext';

export default function BookingTimeline({ history = [] }) {
  const { t } = useLanguage();
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-slate-900">{t('immutableHistory')}</h3>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
          <Lock className="w-3 h-3" /> {t('appendOnlyLog')}
        </span>
      </div>

      {history.length === 0 ? (
        <p className="text-sm text-slate-500">{t('noHistory')}</p>
      ) : (
        <ol className="relative border-s-2 border-emerald-200 ms-3 space-y-5">
          {history.map((entry, idx) => {
            const isLatest = idx === history.length - 1;
            return (
              <li key={entry._id || `${entry.status}-${idx}`} className="ms-5">
                <span
                  className={`absolute -inset-s-2.5 flex items-center justify-center w-5 h-5 rounded-full ring-4 ring-white ${
                    isLatest ? 'bg-emerald-600 text-white' : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {isLatest ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={entry.status} />
                  {entry.changedByRole && (
                    <span className="text-xs font-medium text-slate-500 capitalize">
                      {t('by')} {entry.changedBy?.name ? `${entry.changedBy.name} (${t(entry.changedByRole)})` : t(entry.changedByRole)}
                    </span>
                  )}
                  <span className="text-xs text-slate-400">
                    {new Date(entry.timestamp).toLocaleString('en-PK', {
                      dateStyle: 'medium',
                      timeStyle: 'short'
                    })}
                  </span>
                </div>
                {entry.note && <p className="mt-1 text-sm text-slate-600">{entry.note}</p>}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
