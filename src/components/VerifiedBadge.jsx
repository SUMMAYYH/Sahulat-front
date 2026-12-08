import { ShieldCheck } from 'lucide-react';

export default function VerifiedBadge({ isVerified, compact = false }) {
  if (!isVerified) return null;
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200"
      title="Admin-verified CNIC & credentials"
    >
      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
      {compact ? 'Verified' : 'Sahulat Verified'}
    </span>
  );
}
