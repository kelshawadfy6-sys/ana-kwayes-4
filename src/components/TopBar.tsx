import {
  Bell,
  BellOff,
  BellRing,
  Cloud,
  CloudOff,
  Globe,
  RefreshCw,
  Settings,
  ShieldCheck,
  Smartphone,
  Users,
  Watch,
} from 'lucide-react';
import type { ActiveTab, Language, SyncState, Translations } from '../types';

interface TopBarProps {
  t: Translations;
  lang: Language;
  activeTab: ActiveTab;
  largeText: boolean;
  syncState: SyncState;
  notifPermission: NotificationPermission | 'unsupported';
  pushSubscribed: boolean;
  pushBusy: boolean;
  onEnablePush: () => void;
  onSelectTab: (tab: ActiveTab) => void;
  onToggleLang: () => void;
  onToggleLargeText: () => void;
  onOpenSettings: () => void;
}

export function TopBar({
  t,
  activeTab,
  largeText,
  syncState,
  notifPermission,
  pushSubscribed,
  pushBusy,
  onEnablePush,
  onSelectTab,
  onToggleLang,
  onToggleLargeText,
  onOpenSettings,
}: TopBarProps) {
  const tabs: { id: ActiveTab; label: string; icon: typeof Smartphone }[] = [
    { id: 'mobile', label: t.tabs.mobile, icon: Smartphone },
    { id: 'family', label: t.tabs.family, icon: Users },
    { id: 'watch', label: t.tabs.watch, icon: Watch },
  ];

  const syncLabel =
    syncState === 'connected'
      ? t.topBar.liveConnected
      : syncState === 'ready'
        ? t.topBar.syncReady
        : syncState === 'syncing'
          ? t.topBar.syncing
          : syncState === 'error'
            ? t.topBar.syncError
            : t.topBar.localMode;

  const syncTone =
    syncState === 'connected'
      ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
      : syncState === 'ready'
        ? 'text-clinical-800 bg-clinical-50 border-clinical-200'
        : syncState === 'syncing'
          ? 'text-clinical-700 bg-clinical-50 border-clinical-200'
          : syncState === 'error'
            ? 'text-amber-900 bg-amber-50 border-amber-200'
            : 'text-ink-muted bg-surface-subtle border-border-clinical';

  return (
    <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-border-clinical">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Main Row */}
        <div className="flex items-center justify-between gap-3 py-3">
          {/* Brand Wordmark */}
          <div className="flex items-center gap-2.5 min-w-0 shrink-0">
            <div className="w-10 h-10 rounded-xl bg-clinical-600 text-white flex items-center justify-center shrink-0">
              <ShieldCheck size={22} />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-ink whitespace-nowrap">
              {t.appName}
            </span>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav
            aria-label="Primary Views"
            className="hidden lg:flex items-center gap-1.5 bg-surface-subtle p-1 rounded-xl border border-border-clinical"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-lg text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clinical-700 ${
                    isActive
                      ? 'bg-surface text-clinical-700 shadow-sm border border-border-clinical'
                      : 'text-ink-muted hover:text-ink hover:bg-surface/70'
                  }`}
                >
                  <Icon size={18} className="shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Real Sync Connection Badge */}
            <button
              type="button"
              onClick={onOpenSettings}
              title={syncLabel}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:opacity-90 ${syncTone}`}
            >
              {(syncState === 'connected' || syncState === 'ready') && (
                <Cloud size={15} className="shrink-0" />
              )}
              {syncState === 'syncing' && (
                <RefreshCw size={15} className="shrink-0 animate-spin" />
              )}
              {(syncState === 'local' || syncState === 'error') && (
                <CloudOff size={15} className="shrink-0" />
              )}
              <span>{syncLabel}</span>
            </button>

            {/* Prominent Enable Notifications Button */}
            {notifPermission !== 'unsupported' && (
              <button
                type="button"
                onClick={onEnablePush}
                disabled={pushBusy}
                title={
                  pushSubscribed || notifPermission === 'granted'
                    ? t.push.enabledBtn
                    : notifPermission === 'denied'
                      ? t.push.blockedBtn
                      : t.push.enableBtn
                }
                aria-label={
                  pushSubscribed || notifPermission === 'granted'
                    ? t.push.enabledBtn
                    : notifPermission === 'denied'
                      ? t.push.blockedBtn
                      : t.push.enableBtn
                }
                className={`inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] px-3 rounded-xl border text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-60 ${
                  pushSubscribed || notifPermission === 'granted'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                    : notifPermission === 'denied'
                      ? 'bg-amber-50 text-amber-900 border-amber-300'
                      : 'bg-clinical-600 text-white border-clinical-600 hover:bg-clinical-700'
                }`}
              >
                {pushBusy ? (
                  <RefreshCw size={16} className="animate-spin shrink-0" />
                ) : pushSubscribed || notifPermission === 'granted' ? (
                  <BellRing size={16} className="shrink-0" />
                ) : notifPermission === 'denied' ? (
                  <BellOff size={16} className="shrink-0" />
                ) : (
                  <Bell size={16} className="shrink-0" />
                )}
                <span className="hidden md:inline">
                  {pushBusy
                    ? t.push.subscribing
                    : pushSubscribed || notifPermission === 'granted'
                      ? t.push.enabledBtn
                      : notifPermission === 'denied'
                        ? t.push.blockedBtn
                        : t.push.enableBtn}
                </span>
              </button>
            )}

            {/* A+ Accessibility Text Size Button */}
            <button
              type="button"
              onClick={onToggleLargeText}
              aria-pressed={largeText}
              title={t.topBar.largeTextTitle}
              className={`inline-flex items-center justify-center min-w-[44px] min-h-[44px] px-3 rounded-xl border text-sm font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clinical-700 ${
                largeText
                  ? 'bg-clinical-600 text-white border-clinical-600'
                  : 'bg-surface text-ink border-border-clinical hover:bg-surface-subtle'
              }`}
            >
              {t.topBar.largeText}
            </button>

            {/* Language Toggle Button */}
            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-border-clinical bg-surface text-ink hover:bg-surface-subtle text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clinical-700"
            >
              <Globe size={16} className="text-clinical-600 shrink-0" />
              <span>{t.topBar.langToggle}</span>
            </button>

            {/* Settings Button */}
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label={t.topBar.settings}
              title={t.topBar.settings}
              className="inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] px-3 rounded-xl border border-border-clinical bg-surface text-ink hover:bg-surface-subtle text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clinical-700"
            >
              <Settings size={18} className="shrink-0 text-ink-muted" />
              <span className="hidden xl:inline">{t.topBar.settings}</span>
            </button>
          </div>
        </div>

        {/* Tablet & Mobile Top Navigation Tabs */}
        <nav
          aria-label="Mobile Navigation Tabs"
          className="lg:hidden grid grid-cols-3 gap-1.5 pb-2.5"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center justify-center gap-1.5 px-2 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap truncate cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-clinical-600 text-white shadow-sm'
                    : 'bg-surface-subtle text-ink-muted hover:text-ink hover:bg-clinical-50'
                }`}
              >
                <Icon size={16} className="shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
