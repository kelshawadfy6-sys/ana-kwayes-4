import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  ExternalLink,
  LocateFixed,
  Lock,
  MapPin,
  ShieldAlert,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  ActivityLogItem,
  FamilyMember,
  Language,
  Translations,
} from '../types';
import {
  buildGoogleMapsUrl,
  canViewMemberLocation,
  formatExactTime,
  formatRelativeTime,
  getMemberDisplayName,
  getMemberDisplayRole,
} from '../utils/helpers';
import { StatusBadge } from './StatusBadge';

interface MobileAppViewProps {
  t: Translations;
  lang: Language;
  members: FamilyMember[];
  activeMember: FamilyMember | null;
  activityLog: ActivityLogItem[];
  helpConfirmOpen: boolean;
  checkInFeedback: boolean;
  isLocating: boolean;
  onSelectActiveMember: (id: string) => void;
  onImOk: () => void;
  onOpenHelpConfirm: () => void;
  onConfirmHelpNow: () => void;
  onCancelHelpConfirm: () => void;
  onResolveHelp: (id: string) => void;
  onRefreshLocation: () => void;
  onOpenFamilyTab: () => void;
}

export function MobileAppView({
  t,
  lang,
  members,
  activeMember,
  activityLog,
  helpConfirmOpen,
  checkInFeedback,
  isLocating,
  onSelectActiveMember,
  onImOk,
  onOpenHelpConfirm,
  onConfirmHelpNow,
  onCancelHelpConfirm,
  onResolveHelp,
  onRefreshLocation,
  onOpenFamilyTab,
}: MobileAppViewProps) {
  if (!activeMember) {
    return (
      <section className="max-w-lg mx-auto bg-surface rounded-2xl border border-border-clinical p-8 shadow-sm text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-clinical-50 border border-clinical-200 text-clinical-700 flex items-center justify-center">
          <Users size={28} />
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

  const locationVisible = canViewMemberLocation(activeMember);
  const mapsUrl = locationVisible ? buildGoogleMapsUrl(activeMember.location) : null;

  const okCount = members.filter((m) => m.status === 'ok').length;
  const waitingCount = members.filter((m) => m.status === 'waiting').length;
  const helpCount = members.filter((m) => m.status === 'help').length;

  const recentLogs = activityLog.slice(0, 5);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Primary Reassurance Console */}
      <section className="lg:col-span-7 bg-surface rounded-2xl border border-border-clinical p-5 sm:p-7 shadow-sm space-y-6">
        {/* Active Member Header + Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border-clinical/60">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-ink-muted">{t.mobile.activeProfile}</p>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">
                {getMemberDisplayName(activeMember, lang)}
              </h1>
              <span className="text-sm font-semibold text-clinical-700 bg-clinical-50 border border-clinical-200 px-2.5 py-0.5 rounded-md">
                {getMemberDisplayRole(activeMember, lang)}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1 sm:min-w-[200px]">
            <label
              htmlFor="active-member-select"
              className="text-xs font-semibold text-ink-muted"
            >
              {t.mobile.switchMember}
            </label>
            <select
              id="active-member-select"
              value={activeMember.id}
              onChange={(e) => onSelectActiveMember(e.target.value)}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-border-clinical bg-surface-subtle text-ink font-bold text-sm focus:outline-none focus:ring-2 focus:ring-clinical-600"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {getMemberDisplayName(m, lang)} ({getMemberDisplayRole(m, lang)})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Pending Check-in Reminder Notice */}
        {activeMember.reminderPending && (
          <div className="flex items-center gap-3 rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-amber-950">
            <Bell size={20} className="text-amber-700 shrink-0" />
            <div className="text-sm font-semibold">
              {t.mobile.reminderNoticeTitle}
              {activeMember.reminderMessage ? ` — ${activeMember.reminderMessage}` : ''}
            </div>
          </div>
        )}

        {/* Current Status & GPS Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-surface-subtle rounded-2xl border border-border-clinical p-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink-muted">{t.mobile.currentStatus}</p>
            <div>
              <StatusBadge status={activeMember.status} t={t} size="lg" />
            </div>
            <p className="text-sm text-ink-muted flex items-center gap-1.5 pt-1 tabular-nums">
              <Clock size={15} className="text-ink-muted shrink-0" />
              <span>{t.mobile.lastCheckIn}:</span>
              <strong className="text-ink">
                {formatRelativeTime(activeMember.lastCheckIn, lang, t)}
              </strong>
              <span className="text-ink-muted">
                ({formatExactTime(activeMember.lastCheckIn, lang)})
              </span>
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-ink-muted">{t.mobile.gpsLocation}</p>
              <button
                type="button"
                onClick={onRefreshLocation}
                disabled={isLocating}
                className="inline-flex items-center gap-1 text-xs font-bold text-clinical-700 hover:text-clinical-800 cursor-pointer disabled:opacity-60"
              >
                <LocateFixed size={14} className={isLocating ? 'animate-spin' : ''} />
                <span>{isLocating ? t.mobile.locating : t.mobile.refreshLocation}</span>
              </button>
            </div>

            {mapsUrl && activeMember.location ? (
              <div className="space-y-1.5">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-xl bg-surface border border-border-clinical hover:border-clinical-600 text-clinical-700 font-bold text-sm transition-colors"
                >
                  <MapPin size={16} className="shrink-0 text-clinical-600" />
                  <span>{t.mobile.openInMaps}</span>
                  <ExternalLink size={14} className="shrink-0" />
                </a>
                <p className="text-xs font-mono-tabular text-ink-muted">
                  {activeMember.location.lat.toFixed(4)}, {activeMember.location.lng.toFixed(4)}
                </p>
              </div>
            ) : activeMember.privacy === 'emergency' && activeMember.status !== 'help' ? (
              <div className="flex items-center gap-2 text-sm font-semibold text-ink bg-surface border border-border-clinical rounded-xl px-3 py-2.5">
                <Lock size={16} className="text-ink-muted shrink-0" />
                <span>{t.mobile.locationHiddenPrivacy}</span>
              </div>
            ) : (
              <p className="text-sm text-ink-muted py-2">{t.mobile.locationUnavailable}</p>
            )}

            <p className="text-xs text-ink-muted">
              {t.mobile.privacyPrefix}{' '}
              <strong className="text-ink">
                {activeMember.privacy === 'always'
                  ? t.family.privacyAlways
                  : t.family.privacyEmergency}
              </strong>
            </p>
          </div>
        </div>

        {/* Immediate Confirmation Toast */}
        {checkInFeedback && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl bg-emerald-600 text-white px-4 py-3.5 font-bold text-base shadow-sm"
          >
            <CheckCircle2 size={22} className="shrink-0" />
            <span>{t.mobile.imOkConfirmed}</span>
          </div>
        )}

        {/* Primary Action Area */}
        <div className="space-y-4">
          {/* 1. Giant "I'm OK" Button */}
          <button
            type="button"
            onClick={onImOk}
            className="w-full min-h-[124px] sm:min-h-[140px] rounded-2xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white px-6 py-5 flex items-center justify-between gap-4 shadow-sm transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
          >
            <div className="flex items-center gap-4 text-start">
              <div className="w-16 h-16 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                <CheckCircle2 size={38} />
              </div>
              <div className="space-y-1">
                <span className="block text-2xl sm:text-3xl font-extrabold leading-tight">
                  {t.mobile.imOkBtn}
                </span>
                <span className="block text-sm sm:text-base text-emerald-100 font-medium">
                  {t.mobile.imOkSub}
                </span>
              </div>
            </div>
          </button>

          {/* 2. Giant "Need Help" Button OR Two-Choice Confirmation OR Active Help Box */}
          {helpConfirmOpen ? (
            <div
              role="alertdialog"
              aria-live="assertive"
              className="w-full rounded-2xl bg-red-50 border-2 border-red-500 p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
                  <AlertTriangle size={26} />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg sm:text-xl font-extrabold text-red-950">
                    {t.mobile.confirmHelpTitle}
                  </h2>
                  <p className="text-sm font-medium text-red-800">
                    {t.mobile.confirmHelpDesc}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={onConfirmHelpNow}
                  className="w-full min-h-[60px] rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-base sm:text-lg flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
                >
                  <ShieldAlert size={22} />
                  <span>{t.mobile.requestNowBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={onCancelHelpConfirm}
                  className="w-full min-h-[60px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-base sm:text-lg flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <XCircle size={22} />
                  <span>{t.mobile.cancelHelpBtn}</span>
                </button>
              </div>
            </div>
          ) : activeMember.status === 'help' ? (
            <div className="w-full rounded-2xl bg-red-700 text-white p-5 sm:p-6 space-y-4">
              <div className="flex items-start gap-3">
                <ShieldAlert size={28} className="shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-xl font-extrabold">{t.mobile.helpActiveTitle}</h2>
                  <p className="text-sm text-red-100 mt-0.5">{t.mobile.helpActiveDesc}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onResolveHelp(activeMember.id)}
                className="w-full min-h-[56px] rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <CheckCircle2 size={22} />
                <span>{t.mobile.markSafeBtn}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenHelpConfirm}
              className="w-full min-h-[112px] sm:min-h-[126px] rounded-2xl bg-red-600 hover:bg-red-700 active:scale-[0.99] text-white px-6 py-5 flex items-center justify-between gap-4 shadow-sm transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-800"
            >
              <div className="flex items-center gap-4 text-start">
                <div className="w-16 h-16 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                  <AlertTriangle size={36} />
                </div>
                <div className="space-y-1">
                  <span className="block text-2xl sm:text-3xl font-extrabold leading-tight">
                    {t.mobile.needHelpBtn}
                  </span>
                  <span className="block text-sm sm:text-base text-red-100 font-medium">
                    {t.mobile.needHelpSub}
                  </span>
                </div>
              </div>
            </button>
          )}
        </div>
      </section>

      {/* Secondary Desktop Column: Family Pulse & Recent Activity */}
      <aside className="lg:col-span-5 space-y-6">
        {/* Family Circle Pulse */}
        <div className="bg-surface rounded-2xl border border-border-clinical p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users size={20} className="text-clinical-600" />
              <h2 className="text-lg font-extrabold text-ink">{t.mobile.familyPulse}</h2>
            </div>
            <button
              type="button"
              onClick={onOpenFamilyTab}
              className="text-sm font-bold text-clinical-700 hover:text-clinical-800 underline underline-offset-4 cursor-pointer"
            >
              {t.mobile.viewFamilyRadar}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
              <p className="text-2xl font-extrabold text-emerald-800 tabular-nums">{okCount}</p>
              <p className="text-xs font-semibold text-emerald-700 mt-0.5">{t.status.ok}</p>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
              <p className="text-2xl font-extrabold text-amber-800 tabular-nums">{waitingCount}</p>
              <p className="text-xs font-semibold text-amber-700 mt-0.5">{t.status.waiting}</p>
            </div>
            <div className="rounded-xl bg-red-50 border border-red-200 p-3">
              <p className="text-2xl font-extrabold text-red-800 tabular-nums">{helpCount}</p>
              <p className="text-xs font-semibold text-red-700 mt-0.5">{t.status.help}</p>
            </div>
          </div>

          <div className="divide-y divide-border-clinical/60">
            {members.map((member) => (
              <div
                key={member.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-bold text-ink truncate">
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

        {/* Recent Check-ins */}
        <div className="bg-surface rounded-2xl border border-border-clinical p-5 sm:p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-extrabold text-ink">{t.mobile.recentCheckins}</h2>
          {recentLogs.length === 0 ? (
            <p className="text-sm text-ink-muted">{t.family.noActivity}</p>
          ) : (
            <ul className="space-y-3">
              {recentLogs.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-3 text-sm pb-3 border-b border-border-clinical/60 last:border-b-0 last:pb-0"
                >
                  <div>
                    <span className="font-bold text-ink">
                      {lang === 'ar' ? item.memberNameAr : item.memberName}
                    </span>{' '}
                    <span className="text-ink-muted">{t.activity[item.type]}</span>
                  </div>
                  <span className="text-xs text-ink-muted whitespace-nowrap shrink-0 tabular-nums">
                    {formatRelativeTime(item.timestamp, lang, t)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
