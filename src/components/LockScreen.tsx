import React, { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { getT } from '../i18n';
import { useStore } from '../store/useStore';
import { hashPassword } from '../utils/crypto';

export const LockScreen: React.FC = () => {
  const { data, lang, unlock } = useStore();
  const t = getT(lang);
  const [pin, setPin] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) return;
    setChecking(true);
    setError('');
    try {
      const hashed = await hashPassword(pin);
      if (hashed === data.settings.passwordHash) {
        unlock();
      } else {
        setError(t.lock.wrong);
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F2942] flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-6">
          <img
            src="/icon.svg"
            alt="MAHARANI TIRPAL"
            className="w-16 h-16 rounded-2xl mb-4"
          />
          <h1 className="text-xl font-bold text-[#0F2942] tracking-tight">
            {data.settings.shopName || 'MAHARANI TIRPAL'}
          </h1>
          <p className="text-sm text-slate-500 mt-1 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>{t.lock.subtitle}</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <input
              type={show ? 'text' : 'password'}
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                if (error) setError('');
              }}
              placeholder={t.lock.placeholder}
              autoFocus
              className="w-full min-h-[48px] px-4 pr-12 rounded-xl border border-slate-300 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2942]/20 focus:border-[#0F2942]"
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute right-1 top-1 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800"
              aria-label="Toggle visibility"
            >
              {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>

          {error && (
            <p className="text-sm text-red-600 font-medium text-center">{error}</p>
          )}

          <button
            type="submit"
            disabled={checking}
            className="w-full min-h-[48px] rounded-xl bg-[#0F2942] text-white font-semibold text-base hover:bg-[#173B5E] active:scale-[0.98] transition disabled:opacity-60"
          >
            {t.lock.unlock}
          </button>
        </form>
      </div>
    </div>
  );
};
