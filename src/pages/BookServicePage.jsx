import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Calendar, Clock, AlertCircle, Star } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import VerifiedBadge from '../components/VerifiedBadge';

const ALL_SLOTS = ['09:00-11:00', '11:00-13:00', '14:00-16:00', '16:00-18:00', '18:00-20:00'];

export default function BookServicePage() {
  const { serviceId } = useParams();
  const { user } = useAuth();
  const { t, isUrdu } = useLanguage();
  const navigate = useNavigate();

  const [service, setService] = useState(null);
  const [providers, setProviders] = useState([]);
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { isSubmitting, errors }
  } = useForm({
    defaultValues: {
      providerId: '',
      area: user?.area || 'Gulshan-e-Iqbal',
      address: user?.address || '',
      scheduledDate: tomorrow,
      scheduledSlot: '11:00-13:00',
      notes: ''
    }
  });

  const watchedProviderId = watch('providerId');
  const watchedDate = watch('scheduledDate');

  useEffect(() => {
    let active = true;
    Promise.all([api.get(`/services/${serviceId}`), api.get('/providers')])
      .then(([svcRes, provRes]) => {
        if (!active) return;
        const svc = svcRes.data.service;
        setService(svc);
        const eligible = (provRes.data.providers || []).filter((p) =>
          (p.providerProfile?.categories || []).includes(svc.category)
        );
        setProviders(eligible);
        if (svc.provider?._id) {
          setValue('providerId', svc.provider._id);
        }
        if (svc.areas?.length && !svc.areas.includes(user?.area)) {
          setValue('area', svc.areas[0]);
        }
      })
      .catch(() => {
        if (active) setError('Could not load service details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [serviceId, setValue, user?.area]);

  // Fetch provider availability calendar & booked slots to prevent slot conflicts
  useEffect(() => {
    if (!watchedProviderId || !watchedDate) {
      setAvailability(null);
      return;
    }
    api
      .get(`/providers/${watchedProviderId}/availability`, { params: { date: watchedDate } })
      .then(({ data }) => {
        setAvailability(data);
        if (data.availableSlots?.length && !data.availableSlots.includes(watch('scheduledSlot'))) {
          setValue('scheduledSlot', data.availableSlots[0]);
        }
      })
      .catch(() => setAvailability(null));
  }, [watchedProviderId, watchedDate, setValue, watch]);

  const onSubmit = async (values) => {
    setError('');
    try {
      const { data } = await api.post('/bookings', {
        serviceId,
        providerId: values.providerId || null,
        area: values.area,
        address: values.address,
        scheduledDate: values.scheduledDate,
        scheduledSlot: values.scheduledSlot,
        notes: values.notes
      });
      navigate(`/bookings/${data.booking._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Booking creation failed.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center text-sm text-slate-500">
        {t('bookingFormLoading')}
      </div>
    );
  }

  if (!service) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center text-sm text-rose-600">
        {t('serviceNotFound')} <Link to="/services" className="underline">{t('backToServices')}</Link>
      </div>
    );
  }

  if (user && user.role !== 'customer') {
    return (
      <div className="max-w-xl mx-auto px-4 py-12">
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-sm text-amber-900">
          {t('signedInAs')} <strong>{t(user.role)}</strong>. {t('customerAccountRequired')}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <span className="text-xs font-bold uppercase text-emerald-700">{service.category}</span>
            <h1 className="text-xl font-extrabold text-slate-900 mt-1">
              {isUrdu && service.titleUrdu ? service.titleUrdu : service.title}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {isUrdu && service.descriptionUrdu ? service.descriptionUrdu : service.description}
            </p>
          </div>
          <div className="text-end">
            <div className="text-xs text-slate-400">{t('totalFee')}</div>
            <div className="text-2xl font-extrabold text-emerald-700">
              PKR {Number(service.basePrice).toLocaleString()}
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {t('chooseProvider')}
            </label>
            <select
              {...register('providerId')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
            >
              <option value="">{t('openQueue')} · {service.category}</option>
              {providers.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} — ★ {p.providerProfile?.averageRating || 'New'} ({p.area})
                </option>
              ))}
            </select>

            {watchedProviderId && (
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                <VerifiedBadge isVerified compact />
                {(() => {
                  const chosen = providers.find((p) => p._id === watchedProviderId);
                  if (!chosen) return null;
                  return (
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {chosen.providerProfile?.averageRating || 0} ({chosen.providerProfile?.totalReviews || 0} reviews)
                    </span>
                  );
                })()}
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {t('date')}</span>
              </label>
              <input
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                {...register('scheduledDate', { required: 'Date is required' })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {t('timeSlot')}</span>
              </label>
              <select
                {...register('scheduledSlot', { required: 'Slot is required' })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
              >
                {(availability?.allSlots?.length ? availability.allSlots : ALL_SLOTS).map((slot) => {
                  const isBooked = availability?.bookedSlots?.includes(slot);
                  const unavailableDay = availability && (availability.isDateBlocked || !availability.isDayWorking);
                  return (
                    <option key={slot} value={slot} disabled={isBooked || unavailableDay}>
                      {slot} {isBooked ? '(Booked - Conflict)' : unavailableDay ? '(Off Day)' : ''}
                    </option>
                  );
                })}
              </select>
              {availability && (availability.isDateBlocked || !availability.isDayWorking) && (
                <p className="text-xs text-rose-600 mt-1">
                  {t('providerNotWorking')}
                </p>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">{t('area')}</label>
              <select
                {...register('area', { required: true })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
              >
                {(service.areas?.length
                  ? service.areas
                  : ['Gulshan-e-Iqbal', 'DHA Phase 6', 'Clifton', 'Bahadurabad', 'PECHS', 'Nazimabad']
                ).map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">{t('fullAddress')}</label>
              <input
                type="text"
                {...register('address', { required: 'Street address is required' })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                placeholder={t('addressPlaceholder')}
              />
              {errors.address && <p className="text-xs text-rose-600 mt-1">{errors.address.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">{t('jobNotes')}</label>
            <textarea
              rows={3}
              {...register('notes')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              placeholder={t('jobNotesPlaceholder')}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? t('submittingRequest') : t('confirmBooking')}
          </button>
        </form>
      </div>
    </div>
  );
}
