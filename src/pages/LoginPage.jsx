import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const DEMO_ACCOUNTS = [
  { label: 'demoCustomer', email: 'customer@sahulat.pk', role: 'customer' },
  { label: 'demoProvider', email: 'provider@sahulat.pk', role: 'provider' },
  { label: 'demoPendingProvider', email: 'pending.provider@sahulat.pk', role: 'provider' },
  { label: 'demoAdmin', email: 'admin@sahulat.pk', role: 'admin' }
];

export default function LoginPage() {
  const { login } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    setValue,
    formState: { isSubmitting, errors }
  } = useForm();

  const onSubmit = async (values) => {
    setError('');
    try {
      const loggedUser = await login(values);
      if (loggedUser.role === 'admin') navigate('/admin');
      else if (loggedUser.role === 'provider') navigate('/provider');
      else navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in.');
    }
  };

  const fillDemo = (email) => {
    setValue('email', email);
    setValue('password', 'Password123!');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <LogIn className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">{t('signInTitle')}</h1>
        </div>
        <p className="text-xs text-slate-500 mb-6">
          {t('signInDescription')}
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t('email')}</label>
            <input
              type="email"
              {...register('email', { required: 'Email is required' })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="you@sahulat.pk"
            />
            {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t('password')}</label>
            <input
              type="password"
              {...register('password', { required: 'Password is required' })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="••••••••"
            />
            {errors.password && <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? t('signingIn') : t('signInAction')}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-2.5">
            <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
            {t('demoAccounts')}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => fillDemo(acc.email)}
                className="text-left px-2.5 py-2 rounded-lg border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 text-[11px] font-medium text-slate-700 cursor-pointer"
              >
                {t(acc.label)}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-slate-500">
          {t('newToSahulat')}{' '}
          <Link to="/register" className="font-semibold text-emerald-700 hover:underline">
            {t('createAccount')}
          </Link>
        </p>
      </div>
    </div>
  );
}
