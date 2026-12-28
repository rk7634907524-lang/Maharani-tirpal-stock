import React, { useRef, useState } from 'react';
import {
  DatabaseBackup,
  Download,
  FileSpreadsheet,
  Lock,
  RotateCcw,
  ShieldCheck,
  Store,
  Trash2,
  Upload,
} from 'lucide-react';
import { getT } from '../i18n';
import { useStore } from '../store/useStore';
import { hashPassword } from '../utils/crypto';
import {
  downloadJsonBackup,
  exportFullExcelWorkbook,
  parseJsonBackup,
} from '../utils/export';

export const SecurityBackupView: React.FC = () => {
  const {
    data,
    lang,
    snapshots,
    setLanguage,
    updateSettings,
    createSnapshot,
    restoreSnapshot,
    importFullData,
    resetDemoData,
    clearAllData,
    lockNow,
    showToast,
  } = useStore();
  const t = getT(lang);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Profile state
  const [shopName, setShopName] = useState(data.settings.shopName);
  const [ownerName, setOwnerName] = useState(data.settings.ownerName);
  const [mobile, setMobile] = useState(data.settings.mobile);
  const [address, setAddress] = useState(data.settings.address);
  const [upiId, setUpiId] = useState(data.settings.upiId);
  const [gstNumber, setGstNumber] = useState(data.settings.gstNumber);
  const [invoiceFooter, setInvoiceFooter] = useState(data.settings.invoiceFooter);

  // Security lock state
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [confirmReset, setConfirmReset] = useState<'demo' | 'clear' | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      shopName: shopName.trim() || 'MAHARANI TIRPAL',
      ownerName: ownerName.trim(),
      mobile: mobile.trim(),
      address: address.trim(),
      upiId: upiId.trim(),
      gstNumber: gstNumber.trim(),
      invoiceFooter: invoiceFooter.trim(),
    });
    showToast(t.common.saved);
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    if (newPin.trim().length < 4) {
      setPinError(t.settings.pinTooShort);
      return;
    }
    if (newPin !== confirmPin) {
      setPinError(t.settings.pinMismatch);
      return;
    }
    const hash = await hashPassword(newPin);
    updateSettings({ securityEnabled: true, passwordHash: hash });
    setNewPin('');
    setConfirmPin('');
    showToast(t.common.saved);
  };

  const handleDisableLock = () => {
    updateSettings({ securityEnabled: false, passwordHash: '' });
    showToast(t.common.saved);
  };

  const handleDownloadJson = () => {
    downloadJsonBackup(data);
    updateSettings({ lastBackupAt: new Date().toISOString() });
    showToast('Backup JSON downloaded');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseJsonBackup(text);
    if (!parsed) {
      showToast(t.settings.restoreError);
      return;
    }
    importFullData(parsed);
    showToast(t.settings.restoreSuccess);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Language Switch */}
      <section className="bg-white border border-[#E2E6EC] rounded-2xl p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-[#0F2942]">{t.settings.language}</h2>
          <p className="text-xs text-slate-500 mt-0.5">हिंदी / English</p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#F6F7F9] rounded-xl">
          <button
            type="button"
            onClick={() => setLanguage('hi')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold ${
              lang === 'hi' ? 'bg-[#0F2942] text-white' : 'text-slate-600'
            }`}
          >
            हिंदी
          </button>
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold ${
              lang === 'en' ? 'bg-[#0F2942] text-white' : 'text-slate-600'
            }`}
          >
            English
          </button>
        </div>
      </section>

      {/* Backup & Restore */}
      <section className="bg-white border border-[#E2E6EC] rounded-2xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <DatabaseBackup className="w-5 h-5 text-[#0F2942] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-bold text-[#0F2942]">{t.settings.backupSection}</h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">{t.settings.localNote}</p>
            {data.settings.lastBackupAt && (
              <p className="text-xs font-mono text-emerald-700 mt-1">
                Last Backup: {new Date(data.settings.lastBackupAt).toLocaleString()}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={handleDownloadJson}
            className="min-h-[46px] px-4 rounded-xl bg-[#0F2942] hover:bg-[#173B5E] text-white text-xs font-semibold flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>{t.settings.downloadJson}</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[46px] px-4 rounded-xl border border-[#0F2942] text-[#0F2942] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#EBF1F7]"
          >
            <Upload className="w-4 h-4" />
            <span>{t.settings.restoreJson}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => exportFullExcelWorkbook(data, 'Maharani-Tirpal-Backup')}
            className="min-h-[46px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold flex items-center justify-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{t.settings.downloadExcel}</span>
          </button>
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-slate-700">{t.settings.snapshots}</h3>
            <button
              type="button"
              onClick={() => {
                createSnapshot('Manual Snapshot');
                showToast(t.common.saved);
              }}
              className="text-xs font-semibold text-[#0F2942] hover:underline"
            >
              + {t.settings.createSnapshot}
            </button>
          </div>
          {snapshots.length === 0 ? (
            <p className="text-xs text-slate-500">{t.common.noData}</p>
          ) : (
            <div className="divide-y divide-slate-100 border border-[#E2E6EC] rounded-xl overflow-hidden">
              {snapshots.map((snap) => (
                <div key={snap.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">{snap.reason}</div>
                    <div className="text-slate-500 font-mono">
                      {new Date(snap.createdAt).toLocaleString()} · {snap.summary.sales} bills ·{' '}
                      {snap.summary.products} items
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      restoreSnapshot(snap.id);
                      showToast(t.settings.restoreSuccess);
                    }}
                    className="min-h-[34px] px-3 rounded-lg bg-[#EBF1F7] text-[#0F2942] font-semibold shrink-0"
                  >
                    {t.settings.restore}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Security & Login Password / PIN */}
      <section className="bg-white border border-[#E2E6EC] rounded-2xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#0F2942] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold text-[#0F2942]">{t.settings.securitySection}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{t.settings.pinLockDesc}</p>
            </div>
          </div>
          {data.settings.securityEnabled && (
            <button
              type="button"
              onClick={lockNow}
              className="min-h-[38px] px-3 rounded-xl border border-[#E2E6EC] text-xs font-semibold text-[#0F2942] flex items-center gap-1.5 shrink-0"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{t.settings.lockNow}</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSetPassword} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t.settings.newPin}
            </label>
            <input
              type="password"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t.settings.confirmPin}
            </label>
            <input
              type="password"
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] px-4 rounded-xl bg-[#0F2942] text-white text-xs font-semibold"
          >
            {data.settings.securityEnabled ? t.settings.updateLock : t.settings.enableLock}
          </button>
        </form>
        {pinError && <p className="text-xs text-red-600 font-semibold">{pinError}</p>}

        {data.settings.securityEnabled && (
          <button
            type="button"
            onClick={handleDisableLock}
            className="text-xs font-semibold text-red-600 hover:underline"
          >
            {t.settings.disableLock}
          </button>
        )}
      </section>

      {/* Shop Profile */}
      <section className="bg-white border border-[#E2E6EC] rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <Store className="w-5 h-5 text-[#0F2942]" />
          <h2 className="text-base font-bold text-[#0F2942]">{t.settings.shopProfile}</h2>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.settings.shopName}
              </label>
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.settings.ownerName}
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.settings.mobile}
              </label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.settings.upiId}
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.settings.address}
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.settings.gstNumber}
              </label>
              <input
                type="text"
                value={gstNumber}
                onChange={(e) => setGstNumber(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t.settings.invoiceFooter}
            </label>
            <input
              type="text"
              value={invoiceFooter}
              onChange={(e) => setInvoiceFooter(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-[#0F2942] text-white text-sm font-semibold"
          >
            {t.common.save}
          </button>
        </form>
      </section>

      {/* Danger Zone */}
      <section className="bg-white border border-red-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-red-700">{t.settings.dangerZone}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'hi'
              ? 'रीसेट से पहले स्वतः एक स्नैपशॉट सेव होगा।'
              : 'A safety snapshot is saved automatically before resetting.'}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setConfirmReset('demo')}
            className="min-h-[40px] px-3.5 rounded-xl border border-[#E2E6EC] text-xs font-semibold text-slate-700 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.settings.resetDemo}</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmReset('clear')}
            className="min-h-[40px] px-3.5 rounded-xl bg-red-600 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t.settings.clearAll}</span>
          </button>
        </div>
      </section>

      {confirmReset && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-xs w-full space-y-4">
            <p className="text-sm font-semibold text-slate-900">
              {confirmReset === 'demo' ? t.settings.resetDemo : t.settings.clearAll}?
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmReset(null)}
                className="flex-1 min-h-[42px] rounded-xl border border-[#E2E6EC] text-sm font-semibold"
              >
                {t.common.no}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmReset === 'demo') resetDemoData();
                  else clearAllData();
                  setConfirmReset(null);
                  showToast(t.common.saved);
                }}
                className="flex-1 min-h-[42px] rounded-xl bg-red-600 text-white text-sm font-semibold"
              >
                {t.common.yes}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
