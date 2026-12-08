import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, Wallet, LogOut, Menu, X, Wifi, WifiOff, Languages, QrCode } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useLanguage } from '../context/LanguageContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { connected, unreadCount, toasts, dismissToast } = useSocket();
  const { lang, toggleLang, t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const dashboardPath =
    user?.role === 'admin' ? '/admin' : user?.role === 'provider' ? '/provider' : '/dashboard';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition ${
      isActive ? 'bg-emerald-50 text-emerald-700 font-semibold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-linear-to-br from-emerald-600 to-teal-700 flex items-center justify-center text-white font-extrabold text-lg shadow-sm">
                S
              </div>
              <div>
                <div className="font-extrabold text-slate-900 leading-none text-lg">{t('brand')}</div>
                <div className="text-[11px] text-emerald-700 font-medium">{t('tagline')}</div>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              <NavLink to="/services" className={navLinkClass}>
                {t('services')}
              </NavLink>
              <NavLink to="/track" className={navLinkClass}>
                <span className="inline-flex items-center gap-1">
                  <QrCode className="w-3.5 h-3.5" /> {t('track')}
                </span>
              </NavLink>
              {user && (
                <NavLink to={dashboardPath} className={navLinkClass}>
                  {t('dashboard')}
                </NavLink>
              )}
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-2.5">
            <button
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              title="Switch English / Urdu"
            >
              <Languages className="w-3.5 h-3.5 text-emerald-600" />
              {lang === 'en' ? 'اردو' : 'EN'}
            </button>

            {user ? (
              <>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold ${
                    connected ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                  }`}
                  title={connected ? 'Live Socket.IO connected' : 'Socket reconnecting'}
                >
                  {connected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                  {connected ? 'Live' : 'Offline'}
                </span>

                <Link
                  to="/wallet"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800"
                >
                  <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                  PKR {Number(user.walletBalance || 0).toLocaleString()}
                </Link>

                <Link
                  to="/notifications"
                  className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                  title="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -inset-e-0.5 min-w-4.5 h-4.5 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>

                <div className="ps-2 border-s border-slate-200 flex items-center gap-2">
                  <div className="text-end">
                    <div className="text-xs font-bold text-slate-900 leading-tight">{user.name}</div>
                    <div className="text-[11px] text-emerald-700 font-semibold capitalize">{user.role}</div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title={t('logout')}
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-1.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  {t('login')}
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-1.5 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
                >
                  {t('register')}
                </Link>
              </>
            )}
          </div>

          <button
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
            <button
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 py-1.5 text-sm font-medium"
              aria-label="Switch English / Urdu"
            >
              <Languages className="w-4 h-4 text-emerald-600" /> {lang === 'en' ? 'اردو' : 'EN'}
            </button>
            <Link to="/services" onClick={() => setMenuOpen(false)} className="block py-1.5 text-sm font-medium">
              {t('services')}
            </Link>
            <Link to="/track" onClick={() => setMenuOpen(false)} className="block py-1.5 text-sm font-medium">
              {t('track')}
            </Link>
            {user ? (
              <>
                <Link to={dashboardPath} onClick={() => setMenuOpen(false)} className="block py-1.5 text-sm font-medium">
                  {t('dashboard')}
                </Link>
                <Link to="/wallet" onClick={() => setMenuOpen(false)} className="block py-1.5 text-sm font-medium">
                  {t('wallet')} (PKR {Number(user.walletBalance || 0).toLocaleString()})
                </Link>
                <Link to="/notifications" onClick={() => setMenuOpen(false)} className="block py-1.5 text-sm font-medium">
                  {t('notifications')} ({unreadCount})
                </Link>
                <button onClick={handleLogout} className="block py-1.5 text-sm font-semibold text-rose-600">
                  {t('logout')}
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link to="/login" onClick={() => setMenuOpen(false)} className="px-3 py-1.5 rounded-lg border text-sm">
                  {t('login')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-sm"
                >
                  {t('register')}
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Real-time Socket.IO Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 inset-e-4 z-50 space-y-2 max-w-sm w-full px-4 pointer-events-none no-print">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto bg-slate-900 text-white rounded-xl shadow-lg p-3.5 border border-slate-700 flex items-start justify-between gap-3"
            >
              <div>
                <div className="text-xs font-bold text-emerald-400">{toast.title}</div>
                <div className="text-xs text-slate-200 mt-0.5">{toast.message}</div>
              </div>
              <button
                onClick={() => dismissToast(toast.id)}
                className="text-slate-400 hover:text-white text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
