import { useEffect, useState, useCallback } from 'react';
import { Wallet, ArrowUpRight, ArrowDownLeft, PlusCircle } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function WalletPage() {
  const { user, refreshMe } = useAuth();
  const { t } = useLanguage();
  const [balance, setBalance] = useState(user?.walletBalance || 0);
  const [transactions, setTransactions] = useState([]);
  const [topupAmount, setTopupAmount] = useState('5000');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadWallet = useCallback(async () => {
    try {
      const { data } = await api.get('/wallet');
      setBalance(data.walletBalance);
      setTransactions(data.transactions || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  const handleTopup = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const { data } = await api.post('/wallet/topup', { amount: Number(topupAmount) });
      setBalance(data.walletBalance);
      setMsg(`PKR ${Number(topupAmount).toLocaleString()} ${t('addedToWallet')}`);
      await refreshMe();
      loadWallet();
    } catch (error) {
      setErr(error.response?.data?.message || 'Top-up failed.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="bg-linear-to-br from-emerald-700 to-teal-800 text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 text-emerald-200 text-xs font-bold uppercase">
            <Wallet className="w-4 h-4" /> {t('walletTitle')}
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold mt-2">
            PKR {Number(balance).toLocaleString()}
          </div>
          <p className="text-xs text-emerald-100 mt-1">
            {t('walletProtection')}
          </p>
        </div>

        {['customer', 'admin'].includes(user?.role) && (
          <form onSubmit={handleTopup} className="bg-white/10 border border-white/20 rounded-xl p-4 flex gap-2 items-center">
            <input
              type="number"
              min={100}
              max={100000}
              value={topupAmount}
              onChange={(e) => setTopupAmount(e.target.value)}
              className="w-28 px-3 py-2 rounded-lg bg-white text-slate-900 text-xs font-bold"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" /> {t('topUp')}
            </button>
          </form>
        )}
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">{err}</div>}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 font-bold text-slate-900 text-sm">
          {t('transactionLedger')}
        </div>
        {transactions.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">{t('noTransactions')}</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {transactions.map((tx) => (
              <div key={tx._id} className="px-5 py-3.5 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      tx.type === 'credit' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {tx.type === 'credit' ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">{tx.description}</div>
                    <div className="text-[11px] text-slate-400">
                      {t('reference')}: <span className="font-mono">{tx.reference}</span> ·{' '}
                      {new Date(tx.createdAt).toLocaleString('en-PK')}
                    </div>
                  </div>
                </div>
                <div className="text-end">
                  <div className={`font-extrabold ${tx.type === 'credit' ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {tx.type === 'credit' ? '+' : '-'} PKR {Number(tx.amount).toLocaleString()}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {t('balance')}: PKR {Number(tx.balanceAfter).toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
