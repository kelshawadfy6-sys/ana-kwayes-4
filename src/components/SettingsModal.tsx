import { useEffect, useRef, useState } from 'react';
import {
  BellRing,
  Cloud,
  CloudOff,
  KeyRound,
  RefreshCw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AppSettings, SyncState, Translations } from '../types';
import { DEFAULT_SUPABASE_URL, generateFamilyCode } from '../utils/familySync';
import {
  playHelpAlert,
  playOkChime,
  unlockAudioContext,
} from '../utils/soundAlerts';
import { DEFAULT_PUSH_FUNCTION_NAME } from '../utils/webPush';

interface SettingsModalProps {
  isOpen: boolean;
  t: Translations;
  settings: AppSettings;
  syncState: SyncState;
  syncErrorDetail: string | null;
  soundEnabled: boolean;
  notifPermission: NotificationPermission | 'unsupported';
  pushSubscribed: boolean;
  pushBusy: boolean;
  onEnablePush: () => Promise<void>;
  onDisablePush: () => Promise<void>;
  onToggleSound: () => void;
  onClose: () => void;
  onSave: (next: AppSettings) => void;
}

export function SettingsModal({
  isOpen,
  t,
  settings,
  syncState,
  syncErrorDetail,
  soundEnabled,
  notifPermission,
  pushSubscribed,
  pushBusy,
  onEnablePush,
  onDisablePush,
  onToggleSound,
  onClose,
  onSave,
}: SettingsModalProps) {
  const [supabaseUrl, setSupabaseUrl] = useState(settings.supabaseUrl);
  const [supabaseKey, setSupabaseKey] = useState(settings.supabaseKey);
  const [familyCode, setFamilyCode] = useState(settings.familyCode);
  const [vapidPublicKey, setVapidPublicKey] = useState(settings.vapidPublicKey || '');
  const [pushFunctionName, setPushFunctionName] = useState(
    settings.pushFunctionName || DEFAULT_PUSH_FUNCTION_NAME
  );
  const [testPhase, setTestPhase] = useState<'idle' | 'ok' | 'help'>('idle');
  const testTimersRef = useRef<number[]>([]);

  useEffect(() => {
    if (isOpen) {
      setSupabaseUrl(settings.supabaseUrl || DEFAULT_SUPABASE_URL);
      setSupabaseKey(settings.supabaseKey || '');
      setFamilyCode(settings.familyCode || '');
      setVapidPublicKey(settings.vapidPublicKey || '');
      setPushFunctionName(settings.pushFunctionName || DEFAULT_PUSH_FUNCTION_NAME);
    }
    return () => {
      testTimersRef.current.forEach((id) => window.clearTimeout(id));
      testTimersRef.current = [];
      setTestPhase('idle');
    };
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleTestSound = async () => {
    testTimersRef.current.forEach((id) => window.clearTimeout(id));
    testTimersRef.current = [];

    await unlockAudioContext();
    setTestPhase('ok');
    await playOkChime();

    const t1 = window.setTimeout(async () => {
      setTestPhase('help');
      await playHelpAlert();
    }, 1000);

    const t2 = window.setTimeout(() => {
      setTestPhase('idle');
    }, 2600);

    testTimersRef.current.push(t1, t2);
  };

  const handleRequestNotifications = async () => {
    await onEnablePush();
  };

  const notifStatusLabel =
    pushSubscribed
      ? t.settings.pushSubscribedStatus
      : notifPermission === 'granted'
        ? t.settings.pushTabOnlyStatus
        : notifPermission === 'denied'
          ? t.settings.notifDenied
          : notifPermission === 'unsupported'
            ? t.settings.notifUnsupported
            : t.settings.notifDefault;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      supabaseUrl: supabaseUrl.trim() || DEFAULT_SUPABASE_URL,
      supabaseKey: supabaseKey.trim(),
      familyCode: familyCode.trim().toUpperCase(),
      vapidPublicKey: vapidPublicKey.trim(),
      pushFunctionName: pushFunctionName.trim() || DEFAULT_PUSH_FUNCTION_NAME,
    });
    onClose();
  };

  const handleClearKey = () => {
    setSupabaseKey('');
    onSave({
      supabaseUrl: supabaseUrl.trim() || DEFAULT_SUPABASE_URL,
      supabaseKey: '',
      familyCode: familyCode.trim().toUpperCase(),
      vapidPublicKey: vapidPublicKey.trim(),
      pushFunctionName: pushFunctionName.trim() || DEFAULT_PUSH_FUNCTION_NAME,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 bg-ink/55 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-surface rounded-2xl border border-border-clinical shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 p-5 sm:p-6 border-b border-border-clinical/60">
          <div>
            <h2 id="settings-modal-title" className="text-xl font-extrabold text-ink">
              {t.settings.title}
            </h2>
            <p className="text-sm text-ink-muted mt-1">{t.settings.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.settings.closeBtn}
            className="min-w-[44px] min-h-[44px] rounded-xl border border-border-clinical hover:bg-surface-subtle text-ink-muted hover:text-ink flex items-center justify-center cursor-pointer shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
          {/* Current Connection Status Box */}
          <div
            className={`rounded-xl border p-4 space-y-1 ${
              syncState === 'connected'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : syncState === 'error'
                  ? 'bg-amber-50 border-amber-200 text-amber-950'
                  : 'bg-surface-subtle border-border-clinical text-ink'
            }`}
          >
            <div className="flex items-center gap-2 font-extrabold text-sm">
              {syncState === 'connected' && <Cloud size={18} className="text-emerald-700" />}
              {syncState === 'syncing' && (
                <RefreshCw size={18} className="text-clinical-600 animate-spin" />
              )}
              {(syncState === 'local' || syncState === 'error') && (
                <CloudOff size={18} className="text-ink-muted" />
              )}
              <span>
                {t.settings.connectionModeLabel}:{' '}
                {syncState === 'connected'
                  ? t.topBar.liveConnected
                  : syncState === 'syncing'
                    ? t.topBar.syncing
                    : syncState === 'error'
                      ? t.topBar.syncError
                      : t.topBar.localMode}
              </span>
            </div>
            <p className="text-xs opacity-90">
              {syncState === 'connected'
                ? t.settings.connectedExplanation
                : syncState === 'error'
                  ? t.settings.errorExplanation
                  : t.settings.localExplanation}
            </p>
            {syncErrorDetail && (
              <p className="text-xs font-mono-tabular text-red-700 pt-1 break-all">
                {syncErrorDetail}
              </p>
            )}
          </div>

          {/* Supabase Project URL */}
          <div className="space-y-1.5">
            <label htmlFor="supabase-url" className="block text-sm font-bold text-ink">
              {t.settings.supabaseUrlLabel}
            </label>
            <input
              id="supabase-url"
              type="url"
              dir="ltr"
              value={supabaseUrl}
              onChange={(e) => setSupabaseUrl(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-border-clinical bg-surface font-mono-tabular text-sm text-ink focus:outline-none focus:ring-2 focus:ring-clinical-600"
            />
          </div>

          {/* Supabase Anon Key */}
          <div className="space-y-1.5">
            <label
              htmlFor="supabase-key"
              className="flex items-center gap-1.5 text-sm font-bold text-ink"
            >
              <KeyRound size={15} className="text-clinical-600" />
              <span>{t.settings.supabaseKeyLabel}</span>
            </label>
            <textarea
              id="supabase-key"
              dir="ltr"
              rows={3}
              value={supabaseKey}
              onChange={(e) => setSupabaseKey(e.target.value)}
              placeholder={t.settings.supabaseKeyPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-xl border border-border-clinical bg-surface font-mono-tabular text-xs text-ink focus:outline-none focus:ring-2 focus:ring-clinical-600"
            />
          </div>

          {/* Family Code */}
          <div className="space-y-1.5">
            <label htmlFor="family-code" className="block text-sm font-bold text-ink">
              {t.settings.familyCodeLabel}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="family-code"
                type="text"
                dir="ltr"
                value={familyCode}
                onChange={(e) => setFamilyCode(e.target.value.toUpperCase())}
                placeholder={t.onboarding.codePlaceholder}
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-border-clinical bg-surface font-mono-tabular text-base font-bold tracking-wider text-ink focus:outline-none focus:ring-2 focus:ring-clinical-600"
              />
              <button
                type="button"
                onClick={() => setFamilyCode(generateFamilyCode())}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-clinical-300 bg-clinical-50 hover:bg-clinical-100 text-clinical-800 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
              >
                {t.onboarding.createBtn}
              </button>
            </div>
          </div>

          {/* Sound Alerts & Browser Notifications Section */}
          <div className="rounded-xl bg-surface-subtle border border-border-clinical p-4 space-y-4">
            <h3 className="text-sm font-extrabold text-ink">
              {t.settings.alertsSectionTitle}
            </h3>

            {/* Sound Alerts Toggle */}
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-ink">{t.settings.soundAlertsLabel}</p>
                <p className="text-xs text-ink-muted">{t.settings.soundAlertsDesc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={soundEnabled}
                onClick={async () => {
                  await unlockAudioContext();
                  onToggleSound();
                }}
                className={`inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  soundEnabled
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-surface text-ink-muted border-border-clinical hover:text-ink'
                }`}
              >
                {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                <span>{soundEnabled ? t.settings.soundOn : t.settings.soundOff}</span>
              </button>
            </div>

            {/* Test Sound & Enable Browser Notifications */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1 border-t border-border-clinical/60">
              <button
                type="button"
                onClick={handleTestSound}
                className="inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-xl bg-clinical-600 hover:bg-clinical-700 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                <Volume2 size={15} />
                <span>{t.settings.testSoundBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleRequestNotifications}
                disabled={notifPermission === 'unsupported' || pushBusy}
                className="inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-xl border border-border-clinical bg-surface hover:bg-clinical-50 text-ink text-xs font-bold cursor-pointer transition-colors disabled:opacity-50"
              >
                <BellRing size={15} className="text-clinical-600" />
                <span>{pushBusy ? t.push.subscribing : t.settings.enableNotifBtn}</span>
              </button>

              {pushSubscribed && (
                <button
                  type="button"
                  onClick={() => void onDisablePush()}
                  disabled={pushBusy}
                  className="inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-800 text-xs font-bold cursor-pointer transition-colors disabled:opacity-50"
                >
                  <span>{t.push.unsubscribeBtn}</span>
                </button>
              )}
            </div>

            {testPhase !== 'idle' && (
              <p className="text-xs font-bold text-clinical-700">
                {testPhase === 'ok' ? t.settings.testingOk : t.settings.testingHelp}
              </p>
            )}

            <p className="text-xs text-ink-muted font-medium">{notifStatusLabel}</p>

            {/* VAPID Public Key & Push Function Name */}
            <div className="space-y-3 pt-3 border-t border-border-clinical/60">
              <div className="space-y-1">
                <label htmlFor="vapid-public-key" className="block text-xs font-bold text-ink">
                  {t.settings.vapidPublicKeyLabel}
                </label>
                <input
                  id="vapid-public-key"
                  type="text"
                  dir="ltr"
                  value={vapidPublicKey}
                  onChange={(e) => setVapidPublicKey(e.target.value)}
                  placeholder={t.settings.vapidPublicKeyPlaceholder}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-border-clinical bg-surface font-mono-tabular text-xs text-ink focus:outline-none focus:ring-2 focus:ring-clinical-600"
                />
                <p className="text-[11px] text-ink-muted">{t.settings.vapidHint}</p>
              </div>

              <div className="space-y-1">
                <label htmlFor="push-fn-name" className="block text-xs font-bold text-ink">
                  {t.settings.pushFunctionLabel}
                </label>
                <input
                  id="push-fn-name"
                  type="text"
                  dir="ltr"
                  value={pushFunctionName}
                  onChange={(e) => setPushFunctionName(e.target.value)}
                  placeholder={DEFAULT_PUSH_FUNCTION_NAME}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-border-clinical bg-surface font-mono-tabular text-xs text-ink focus:outline-none focus:ring-2 focus:ring-clinical-600"
                />
              </div>
            </div>
          </div>

          {/* SQL Table Reference */}
          <details className="rounded-xl bg-surface-subtle border border-border-clinical p-3.5 text-xs">
            <summary className="font-bold text-ink cursor-pointer">
              {t.settings.sqlTitle}
            </summary>
            <p className="text-ink-muted mt-2 mb-2">{t.settings.sqlHint}</p>
            <pre
              dir="ltr"
              className="bg-ink text-slate-100 rounded-lg p-3 overflow-x-auto font-mono-tabular text-[11px] leading-relaxed"
            >{`create table if not exists public.family_status (
  family_code text primary key,
  payload jsonb not null,
  updated_at timestamptz default now()
);
alter publication supabase_realtime add table public.family_status;`}</pre>
          </details>

          <details className="rounded-xl bg-surface-subtle border border-border-clinical p-3.5 text-xs">
            <summary className="font-bold text-ink cursor-pointer">
              {t.settings.pushSqlTitle}
            </summary>
            <p className="text-ink-muted mt-2 mb-2">{t.settings.pushSqlHint}</p>
            <pre
              dir="ltr"
              className="bg-ink text-slate-100 rounded-lg p-3 overflow-x-auto font-mono-tabular text-[11px] leading-relaxed"
            >{`create table if not exists public.push_subscriptions (
  endpoint text primary key,
  family_code text not null,
  member_id text not null,
  member_name text not null default '',
  member_name_ar text not null default '',
  subscription jsonb not null,
  user_agent text default '',
  updated_at timestamptz not null default now()
);
create index if not exists idx_push_subscriptions_family_code
  on public.push_subscriptions (family_code);`}</pre>
          </details>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border-clinical/60">
            <button
              type="button"
              onClick={handleClearKey}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-border-clinical bg-surface hover:bg-surface-subtle text-ink-muted hover:text-ink font-bold text-sm cursor-pointer transition-colors"
            >
              {t.settings.clearKeyBtn}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-border-clinical bg-surface hover:bg-surface-subtle text-ink font-bold text-sm cursor-pointer transition-colors"
              >
                {t.settings.closeBtn}
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-xl bg-clinical-600 hover:bg-clinical-700 text-white font-bold text-sm cursor-pointer transition-colors"
              >
                {t.settings.saveBtn}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
