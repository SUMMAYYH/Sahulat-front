import { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle,
  XCircle,
  Download,
  FileSpreadsheet,
  Search,
  BarChart3,
  FileText,
  Plus,
  Wrench,
  Trash2,
  Pencil,
  X
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import api, { API_BASE_URL, downloadProviderDocument } from '../api/axios';
import StatusBadge from '../components/StatusBadge';
import VerifiedBadge from '../components/VerifiedBadge';
import { useLanguage } from '../context/LanguageContext';

const STATUSES = ['All', 'Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'];
const CATEGORIES = ['All', 'Home Services', 'Health Appointments', 'Bills & Utilities', 'Tutoring'];
const AREAS = ['All', 'Gulshan-e-Iqbal', 'DHA Phase 6', 'Clifton', 'Bahadurabad', 'PECHS', 'Nazimabad'];
const STATUS_KEYS = {
  All: 'all',
  Requested: 'statusRequested',
  Accepted: 'statusAccepted',
  'On the way': 'statusOnTheWay',
  'In Progress': 'statusInProgress',
  Completed: 'statusCompleted',
  Cancelled: 'statusCancelled'
};
const CATEGORY_KEYS = {
  All: 'all',
  'Home Services': 'categoryHome',
  'Health Appointments': 'categoryHealth',
  'Bills & Utilities': 'categoryBills',
  Tutoring: 'categoryTutoring'
};
const SERVICE_AREAS = ['Gulshan-e-Iqbal', 'DHA Phase 6', 'Clifton', 'Bahadurabad', 'PECHS', 'Nazimabad'];
const EMPTY_SERVICE_FORM = {
  title: '',
  titleUrdu: '',
  category: 'Home Services',
  description: '',
  descriptionUrdu: '',
  basePrice: '',
  durationMinutes: 60,
  areas: ['Gulshan-e-Iqbal']
};

export default function AdminDashboard() {
  const { t } = useLanguage();
  const serviceFormRef = useRef(null);
  const [overview, setOverview] = useState(null);
  const [providers, setProviders] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [tab, setTab] = useState('analytics');
  const [msg, setMsg] = useState('');
  const [serviceError, setServiceError] = useState('');
  const [savingService, setSavingService] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [serviceForm, setServiceForm] = useState(() => ({ ...EMPTY_SERVICE_FORM, areas: [...EMPTY_SERVICE_FORM.areas] }));

  // Booking search & filters
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [category, setCategory] = useState('All');
  const [area, setArea] = useState('All');
  const [paymentStatus, setPaymentStatus] = useState('All');

  const loadOverviewAndProviders = useCallback(async () => {
    try {
      const [ovRes, provRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/providers')
      ]);
      setOverview(ovRes.data);
      setProviders(provRes.data.providers || []);
    } catch {
      // ignore
    }
  }, []);

  const loadBookings = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/bookings', {
        params: {
          status,
          category,
          area,
          paymentStatus,
          nameSearch: search
        }
      });
      setBookings(data.bookings || []);
    } catch {
      // ignore
    }
  }, [status, category, area, paymentStatus, search]);

  const loadServices = useCallback(async () => {
    try {
      const { data } = await api.get('/services');
      setServices(data.services || []);
      setServiceError('');
    } catch (error) {
      setServiceError(error.response?.data?.message || t('serviceActionFailed'));
    }
  }, [t]);

  useEffect(() => {
    loadOverviewAndProviders();
  }, [loadOverviewAndProviders]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  useEffect(() => {
    const refresh = () => {
      loadOverviewAndProviders();
      loadBookings();
    };
    window.addEventListener('sahulat:booking-event', refresh);
    window.addEventListener('sahulat:provider-applied', refresh);
    return () => {
      window.removeEventListener('sahulat:booking-event', refresh);
      window.removeEventListener('sahulat:provider-applied', refresh);
    };
  }, [loadOverviewAndProviders, loadBookings]);

  const handleVerifyAction = async (providerId, action) => {
    let rejectionReason = '';
    if (action === 'reject') {
      rejectionReason = window.prompt('Enter rejection reason for provider:', 'Unclear CNIC scan') || '';
    }
    try {
      const { data } = await api.patch(`/admin/providers/${providerId}/verify`, {
        action,
        rejectionReason
      });
      setMsg(data.message);
      loadOverviewAndProviders();
    } catch (err) {
      setMsg(err.response?.data?.message || 'Action failed.');
    }
  };

  const resetServiceForm = () => {
    setEditingServiceId(null);
    setServiceForm({ ...EMPTY_SERVICE_FORM, areas: [...EMPTY_SERVICE_FORM.areas] });
  };

  const handleSaveService = async (event) => {
    event.preventDefault();
    setServiceError('');
    setMsg('');
    setSavingService(true);
    try {
      const payload = {
        ...serviceForm,
        basePrice: Number(serviceForm.basePrice),
        durationMinutes: Number(serviceForm.durationMinutes)
      };
      if (editingServiceId) {
        await api.patch(`/services/${editingServiceId}`, payload);
        setMsg(t('serviceUpdated'));
      } else {
        await api.post('/services', payload);
        setMsg(t('serviceCreated'));
      }
      resetServiceForm();
      await loadServices();
    } catch (error) {
      setServiceError(error.response?.data?.message || t('serviceActionFailed'));
    } finally {
      setSavingService(false);
    }
  };

  const handleEditService = (service) => {
    setServiceError('');
    setMsg('');
    setEditingServiceId(service._id);
    setServiceForm({
      title: service.title || '',
      titleUrdu: service.titleUrdu || '',
      category: service.category,
      description: service.description || '',
      descriptionUrdu: service.descriptionUrdu || '',
      basePrice: service.basePrice,
      durationMinutes: service.durationMinutes,
      areas: [...(service.areas || [])]
    });
    window.requestAnimationFrame(() => {
      serviceFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleDeleteService = async (service) => {
    if (!window.confirm(`${t('confirmDeleteService')}\n${service.title}`)) return;
    setServiceError('');
    setMsg('');
    try {
      await api.delete(`/services/${service._id}`);
      if (editingServiceId === service._id) resetServiceForm();
      setMsg(t('serviceDeleted'));
      await loadServices();
    } catch (error) {
      setServiceError(error.response?.data?.message || t('serviceActionFailed'));
    }
  };

  const toggleServiceArea = (selectedArea) => {
    setServiceForm((current) => ({
      ...current,
      areas: current.areas.includes(selectedArea)
        ? current.areas.filter((item) => item !== selectedArea)
        : [...current.areas, selectedArea]
    }));
  };

  const handleDownloadCsv = async () => {
    const token = localStorage.getItem('sahulat_token');
    const qs = new URLSearchParams({ status, category, area, paymentStatus, search }).toString();
    const res = await fetch(`${API_BASE_URL}/admin/bookings/export.csv?${qs}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sahulat-bookings-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('Sahulat Marketplace Bookings & Revenue Report', 14, 18);
    doc.setFontSize(10);
    doc.text(
      `Generated: ${new Date().toLocaleString('en-PK')} | Paid Revenue: PKR ${(
        overview?.revenue?.paidRevenue || 0
      ).toLocaleString()}`,
      14,
      25
    );

    autoTable(doc, {
      startY: 32,
      head: [['Tracking', 'Service', 'Category', 'Area', 'Status', 'Payment', 'PKR']],
      body: bookings.map((b) => [
        b.trackingNumber,
        b.serviceSnapshot?.title || '',
        b.serviceSnapshot?.category || '',
        b.area,
        b.status,
        b.paymentStatus,
        Number(b.amount).toLocaleString()
      ]),
      styles: { fontSize: 8 }
    });

    doc.save('sahulat-bookings-report.pdf');
  };

  const renderBarChart = (title, items = [], valueKey = 'count') => {
    const maxVal = Math.max(1, ...items.map((i) => i[valueKey] || 0));
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <h3 className="font-bold text-slate-900 text-sm mb-4 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-emerald-600" /> {title}
        </h3>
        <div className="space-y-3">
          {items.map((item) => {
            const val = item[valueKey] || 0;
            const pct = Math.round((val / maxVal) * 100);
            return (
              <div key={item._id || 'unknown'}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-700">
                    {t(STATUS_KEYS[item._id] || CATEGORY_KEYS[item._id] || item._id || 'Other')}
                  </span>
                  <span className="text-slate-500">
                    {item.count} {t('bookingsSuffix')}
                    {typeof item.revenue === 'number'
                      ? ` · PKR ${item.revenue.toLocaleString()}`
                      : ''}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase text-emerald-700">{t('adminControl')}</span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">{t('operationsDashboard')}</h1>
          <p className="text-xs text-slate-500 mt-1">
            {t('monitorMarketplace')}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'analytics', label: t('analyticsRevenue') },
            { id: 'services', label: t('manageServices') },
            {
              id: 'providers',
              label: `${t('providerQueue')} (${overview?.summary?.pendingProviders || 0} ${t('pendingReview')})`
            },
            { id: 'bookings', label: `${t('allBookings')} (${bookings.length})` }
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

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
          {msg}
        </div>
      )}

      {tab === 'services' && (
        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-5 items-start">
          <form ref={serviceFormRef} onSubmit={handleSaveService} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              {editingServiceId ? <Pencil className="w-4 h-4 text-emerald-600" /> : <Wrench className="w-4 h-4 text-emerald-600" />}
              <h2 className="font-bold text-slate-900">{editingServiceId ? t('editService') : t('serviceManagement')}</h2>
            </div>
            <p className="text-xs text-slate-500">{t(editingServiceId ? 'editServiceDescription' : 'addServiceDescription')}</p>

            {serviceError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {serviceError}
              </div>
            )}

            <label className="block text-xs font-semibold text-slate-700">
              {t('serviceName')}
              <input
                required
                maxLength={120}
                value={serviceForm.title}
                onChange={(event) => setServiceForm({ ...serviceForm, title: event.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-700">
              {t('serviceNameUrdu')}
              <input
                maxLength={120}
                value={serviceForm.titleUrdu}
                onChange={(event) => setServiceForm({ ...serviceForm, titleUrdu: event.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-700">
              {t('category')}
              <select
                value={serviceForm.category}
                onChange={(event) => setServiceForm({ ...serviceForm, category: event.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              >
                {CATEGORIES.filter((item) => item !== 'All').map((item) => (
                  <option key={item} value={item}>{t(CATEGORY_KEYS[item])}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-semibold text-slate-700">
              {t('serviceDescription')}
              <textarea
                required
                maxLength={1000}
                rows={3}
                value={serviceForm.description}
                onChange={(event) => setServiceForm({ ...serviceForm, description: event.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-700">
              {t('serviceDescriptionUrdu')}
              <textarea
                maxLength={1000}
                rows={3}
                value={serviceForm.descriptionUrdu}
                onChange={(event) => setServiceForm({ ...serviceForm, descriptionUrdu: event.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-slate-700">
                {t('basePrice')}
                <input
                  required
                  type="number"
                  min={100}
                  step={1}
                  value={serviceForm.basePrice}
                  onChange={(event) => setServiceForm({ ...serviceForm, basePrice: event.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                {t('durationMinutes')}
                <input
                  required
                  type="number"
                  min={15}
                  step={15}
                  value={serviceForm.durationMinutes}
                  onChange={(event) => setServiceForm({ ...serviceForm, durationMinutes: event.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </label>
            </div>
            <fieldset>
              <legend className="text-xs font-semibold text-slate-700 mb-2">{t('availableAreas')}</legend>
              <div className="flex flex-wrap gap-2">
                {SERVICE_AREAS.map((serviceArea) => (
                  <button
                    key={serviceArea}
                    type="button"
                    aria-pressed={serviceForm.areas.includes(serviceArea)}
                    onClick={() => toggleServiceArea(serviceArea)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                      serviceForm.areas.includes(serviceArea)
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {serviceArea}
                  </button>
                ))}
              </div>
            </fieldset>
            <button
              type="submit"
              disabled={savingService || serviceForm.areas.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
            >
              {editingServiceId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {savingService
                ? t(editingServiceId ? 'savingServiceChanges' : 'creatingService')
                : t(editingServiceId ? 'saveServiceChanges' : 'addService')}
            </button>
            {editingServiceId && (
              <button
                type="button"
                onClick={resetServiceForm}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 text-slate-700 text-sm font-bold cursor-pointer"
              >
                <X className="w-4 h-4" /> {t('cancelEdit')}
              </button>
            )}
          </form>

          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="font-bold text-slate-900 mb-4">{t('serviceCatalog')} ({services.length})</h2>
            {services.length === 0 ? (
              <p className="text-sm text-slate-500">{t('noServicesCreated')}</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {services.map((service) => (
                  <article key={service._id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">{service.title}</h3>
                        {service.titleUrdu && <p className="text-xs text-slate-500 font-urdu">{service.titleUrdu}</p>}
                        <p className="text-xs text-slate-500 mt-1">
                          {t(CATEGORY_KEYS[service.category] || service.category)} · {service.durationMinutes} {t('minutes')}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-emerald-700 whitespace-nowrap">
                          PKR {Number(service.basePrice).toLocaleString()}
                        </span>
                        <button
                          type="button"
                          aria-label={`${t('editService')}: ${service.title}`}
                          title={t('editService')}
                          onClick={() => handleEditService(service)}
                          className="p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`${t('deleteService')}: ${service.title}`}
                          title={t('deleteService')}
                          onClick={() => handleDeleteService(service)}
                          className="p-2 rounded-lg text-rose-700 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 mt-2">{(service.areas || []).join(', ')}</p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* KPI Row */}
      {overview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500 font-medium">{t('paidRevenue')}</div>
            <div className="text-2xl font-extrabold text-emerald-700 mt-1">
              PKR {Number(overview.revenue?.paidRevenue || 0).toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              10% Platform Fee: PKR {Number(overview.revenue?.platformCommission || 0).toLocaleString()}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500 font-medium">{t('grossVolume')}</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">
              PKR {Number(overview.revenue?.totalGrossVolume || 0).toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Unpaid Active: PKR {Number(overview.revenue?.unpaidActiveValue || 0).toLocaleString()}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500 font-medium">{t('totalBookings')}</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">
              {overview.summary?.totalBookings || 0}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Customers: {overview.summary?.totalCustomers || 0}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500 font-medium">{t('verifiedProviders')}</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">
              {overview.summary?.verifiedProviders || 0} / {overview.summary?.totalProviders || 0}
            </div>
            <div className="text-[11px] text-amber-600 font-semibold mt-0.5">
              {t('pendingReview')}: {overview.summary?.pendingProviders || 0}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: ANALYTICS */}
      {tab === 'analytics' && overview && (
        <div className="grid lg:grid-cols-3 gap-5">
          {renderBarChart(t('bookingsByStatus'), overview.bookingsByStatus)}
          {renderBarChart(t('bookingsByCategory'), overview.bookingsByCategory)}
          {renderBarChart(t('bookingsByArea'), overview.bookingsByArea)}
        </div>
      )}

      {/* TAB 2: PROVIDER VERIFICATION */}
      {tab === 'providers' && (
        <div className="space-y-4">
          {providers.map((p) => {
            const prof = p.providerProfile || {};
            return (
              <div
                key={p._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-slate-900 text-base">{p.name}</h3>
                    <VerifiedBadge isVerified={prof.isVerified} />
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold uppercase bg-slate-100 text-slate-700">
                      {prof.verificationStatus || 'unsubmitted'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    {p.email} · {p.phone} · CNIC: <strong>{prof.cnicNumber || 'N/A'}</strong> · Experience:{' '}
                    {prof.experienceYears || 0} yrs
                  </p>
                  <p className="text-xs text-slate-500">
                    Categories: {(prof.categories || []).join(', ') || 'None'} · Areas:{' '}
                    {(prof.serviceAreas || []).join(', ') || p.area}
                  </p>
                  {prof.documents?.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {prof.documents.map((d) => (
                        <button
                          key={d._id || d.url}
                          type="button"
                          onClick={() => downloadProviderDocument(p._id, d._id, d.originalName || d.label)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5 text-emerald-600" />
                          {d.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleVerifyAction(p._id, 'verify')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <CheckCircle className="w-4 h-4" /> {t('verify')}
                  </button>
                  <button
                    onClick={() => handleVerifyAction(p._id, 'reject')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" /> {t('reject')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: SEARCH & FILTER BOOKINGS + CSV/PDF EXPORTS */}
      {tab === 'bookings' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute inset-s-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('searchBookings')}
                  className="ps-9 pe-3 py-2 rounded-xl border border-slate-300 text-xs w-60"
                />
              </div>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t('status')}: {t(STATUS_KEYS[s] || s)}
                  </option>
                ))}
              </select>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {t('category')}: {t(CATEGORY_KEYS[c] || c)}
                  </option>
                ))}
              </select>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              >
                {AREAS.map((a) => (
                  <option key={a} value={a}>
                    {t('area')}: {a === 'All' ? t('allAreas') : a}
                  </option>
                ))}
              </select>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              >
                <option value="All">{t('payment')}: {t('all')}</option>
                <option value="paid">{t('payment')}: {t('paid')}</option>
                <option value="unpaid">{t('payment')}: {t('unpaid')}</option>
              </select>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> {t('exportCsv')}
              </button>
              <button
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                <Download className="w-4 h-4" /> {t('exportPdf')}
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Tracking</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3">Area</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3 text-end">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-bold text-emerald-700">
                      <Link to={`/bookings/${b._id}`} className="hover:underline">
                        {b.trackingNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {b.serviceSnapshot?.title}
                      <div className="text-[11px] text-slate-400">{b.serviceSnapshot?.category}</div>
                    </td>
                    <td className="px-4 py-3">{b.customer?.name}</td>
                    <td className="px-4 py-3">{b.provider?.name || 'Unassigned'}</td>
                    <td className="px-4 py-3">{b.area}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="px-4 py-3 capitalize font-semibold">{b.paymentStatus}</td>
                    <td className="px-4 py-3 text-end font-bold">
                      PKR {Number(b.amount).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
