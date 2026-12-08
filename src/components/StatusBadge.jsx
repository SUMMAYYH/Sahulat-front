import { useLanguage } from '../context/LanguageContext';

const STATUS_STYLES = {
  Requested: 'bg-amber-50 text-amber-800 border-amber-200',
  Accepted: 'bg-sky-50 text-sky-800 border-sky-200',
  'On the way': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  'In Progress': 'bg-purple-50 text-purple-800 border-purple-200',
  Completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-800 border-rose-200'
};

export default function StatusBadge({ status }) {
  const { t } = useLanguage();
  const statusLabels = {
    Requested: 'statusRequested',
    Accepted: 'statusAccepted',
    'On the way': 'statusOnTheWay',
    'In Progress': 'statusInProgress',
    Completed: 'statusCompleted',
    Cancelled: 'statusCancelled'
  };
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style}`}>
      {t(statusLabels[status] || status)}
    </span>
  );
}
