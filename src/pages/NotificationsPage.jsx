import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import api from '../api/axios';
import { useSocket } from '../context/SocketContext';
import { useLanguage } from '../context/LanguageContext';

export default function NotificationsPage() {
  const { setUnreadCount } = useSocket();
  const { t } = useLanguage();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [setUnreadCount]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id) => {
    const { data } = await api.patch(`/notifications/${id}/read`);
    setNotifications((prev) => prev.map((n) => (n._id === id ? data.notification : n)));
    setUnreadCount(data.unreadCount);
  };

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-emerald-600" />
          <h1 className="text-xl font-extrabold text-slate-900">{t('notificationsTitle')}</h1>
        </div>
        <button
          onClick={markAllRead}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
        >
          <CheckCheck className="w-4 h-4 text-emerald-600" /> {t('markAllRead')}
        </button>
      </div>

      {loading ? (
        <div className="text-sm text-slate-500 text-center py-8">{t('loadingNotifications')}</div>
      ) : notifications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          {t('noNotifications')}
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`rounded-2xl border p-4 flex items-start justify-between gap-4 ${
                n.isRead ? 'bg-white border-slate-200' : 'bg-emerald-50/60 border-emerald-200'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="w-2 h-2 rounded-full bg-emerald-600" />}
                  <h2 className="text-sm font-bold text-slate-900">{n.title}</h2>
                </div>
                <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-400">
                  <span>{new Date(n.createdAt).toLocaleString('en-PK')}</span>
                  {n.relatedBooking && (
                    <Link
                      to={`/bookings/${n.relatedBooking}`}
                      className="text-emerald-700 font-bold hover:underline"
                    >
                      {t('openBooking')} →
                    </Link>
                  )}
                </div>
              </div>

              {!n.isRead && (
                <button
                  onClick={() => markRead(n._id)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-700 shrink-0 cursor-pointer"
                >
                  {t('markRead')}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
