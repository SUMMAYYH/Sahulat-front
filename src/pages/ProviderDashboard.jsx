import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Upload, ShieldAlert, CheckCircle2, Calendar, Eye, FileText } from 'lucide-react';
import api, { downloadProviderDocument } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import StatusBadge from '../components/StatusBadge';
import VerifiedBadge from '../components/VerifiedBadge';

const ALL_CATEGORIES = ['Home Services', 'Health Appointments', 'Bills & Utilities', 'Tutoring'];
const ALL_AREAS = ['Gulshan-e-Iqbal', 'DHA Phase 6', 'Clifton', 'Bahadurabad', 'PECHS', 'Nazimabad'];
const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const ALL_SLOTS = ['09:00-11:00', '11:00-13:00', '14:00-16:00', '16:00-18:00', '18:00-20:00'];

const NEXT_STATUS_ACTION = {
  Requested: { next: 'Accepted', label: 'acceptJob', color: 'bg-sky-600 hover:bg-sky-700' },
  Accepted: { next: 'On the way', label: 'markOnTheWay', color: 'bg-indigo-600 hover:bg-indigo-700' },
  'On the way': { next: 'In Progress', label: 'startWork', color: 'bg-purple-600 hover:bg-purple-700' },
  'In Progress': { next: 'Completed', label: 'markCompleted', color: 'bg-emerald-600 hover:bg-emerald-700' }
};

export default function ProviderDashboard() {
  const { user, refreshMe } = useAuth();
  const { t } = useLanguage();
  const [bookings, setBookings] = useState([]);
  const [tab, setTab] = useState('jobs');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Onboarding form state
  const [cnicNumber, setCnicNumber] = useState(user?.providerProfile?.cnicNumber || '');
  const [experienceYears, setExperienceYears] = useState(user?.providerProfile?.experienceYears || 2);
  const [bio, setBio] = useState(user?.providerProfile?.bio || '');
  const [selectedCats, setSelectedCats] = useState(user?.providerProfile?.categories || ['Home Services']);
  const [selectedAreas, setSelectedAreas] = useState(
    user?.providerProfile?.serviceAreas || [user?.area || 'Gulshan-e-Iqbal']
  );
  const [files, setFiles] = useState([]);
  const [submittingApp, setSubmittingApp] = useState(false);

  // Availability Calendar state
  const [availDays, setAvailDays] = useState(
    user?.providerProfile?.availability?.days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  );
  const [availSlots, setAvailSlots] = useState(
    user?.providerProfile?.availability?.slots || ['09:00-11:00', '11:00-13:00', '14:00-16:00', '16:00-18:00']
  );
  const [blockedDatesText, setBlockedDatesText] = useState(
    (user?.providerProfile?.availability?.blockedDates || []).join(', ')
  );

  const loadBookings = useCallback(async () => {
    try {
      const { data } = await api.get('/bookings');
      setBookings(data.bookings || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  useEffect(() => {
    const refreshHandler = () => {
      loadBookings();
      refreshMe();
    };
    window.addEventListener('sahulat:booking-event', refreshHandler);
    window.addEventListener('sahulat:provider-verified', refreshHandler);
    return () => {
      window.removeEventListener('sahulat:booking-event', refreshHandler);
      window.removeEventListener('sahulat:provider-verified', refreshHandler);
    };
  }, [loadBookings, refreshMe]);

  const profile = user?.providerProfile || {};
  const isVerified = Boolean(profile.isVerified);

  const toggleItem = (list, setList, value) => {
    setList(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    setSubmittingApp(true);
    try {
      const formData = new FormData();
      formData.append('cnicNumber', cnicNumber);
      formData.append('experienceYears', String(experienceYears));
      formData.append('bio', bio);
      formData.append('categories', selectedCats.join(','));
      formData.append('serviceAreas', selectedAreas.join(','));
      Array.from(files).forEach((file) => formData.append('documents', file));

      const { data } = await api.post('/providers/apply', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setMsg(data.message);
      await refreshMe();
    } catch (error) {
      setErr(error.response?.data?.message || 'Document upload failed.');
    } finally {
      setSubmittingApp(false);
    }
  };

  const handleSaveAvailability = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const blockedDates = blockedDatesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const { data } = await api.put('/providers/availability', {
        days: availDays,
        slots: availSlots,
        blockedDates
      });
      setMsg(data.message);
      await refreshMe();
    } catch (error) {
      setErr(error.response?.data?.message || 'Failed to update availability.');
    }
  };

  const handleAdvanceStatus = async (bookingId, nextStatus) => {
    setMsg('');
    setErr('');
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status: nextStatus });
      setMsg(`Booking updated to "${nextStatus}".`);
      loadBookings();
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not update booking status.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Status Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase text-emerald-700">{t('providerWorkspace')}</span>
            <VerifiedBadge isVerified={isVerified} />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">{user?.name}</h1>
          <p className="text-xs text-slate-500 mt-1">
            {t('verificationStatus')}:{' '}
            <strong className="uppercase">{profile.verificationStatus || 'unsubmitted'}</strong> · Rating:{' '}
            <strong>★ {profile.averageRating || 0}</strong> ({profile.totalReviews || 0} {t('reviews')}) · {t('wallet')}:{' '}
            <strong>PKR {Number(user?.walletBalance || 0).toLocaleString()}</strong>
          </p>
          {profile.verificationStatus === 'rejected' && profile.rejectionReason && (
            <p className="text-xs text-rose-600 font-semibold mt-1">
              Rejection reason: {profile.rejectionReason}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'jobs', label: `${t('jobs')} (${bookings.length})` },
            { id: 'onboarding', label: t('verificationDocs') },
            { id: 'calendar', label: t('availabilityCalendar') }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                tab === t.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {!isVerified && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-900">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <strong>{t('adminVerificationRequired')}:</strong> {t('verificationRequiredDetail')}{' '}
            <button onClick={() => setTab('onboarding')} className="underline font-bold cursor-pointer">
              {t('verificationDocs')}
            </button>{' '}
            tab and an Admin approves your profile.
          </div>
        </div>
      )}

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}
      {err && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
          {err}
        </div>
      )}

      {/* TAB 1: LIVE JOBS */}
      {tab === 'jobs' && (
        <div className="space-y-4">
          {bookings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              {isVerified
                ? `${t('noJobs')} ${t('liveUpdates')}`
                : t('completeVerification')}
            </div>
          ) : (
            bookings.map((b) => {
              const action = NEXT_STATUS_ACTION[b.status];
              return (
                <div
                  key={b._id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                        {b.trackingNumber}
                      </span>
                      <StatusBadge status={b.status} />
                      {!b.provider && (
                        <span className="text-[11px] font-bold bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full">
                          Open Queue
                        </span>
                      )}
                    </div>
                    <h2 className="font-bold text-slate-900">{b.serviceSnapshot?.title}</h2>
                    <p className="text-xs text-slate-600">
                      {t('customerLabel')}: <strong>{b.customer?.name}</strong> ({b.customer?.phone || 'N/A'}) · {t('area')}: <strong>{b.area}</strong> · {t('fullAddress')}: {b.address}
                    </p>
                    <p className="text-xs text-slate-500">
                      {t('schedule')}: {b.scheduledDate} ({b.scheduledSlot}) · {t('payoutRate')}: PKR{' '}
                      {Number(b.amount).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {action && isVerified && (
                      <button
                        onClick={() => handleAdvanceStatus(b._id, action.next)}
                        className={`px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer ${action.color}`}
                      >
                        {t(action.label)}
                      </button>
                    )}
                    {['Requested', 'Accepted'].includes(b.status) && b.provider && isVerified && (
                      <button
                        onClick={() => handleAdvanceStatus(b._id, 'Cancelled')}
                        className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold cursor-pointer"
                      >
                        {t('cancel')}
                      </button>
                    )}
                    <Link
                      to={`/bookings/${b._id}`}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700"
                    >
                      <Eye className="w-3.5 h-3.5" /> Details
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: ONBOARDING & MULTER DOCUMENTS */}
      {tab === 'onboarding' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-lg font-extrabold text-slate-900 mb-1">{t('providerDocumentVerification')}</h2>
          <p className="text-xs text-slate-500 mb-5">
            {t('uploadDocumentsDescription')}
          </p>

          <form onSubmit={handleApplySubmit} className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t('cnicNumber')}</label>
                <input
                  type="text"
                  required
                  value={cnicNumber}
                  onChange={(e) => setCnicNumber(e.target.value)}
                  placeholder="42201-1234567-1"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t('yearsExperience')}</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">{t('serviceCategories')}</label>
              <div className="flex flex-wrap gap-2">
                {ALL_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleItem(selectedCats, setSelectedCats, cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      selectedCats.includes(cat)
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">{t('serviceAreas')}</label>
              <div className="flex flex-wrap gap-2">
                {ALL_AREAS.map((area) => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => toggleItem(selectedAreas, setSelectedAreas, area)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      selectedAreas.includes(area)
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {area}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t('bioSpecialties')}</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                placeholder="Describe your training, tools, and certifications..."
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">{t('uploadVerificationDocuments')} · 5 files</label>
              <label className="flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 rounded-xl p-5 hover:border-emerald-500 cursor-pointer bg-slate-50">
                <Upload className="w-5 h-5 text-emerald-600" />
                <span className="text-xs font-semibold text-slate-700">
                  {files.length > 0
                    ? `${files.length} file(s) selected: ${Array.from(files).map((f) => f.name).join(', ')}`
                    : t('selectDocuments')}
                </span>
                <input
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  onChange={(e) => setFiles(e.target.files)}
                  className="sr-only"
                />
              </label>
            </div>

            {profile.documents?.length > 0 && (
              <div className="pt-2">
                <div className="text-xs font-bold text-slate-700 mb-2">{t('previouslyUploaded')}</div>
                <div className="flex flex-wrap gap-2">
                  {profile.documents.map((doc) => (
                    <button
                      key={doc._id || doc.url}
                      type="button"
                      onClick={() => downloadProviderDocument(user._id, doc._id, doc.originalName || doc.label)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-emerald-600" />
                      {doc.label} ({doc.storageType})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submittingApp}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
            >
              {submittingApp ? t('uploadingDocuments') : t('submitVerification')}
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: AVAILABILITY CALENDAR */}
      {tab === 'calendar' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-1">
            <Calendar className="w-5 h-5 text-emerald-600" />
            <h2 className="text-lg font-extrabold text-slate-900">{t('availabilityCalendar')}</h2>
          </div>
          <p className="text-xs text-slate-500 mb-5">
            Set your active working days, time slots, and blocked dates. Slot conflicts are automatically prevented at booking time.
          </p>

          <form onSubmit={handleSaveAvailability} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">{t('workingDays')}</label>
              <div className="flex flex-wrap gap-2">
                {ALL_DAYS.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleItem(availDays, setAvailDays, day)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      availDays.includes(day)
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">{t('activeTimeSlots')}</label>
              <div className="flex flex-wrap gap-2">
                {ALL_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => toggleItem(availSlots, setAvailSlots, slot)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      availSlots.includes(slot)
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('blockedDates')}
              </label>
              <input
                type="text"
                value={blockedDatesText}
                onChange={(e) => setBlockedDatesText(e.target.value)}
                placeholder="2026-12-12, 2026-12-25"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
            >
              {t('saveAvailability')}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
