import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const AREAS = ['Gulshan-e-Iqbal', 'DHA Phase 6', 'Clifton', 'Bahadurabad', 'PECHS', 'Nazimabad'];

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    watch,
    formState: { isSubmitting, errors }
  } = useForm({
    defaultValues: {
      role: 'customer',
      area: 'Gulshan-e-Iqbal'
    }
  });

  const selectedRole = watch('role');

  const onSubmit = async (values) => {
    setError('');
    try {
      const user = await registerUser(values);
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'provider') navigate('/provider');
      else navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-10">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <UserPlus className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">{t('createSahulatAccount')}</h1>
        </div>
        <p className="text-xs text-slate-500 mb-6">
          {t('signupDescription')}
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {[
              { value: 'customer', label: 'customer' },
              { value: 'provider', label: 'provider' },
              { value: 'admin', label: 'admin' }
            ].map((opt) => (
              <label
                key={opt.value}
                className={`flex items-center justify-center py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer transition ${
                  selectedRole === opt.value
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <input type="radio" value={opt.value} {...register('role')} className="sr-only" />
                {t(opt.label)}
              </label>
            ))}
          </div>

          {selectedRole === 'admin' && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
              <label className="flex items-center gap-1.5 text-xs font-bold text-amber-900 mb-1">
                <ShieldAlert className="w-3.5 h-3.5" /> {t('adminInvite')}
              </label>
              <input
                type="text"
                {...register('inviteCode', {
                  required: 'Invite code is required for Admin sign-up'
                })}
                className="w-full px-3 py-2 rounded-lg border border-amber-300 bg-white text-sm"
                placeholder={t('invitePlaceholder')}
              />
              {errors.inviteCode && (
                <p className="text-xs text-rose-600 mt-1">{errors.inviteCode.message}</p>
              )}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t('fullName')}</label>
              <input
                type="text"
                {...register('name', { required: 'Name is required', minLength: 2 })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                placeholder={t('namePlaceholder')}
              />
              {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t('phone')}</label>
              <input
                type="text"
                {...register('phone')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                placeholder={t('phonePlaceholder')}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t('email')}</label>
            <input
              type="email"
              {...register('email', { required: 'Email is required' })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              placeholder="name@example.pk"
            />
            {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t('password')}</label>
              <input
                type="password"
                {...register('password', { required: 'Password is required', minLength: { value: 6, message: 'Min 6 chars' } })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                placeholder={t('passwordPlaceholder')}
              />
              {errors.password && <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t('primaryArea')}</label>
              <select
                {...register('area')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t('streetAddress')}</label>
            <input
              type="text"
              {...register('address')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              placeholder={t('addressPlaceholder')}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? t('creatingAccount') : t('createAccount')}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          {t('alreadyRegistered')}{' '}
          <Link to="/login" className="font-semibold text-emerald-700 hover:underline">
            {t('signInHere')}
          </Link>
        </p>
      </div>
    </div>
  );
}
