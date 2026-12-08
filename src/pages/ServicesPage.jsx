import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, MapPin, Clock, Star } from 'lucide-react';
import api from '../api/axios';
import VerifiedBadge from '../components/VerifiedBadge';
import { useLanguage } from '../context/LanguageContext';

const CATEGORIES = [
  { value: 'All', label: 'all' },
  { value: 'Home Services', label: 'categoryHome' },
  { value: 'Health Appointments', label: 'categoryHealth' },
  { value: 'Bills & Utilities', label: 'categoryBills' },
  { value: 'Tutoring', label: 'categoryTutoring' }
];
const AREAS = ['All', 'Gulshan-e-Iqbal', 'DHA Phase 6', 'Clifton', 'Bahadurabad', 'PECHS', 'Nazimabad'];

export default function ServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const category = searchParams.get('category') || 'All';
  const [area, setArea] = useState('All');
  const { isUrdu, t } = useLanguage();

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/services', { params: { category, area, search } })
      .then(({ data }) => {
        if (active) setServices(data.services || []);
      })
      .catch(() => {
        if (active) setServices([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, area, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('marketplaceTitle')}</h1>
          <p className="text-sm text-slate-500 mt-1">{t('marketplaceDescription')}</p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute inset-s-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchServices')}
              className="ps-9 pe-3 py-2 rounded-xl border border-slate-300 bg-white text-sm w-56 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <select
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
          >
            {AREAS.map((a) => (
              <option key={a} value={a}>
                {a === 'All' ? t('allAreas') : a}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2 mb-7">
        {CATEGORIES.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => setSearchParams(value === 'All' ? {} : { category: value })}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              category === value
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {t(label)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : services.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          {t('noServices')}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {services.map((svc) => (
            <div
              key={svc._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between hover:shadow-md transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                    {t(
                      {
                        'Home Services': 'categoryHome',
                        'Health Appointments': 'categoryHealth',
                        'Bills & Utilities': 'categoryBills',
                        Tutoring: 'categoryTutoring'
                      }[svc.category] || svc.category
                    )}
                  </span>
                  <span className="text-xs font-medium text-slate-500 inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {svc.durationMinutes} {t('minutes')}
                  </span>
                </div>

                <h2 className="font-bold text-slate-900 text-base">
                  {isUrdu && svc.titleUrdu ? svc.titleUrdu : svc.title}
                </h2>
                {svc.titleUrdu && !isUrdu && (
                  <p className="text-xs text-slate-500 font-urdu mt-0.5">{svc.titleUrdu}</p>
                )}

                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  {isUrdu && svc.descriptionUrdu ? svc.descriptionUrdu : svc.description}
                </p>

                {svc.provider && (
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-slate-800">{svc.provider.name}</div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <VerifiedBadge isVerified={svc.provider.providerProfile?.isVerified} compact />
                        {svc.provider.providerProfile?.averageRating > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {svc.provider.providerProfile.averageRating} ({svc.provider.providerProfile.totalReviews})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="mt-3 flex items-center gap-1 text-[11px] text-slate-500">
                  <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">{(svc.areas || []).join(', ')}</span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-400 block">{t('fixedRate')}</span>
                  <span className="text-lg font-extrabold text-slate-900">
                    PKR {Number(svc.basePrice).toLocaleString()}
                  </span>
                </div>
                <Link
                  to={`/book/${svc._id}`}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                >
                  {t('bookNow')}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
