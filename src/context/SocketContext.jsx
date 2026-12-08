import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { SOCKET_URL } from '../api/axios';
import api from '../api/axios';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { token, user, refreshMe } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState([]);

  const pushToast = useCallback((toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [{ id, ...toast }, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const syncUnreadCount = useCallback(async () => {
    if (!token) {
      setUnreadCount(0);
      return;
    }
    try {
      const { data } = await api.get('/notifications');
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore on logout
    }
  }, [token]);

  useEffect(() => {
    if (!token || !user) {
      setConnected(false);
      setUnreadCount(0);
      setSocket(null);
      return;
    }

    syncUnreadCount();

    const sock = io(SOCKET_URL, {
      auth: { token },
      path: import.meta.env.PROD ? '/api/socket-io/socket.io' : '/socket.io',
      transports: import.meta.env.PROD ? ['websocket'] : ['websocket', 'polling']
    });

    sock.on('connect', () => setConnected(true));
    sock.on('disconnect', () => setConnected(false));

    sock.on('notification:new', ({ notification, unreadCount: nextUnread }) => {
      if (typeof nextUnread === 'number') {
        setUnreadCount(nextUnread);
      } else {
        setUnreadCount((c) => c + 1);
      }
      pushToast({
        title: notification?.title || 'Sahulat Update',
        message: notification?.message || '',
        type: notification?.type || 'system'
      });
    });

    sock.on('booking:new', ({ booking }) => {
      window.dispatchEvent(new CustomEvent('sahulat:booking-event', { detail: { type: 'new', booking } }));
    });

    sock.on('booking:updated', ({ booking }) => {
      window.dispatchEvent(new CustomEvent('sahulat:booking-event', { detail: { type: 'updated', booking } }));
    });

    sock.on('provider:verified', () => {
      refreshMe();
      window.dispatchEvent(new CustomEvent('sahulat:provider-verified'));
    });

    sock.on('provider:applied', () => {
      window.dispatchEvent(new CustomEvent('sahulat:provider-applied'));
    });

    setSocket(sock);

    return () => {
      sock.disconnect();
      setConnected(false);
    };
  }, [token, user?._id, pushToast, refreshMe, syncUnreadCount]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        unreadCount,
        setUnreadCount,
        syncUnreadCount,
        toasts,
        pushToast,
        dismissToast
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
