import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  MapPin,
  RefreshCw,
  Watch,
  XCircle,
} from 'lucide-react';
import type { FamilyMember, Language, Translations } from '../types';
import {
  canViewMemberLocation,
  formatRelativeTime,
  getMemberDisplayName,
  getMemberDisplayRole,
} from '../utils/helpers';
import { StatusBadge } from './StatusBadge';

interface SmartWatchViewProps {
  t: Translations;
  lang: Language;
  members: FamilyMember[];
  activeMember: FamilyMember | null;
  helpConfirmOpen: boolean;
  checkInFeedback: boolean;
  onSelectActiveMember: (id: string) => void;
  onImOk: () => void;
  onOpenHelpConfirm: () => void;
  onConfirmHelpNow: () => void;
  onCancelHelpConfirm: () => void;
  onResolveHelp: (id: string) => void;
  onOpenFamilyTab: () => void;
}

export function SmartWatchView({
  t,
  lang,
  members,
  activeMember,
  helpConfirmOpen,
  checkInFeedback,
  onSelectActiveMember,
  onImOk,
  onOpenHelpConfirm,
  onConfirmHelpNow,
  onCancelHelpConfirm,
  onResolveHelp,
  onOpenFamilyTab,
}: SmartWatchViewProps) {
  const [clockText, setClockText] = useState(() => {
    const now = new Date();
    return now.toTimeString().slice(0, 8);
  });
  const [batteryLevel, setBatteryLevel] = useState<number>(88);

  useEffect(() => {
    const timer = window.setInterval(() => {
      try {
        const now = new Date();
        setClockText(
          now.toLocaleTimeString('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
          })
        );
      } catch {
        setClockText(new Date().toTimeString().slice(0, 8));
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let mounted = true;
    try {
      const nav = navigator as Navigator & {
        getBattery?: () => Promise<{ level: number }>;
      };
      if (typeof nav.getBattery === 'function') {
        nav
          .getBattery()
          .then((bat) => {
            if (mounted && typeof bat?.level === 'number') {
              setBatteryLevel(Math.round(bat.level * 100));
            }
          })
          .catch(() => {
            // Keep default battery fallback
          });
      }
    } catch {
      // Ignore unsupported Battery API
    }
    return () => {
      mounted = false;
    };
  }, []);

  if (!activeMember) {
    return (
      <section className="max-w-lg mx-auto bg-surface rounded-2xl border border-border-clinical p-8 shadow-sm text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-clinical-50 border border-clinical-200 text-clinical-700 flex items-center justify-center">
          <Watch size={28} />
        </div>
        <h1 className="text-xl font-extrabold text-ink">{t.empty.title}</h1>
        <p className="text-sm text-ink-muted leading-relaxed">{t.empty.subtitle}</p>
        <button
          type="button"
          onClick={onOpenFamilyTab}
          className="min-h-[46px] px-5 py-2.5 rounded-xl bg-clinical-600 hover:bg-clinical-700 text-white font-bold text-sm cursor-pointer transition-colors"
        >
          {t.empty.addFirstBtn}
        </button>
      </section>
    );
  }

  const cycleWearer = () => {
    if (members.length <= 1) return;
    const idx = members.findIndex((m) => m.id === activeMember.id);
    const next = members[(idx + 1) % members.length];
    if (next) onSelectActiveMember(next.id);
  };

  const gpsShared = canViewMemberLocation(activeMember);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
      {/* Left/Center Showcase: Realistic Circular Smart Watch Hardware */}
      <section className="lg:col-span-6 flex flex-col items-center justify-center py-4">
        <div className="text-center mb-5 space-y-1">
          <h1 className="text-2xl font-extrabold text-ink">{t.watch.title}</h1>
          <p className="text-sm text-ink-muted">{t.watch.subtitle}</p>
        </div>

        {/* Watch Top Band */}
        <div className="w-36 h-10 rounded-t-2xl bg-gradient-to-b from-[#2A3B44] to-[#1D2B33] border-x border-t border-[#3B505B] shadow-inner" />

        {/* Watch Metallic Case + Digital Crown */}
        <div className="relative flex items-center justify-center">
          {/* Outer Titanium/Aluminum Circular Bezel */}
          <div className="relative w-[330px] h-[330px] sm:w-[370px] sm:h-[370px] rounded-full bg-gradient-to-br from-[#354852] via-[#1E2C34] to-[#0D171D] p-4 shadow-2xl border-4 border-[#415763]/80 flex items-center justify-center">
            {/* Inner Bezel Ring */}
            <div className="w-full h-full rounded-full bg-[#0B161C] border-2 border-[#1E333E] p-4 sm:p-5 flex flex-col items-center justify-between text-white overflow-hidden relative">
              {/* Top Watch Status Arc: Clock & Battery */}
              <div className="w-full flex flex-col items-center gap-0.5 pt-1">
                <div className="flex items-center gap-2 text-xs text-slate-300 font-mono-tabular">
                  <BatteryCharging size={14} className="text-emerald-400" />
                  <span>{batteryLevel}%</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-clinical-300 font-sans font-semibold">
                    {t.watch.syncedBadge}
                  </span>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold font-mono-tabular tracking-tight text-white">
                  {clockText}
                </div>
              </div>

              {/* Center Member & Live Status */}
              <div className="flex flex-col items-center text-center gap-1.5 px-2">
                <p className="text-sm sm:text-base font-extrabold text-white leading-tight truncate max-w-[220px]">
                  {getMemberDisplayName(activeMember, lang)}
                </p>

                <div
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    activeMember.status === 'ok'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/45'
                      : activeMember.status === 'help'
                        ? 'bg-red-500/30 text-red-200 border border-red-400/65'
                        : 'bg-amber-500/20 text-amber-200 border border-amber-500/45'
                  }`}
                >
                  <span>{t.status[activeMember.status]}</span>
                </div>

                <p className="text-[11px] text-slate-300 flex items-center gap-1">
                  <MapPin size={11} className="text-clinical-300 shrink-0" />
                  <span>
                    {gpsShared ? t.watch.locationShared : t.watch.locationEmergencyOnly}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {formatRelativeTime(activeMember.lastCheckIn, lang, t)}
                  </span>
                </p>
              </div>

              {/* Bottom Interactive Watch Buttons */}
              <div className="w-full max-w-[244px] pb-2">
                {helpConfirmOpen ? (
                  <div className="bg-red-950/95 border border-red-500 rounded-2xl p-2.5 text-center space-y-2">
                    <p className="text-xs font-extrabold text-red-100">
                      {t.watch.confirmTitle}
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={onConfirmHelpNow}
                        className="min-h-[44px] rounded-xl bg-red-600 hover:bg-red-500 text-white font-extrabold text-[11px] px-1.5 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                      >
                        <AlertTriangle size={14} />
                        <span>{t.watch.requestNowShort}</span>
                      </button>
                      <button
                        type="button"
                        onClick={onCancelHelpConfirm}
                        className="min-h-[44px] rounded-xl bg-white text-ink hover:bg-slate-200 font-extrabold text-[11px] px-1.5 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                      >
                        <XCircle size={14} />
                        <span>{t.watch.cancelShort}</span>
                      </button>
                    </div>
                  </div>
                ) : activeMember.status === 'help' ? (
                  <button
                    type="button"
                    onClick={() => onResolveHelp(activeMember.id)}
                    className="w-full min-h-[48px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-lg"
                  >
                    <CheckCircle2 size={16} />
                    <span>{t.mobile.markSafeBtn}</span>
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onImOk}
                      className="min-h-[54px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-extrabold text-xs px-2 py-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all shadow-md"
                    >
                      <CheckCircle2 size={18} />
                      <span>✓ {t.watch.imOkShort}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onOpenHelpConfirm}
                      className="min-h-[54px] rounded-2xl bg-red-600 hover:bg-red-500 active:scale-95 text-white font-extrabold text-xs px-2 py-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all shadow-md"
                    >
                      <AlertTriangle size={18} />
                      <span>🆘 {t.watch.needHelpShort}</span>
                    </button>
                  </div>
                )}

                {checkInFeedback && !helpConfirmOpen && (
                  <p className="text-[11px] font-bold text-emerald-400 text-center mt-1.5">
                    ✓ {t.watch.imOkShort}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Physical Digital Crown (Interactive Wearer Switcher) */}
          <button
            type="button"
            onClick={cycleWearer}
            title={t.watch.crownHint}
            aria-label={t.watch.crownHint}
            className="absolute -right-3.5 top-[34%] w-5 h-12 rounded-r-lg bg-gradient-to-b from-[#697F8A] via-[#CBD6DC] to-[#4A5E68] border border-[#2B3B44] shadow-md hover:brightness-110 active:scale-95 cursor-pointer transition-all flex flex-col justify-evenly items-center py-1.5"
          >
            <span className="w-3 h-[1.5px] bg-[#2B3B44] rounded" />
            <span className="w-3 h-[1.5px] bg-[#2B3B44] rounded" />
            <span className="w-3 h-[1.5px] bg-[#2B3B44] rounded" />
            <span className="w-3 h-[1.5px] bg-[#2B3B44] rounded" />
          </button>

          {/* Lower Side Button */}
          <div
            aria-hidden="true"
            className="absolute -right-2.5 top-[58%] w-2.5 h-8 rounded-r-md bg-[#2A3A43] border border-[#425864]"
          />
        </div>

        {/* Watch Bottom Band */}
        <div className="w-36 h-10 rounded-b-2xl bg-gradient-to-t from-[#2A3B44] to-[#1D2B33] border-x border-b border-[#3B505B] shadow-inner" />

        <button
          type="button"
          onClick={cycleWearer}
          className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-clinical-700 bg-clinical-50 border border-clinical-200 hover:bg-clinical-100 px-3.5 py-2 rounded-xl cursor-pointer transition-colors"
        >
          <RefreshCw size={14} />
          <span>{t.watch.crownHint}</span>
        </button>
      </section>

      {/* Right Column: Live Mirroring & Active Wearer Controls */}
      <aside className="lg:col-span-6 space-y-5">
        <div className="bg-surface rounded-2xl border border-border-clinical p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-clinical-50 border border-clinical-200 text-clinical-700 flex items-center justify-center shrink-0">
              <Watch size={20} />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-ink">
                {t.watch.liveMirrorTitle}
              </h2>
              <p className="text-xs text-ink-muted">{t.watch.watchModelLabel}</p>
            </div>
          </div>

          <p className="text-sm text-ink-muted leading-relaxed">{t.watch.liveMirrorDesc}</p>

          <div className="space-y-2 pt-2">
            <label
              htmlFor="watch-wearer-select"
              className="block text-xs font-bold text-ink-muted"
            >
              {t.watch.activeWearer}
            </label>
            <select
              id="watch-wearer-select"
              value={activeMember.id}
              onChange={(e) => onSelectActiveMember(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-border-clinical bg-surface-subtle text-ink font-bold text-sm focus:outline-none focus:ring-2 focus:ring-clinical-600"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {getMemberDisplayName(m, lang)} ({getMemberDisplayRole(m, lang)})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Live Synced Family Snapshot */}
        <div className="bg-surface rounded-2xl border border-border-clinical p-6 shadow-sm space-y-3">
          <h3 className="text-base font-extrabold text-ink">{t.mobile.familyPulse}</h3>
          <div className="divide-y divide-border-clinical/60">
            {members.map((member) => (
              <div key={member.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-sm text-ink truncate">
                    {getMemberDisplayName(member, lang)}
                  </p>
                  <p className="text-xs text-ink-muted tabular-nums">
                    {getMemberDisplayRole(member, lang)} ·{' '}
                    {formatRelativeTime(member.lastCheckIn, lang, t)}
                  </p>
                </div>
                <StatusBadge status={member.status} t={t} size="sm" />
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
