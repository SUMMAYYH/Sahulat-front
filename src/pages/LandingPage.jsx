import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Zap,
  Wallet,
  QrCode,
  Wrench,
  Stethoscope,
  Receipt,
  GraduationCap,
  ArrowRight,
  Star
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const CATEGORIES = [
  {
    name: 'Home Services',
    urdu: 'گھریلو خدمات',
    desc: 'AC service, electrical UPS wiring, plumbing & pump repair.',
    icon: Wrench,
    color: 'bg-emerald-50 text-emerald-700'
  },
  {
    name: 'Health Appointments',
    urdu: 'صحت اور ڈاکٹر وزٹ',
    desc: 'PMDC doctor home visits, vitals checkup & home lab draws.',
    icon: Stethoscope,
    color: 'bg-sky-50 text-sky-700'
  },
  {
    name: 'Bills & Utilities',
    urdu: 'بل اور یوٹیلیٹیز',
    desc: 'Meter load audits, solar net-metering & utility support.',
    icon: Receipt,
    color: 'bg-amber-50 text-amber-700'
  },
  {
    name: 'Tutoring',
    urdu: 'ہوم ٹیوشن',
    desc: 'Verified STEM tutors for Matric, O/A-Levels & coding.',
    icon: GraduationCap,
    color: 'bg-purple-50 text-purple-700'
  }
];

export default function LandingPage() {
  const { t, isUrdu } = useLanguage();

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-semibold mb-5">
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              Saylani FemHack 2026 · Pakistani Household Super App
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              {t('heroTitle')}
            </h1>
            <p className="mt-4 text-slate-300 text-base sm:text-lg leading-relaxed max-w-xl">
              {t('heroSub')}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/services"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition shadow-lg shadow-emerald-950/50"
              >
                {t('browseServices')}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/track"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/15 transition"
              >
                <QrCode className="w-4 h-4" />
                {t('track')}
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-5">
              <Zap className="w-7 h-7 text-emerald-300 mb-3" />
              <div className="font-bold text-base">Live Socket.IO</div>
              <p className="text-xs text-slate-300 mt-1">
                Instant provider job alerts &amp; real-time status updates without refreshing.
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-5">
              <Wallet className="w-7 h-7 text-amber-300 mb-3" />
              <div className="font-bold text-base">Idempotent Wallet</div>
              <p className="text-xs text-slate-300 mt-1">
                Pay in PKR from Sahulat Wallet with zero double-charge on retry.
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-5">
              <ShieldCheck className="w-7 h-7 text-sky-300 mb-3" />
              <div className="font-bold text-base">CNIC Verified Pros</div>
              <p className="text-xs text-slate-300 mt-1">
                Multer document onboarding &amp; admin approval before accepting jobs.
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-5">
              <Star className="w-7 h-7 text-rose-300 mb-3" />
              <div className="font-bold text-base">QR Receipts &amp; Reviews</div>
              <p className="text-xs text-slate-300 mt-1">
                Every booking gets SH-2026 tracking, QR receipt &amp; verified ratings.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Everyday Service Categories</h2>
            <p className="text-sm text-slate-500 mt-1">
              Available across Gulshan-e-Iqbal, DHA Phase 6, Clifton, Bahadurabad, PECHS &amp; Nazimabad
            </p>
          </div>
          <Link to="/services" className="text-sm font-semibold text-emerald-700 hover:underline">
            View all →
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.name}
                to={`/services?category=${encodeURIComponent(cat.name)}`}
                className="group bg-white rounded-2xl border border-slate-200 p-5 hover:border-emerald-300 hover:shadow-md transition"
              >
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${cat.color} mb-4`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 group-hover:text-emerald-700">
                  {isUrdu ? cat.urdu : cat.name}
                </h3>
                <div className="text-xs text-emerald-700 font-urdu mt-0.5">{cat.urdu}</div>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{cat.desc}</p>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
