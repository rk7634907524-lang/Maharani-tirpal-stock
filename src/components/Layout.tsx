import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Boxes,
  Download,
  Home,
  Languages,
  Lock,
  Menu,
  Package,
  ReceiptIndianRupee,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
  Users,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import { getT } from '../i18n';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { useStore } from '../store/useStore';
import { TabRoute } from '../types';

interface LayoutProps {
  activeTab: TabRoute;
  onSelectTab: (tab: TabRoute) => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ activeTab, onSelectTab, children }) => {
  const { data, lang, setLanguage, lockNow, toast } = useStore();
  const t = getT(lang);
  const [moreOpen, setMoreOpen] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const isOnline = useOnlineStatus();

  const navItems: { id: TabRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: t.nav.dashboard, icon: Home },
    { id: 'sales', label: t.nav.sales, icon: ReceiptIndianRupee },
    { id: 'stock', label: t.nav.stock, icon: Boxes },
    { id: 'products', label: t.nav.products, icon: Package },
    { id: 'purchases', label: t.nav.purchases, icon: ShoppingCart },
    { id: 'customers', label: t.nav.customers, icon: Users },
    { id: 'payments', label: t.nav.payments, icon: ArrowLeftRight },
    { id: 'expenses', label: t.nav.expenses, icon: Wallet },
    { id: 'pnl', label: t.nav.pnl, icon: TrendingUp },
    { id: 'reports', label: t.nav.reports, icon: BarChart3 },
    { id: 'settings', label: t.nav.settings, icon: ShieldCheck },
  ];

  const primaryBottomTabs: TabRoute[] = ['dashboard', 'sales', 'stock', 'customers'];
  const secondaryTabs = navItems.filter((item) => !primaryBottomTabs.includes(item.id));
  const isMoreActive = !primaryBottomTabs.includes(activeTab);

  const handleNavigate = (tab: TabRoute) => {
    onSelectTab(tab);
    setMoreOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const toggleLanguage = () => {
    setLanguage(lang === 'hi' ? 'en' : 'hi');
  };

  const activeTitle =
    navItems.find((i) => i.id === activeTab)?.label ?? data.settings.shopName;

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#0F172A] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 bg-[#0F2942] text-white z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-white/10">
          <img
            src="/icon.svg"
            alt="Maharani Tirpal"
            className="w-9 h-9 rounded-lg shrink-0"
          />
          <div className="min-w-0">
            <div className="font-bold text-sm tracking-wide truncate">
              {data.settings.shopName || 'MAHARANI TIRPAL'}
            </div>
            <div className="text-xs text-slate-300 truncate">{t.appSubtitle}</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#0F2942]'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4.5 h-4.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={toggleLanguage}
            className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition"
          >
            <Languages className="w-4 h-4" />
            <span>{lang === 'hi' ? 'Switch to English' : 'हिंदी में बदलें'}</span>
          </button>

          {!isInstalled && (isInstallable || isIOS) && (
            <button
              type="button"
              onClick={() => (isInstallable ? install() : setShowIOSGuide(true))}
              className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-xl bg-[#C98A1C] hover:bg-[#b57b16] text-xs font-semibold text-white transition"
            >
              <Download className="w-4 h-4" />
              <span>{t.common.installApp}</span>
            </button>
          )}

          {data.settings.securityEnabled && (
            <button
              type="button"
              onClick={lockNow}
              className="w-full min-h-[38px] flex items-center justify-center gap-2 rounded-xl border border-white/20 text-xs font-medium text-slate-200 hover:bg-white/10 transition"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{t.common.lockApp}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Bar (Compact 56px on mobile, 64px on desktop) */}
        <header className="no-print sticky top-0 z-20 h-14 lg:h-16 bg-white/95 backdrop-blur-md border-b border-[#E2E6EC] px-4 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/icon.svg"
              alt="Maharani Tirpal"
              className="w-8 h-8 rounded-lg shrink-0 lg:hidden"
            />
            <div className="min-w-0">
              <h1 className="text-base lg:text-lg font-bold text-[#0F2942] truncate leading-tight">
                <span className="lg:hidden">
                  {activeTab === 'dashboard'
                    ? data.settings.shopName || 'MAHARANI TIRPAL'
                    : activeTitle}
                </span>
                <span className="hidden lg:inline">{activeTitle}</span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="lg:hidden min-h-[36px] px-2.5 rounded-lg bg-[#C98A1C] text-white text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>App</span>
              </button>
            )}
            <button
              type="button"
              onClick={toggleLanguage}
              className="min-h-[36px] px-3 rounded-lg border border-[#E2E6EC] bg-[#F6F7F9] hover:bg-slate-200/70 text-xs font-semibold text-[#0F2942] flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'EN' : 'हिंदी'}</span>
            </button>
            {data.settings.securityEnabled && (
              <button
                type="button"
                onClick={lockNow}
                aria-label={t.common.lockApp}
                className="lg:hidden min-w-[36px] min-h-[36px] rounded-lg border border-[#E2E6EC] bg-[#F6F7F9] flex items-center justify-center text-[#0F2942]"
              >
                <Lock className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        {/* Offline Notice */}
        {!isOnline && (
          <div className="no-print bg-amber-600 text-white text-xs font-medium px-4 py-2 flex items-center justify-center gap-2">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>{t.common.offline}</span>
          </div>
        )}

        {/* Main Scrollable Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 lg:px-8 pt-4 lg:pt-6 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (64px) */}
      <nav className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E2E6EC] pb-safe">
        <div className="grid grid-cols-5 h-16">
          {primaryBottomTabs.map((tabId) => {
            const item = navItems.find((n) => n.id === tabId)!;
            const Icon = item.icon;
            const active = activeTab === tabId;
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => handleNavigate(tabId)}
                className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 transition-colors ${
                  active ? 'text-[#0F2942]' : 'text-slate-500'
                }`}
              >
                <div
                  className={`px-3 py-1 rounded-full transition-colors ${
                    active ? 'bg-[#EBF1F7]' : ''
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className={`text-[10px] leading-tight truncate max-w-[64px] ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 transition-colors ${
              isMoreActive ? 'text-[#0F2942]' : 'text-slate-500'
            }`}
          >
            <div
              className={`px-3 py-1 rounded-full transition-colors ${
                isMoreActive ? 'bg-[#EBF1F7]' : ''
              }`}
            >
              <Menu className="w-5 h-5" />
            </div>
            <span className={`text-[10px] leading-tight ${isMoreActive ? 'font-bold' : 'font-medium'}`}>
              {t.nav.more}
            </span>
          </button>
        </div>
      </nav>

      {/* Mobile "More" Bottom Sheet */}
      {moreOpen && (
        <div className="no-print lg:hidden fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-[2px]">
          <div className="w-full bg-white rounded-t-3xl max-h-[82vh] flex flex-col overflow-hidden">
            <div className="pt-3 pb-2 px-5 flex items-center justify-between border-b border-[#E2E6EC]">
              <div>
                <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mb-2.5 lg:hidden" />
                <h2 className="text-base font-bold text-[#0F2942]">
                  {data.settings.shopName || 'MAHARANI TIRPAL'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 grid grid-cols-2 gap-2.5 pb-safe">
              {secondaryTabs.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`min-h-[60px] px-3.5 py-3 rounded-2xl border flex items-center gap-3 text-left transition ${
                      active
                        ? 'bg-[#0F2942] border-[#0F2942] text-white'
                        : 'bg-[#F6F7F9] border-[#E2E6EC] text-slate-800 hover:bg-slate-200/70'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="text-sm font-semibold leading-tight">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* iOS Install Guide Modal */}
      {showIOSGuide && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-xl">
            <h3 className="text-lg font-bold text-[#0F2942]">
              {lang === 'hi' ? 'मोबाइल होम स्क्रीन पर जोड़ें' : 'Add to Home Screen'}
            </h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              {lang === 'hi'
                ? '1. ब्राउज़र मेनू (Share / ⋮) पर टैप करें।\n2. "Add to Home Screen" या "Install App" चुनें।'
                : '1. Tap the Share button in Safari toolbar.\n2. Scroll down and tap "Add to Home Screen".'}
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#0F2942] text-white font-semibold text-sm"
            >
              {t.common.close}
            </button>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div className="no-print fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#0F2942] text-white text-sm font-medium px-5 py-2.5 rounded-xl shadow-lg whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
};
