import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  Copy,
  Crosshair,
  ExternalLink,
  Lock,
  MapPin,
  Plus,
  Radio,
  Shield,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  ActivityLogItem,
  FamilyMember,
  Language,
  LocationPrivacy,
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

interface FamilyRadarViewProps {
  t: Translations;
  lang: Language;
  familyCode: string;
  members: FamilyMember[];
  activeMemberId: string;
  activityLog: ActivityLogItem[];
  onSelectActiveMember: (id: string) => void;
  onTogglePrivacy: (memberId: string, privacy: LocationPrivacy) => void;
  onSendReminder: (memberId: string) => void;
  onSendAllWaitingReminders: () => void;
  onAddMember: (name: string, roleKeyOrCustom: string) => void;
  onRemoveMember: (memberId: string) => void;
  onSyncLatestForLocate?: () => Promise<FamilyMember[]>;
}

type LocateLookupState =
  | { status: 'allowed'; member: FamilyMember }
  | { status: 'blocked'; memberId: string }
  | { status: 'unavailable'; memberId: string };

export function FamilyRadarView({
  t,
  lang,
  familyCode,
  members,
  activeMemberId,
  activityLog,
  onSelectActiveMember,
  onTogglePrivacy,
  onSendReminder,
  onSendAllWaitingReminders,
  onAddMember,
  onRemoveMember,
  onSyncLatestForLocate,
}: FamilyRadarViewProps) {
  const [copied, setCopied] = useState(false);
  const [showAddForm, setShowAddForm] = useState(() => members.length === 0);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<string>('mother');
  const [selectedRadarMemberId, setSelectedRadarMemberId] = useState<string | null>(null);
  const [locatingMemberId, setLocatingMemberId] = useState<string | null>(null);
  const [locateResults, setLocateResults] = useState<Record<string, LocateLookupState>>({});
  const [memberToRemove, setMemberToRemove] = useState<FamilyMember | null>(null);

  useEffect(() => {
    if (!memberToRemove) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMemberToRemove(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [memberToRemove]);

  const handleConfirmRemoveMember = () => {
    if (!memberToRemove) return;
    const targetId = memberToRemove.id;
    setMemberToRemove(null);
    if (selectedRadarMemberId === targetId) {
      setSelectedRadarMemberId(null);
    }
    setLocateResults((prev) => {
      if (!(targetId in prev)) return prev;
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    onRemoveMember(targetId);
  };

  const handleLocateMember = async (memberId: string) => {
    setLocatingMemberId(memberId);
    let latestMembers = members;
    if (onSyncLatestForLocate) {
      try {
        latestMembers = await onSyncLatestForLocate();
      } catch {
        latestMembers = members;
      }
    }
    setLocatingMemberId(null);

    const target = latestMembers.find((m) => m.id === memberId);
    if (!target) return;

    const sharingPermitted =
      target.status === 'help' ||
      (typeof target.locationSharingEnabled === 'boolean'
        ? target.locationSharingEnabled
        : target.privacy === 'always');

    if (!sharingPermitted) {
      setLocateResults((prev) => ({
        ...prev,
        [memberId]: { status: 'blocked', memberId },
      }));
      if (selectedRadarMemberId === memberId) {
        setSelectedRadarMemberId(null);
      }
      return;
    }

    if (!target.location) {
      setLocateResults((prev) => ({
        ...prev,
        [memberId]: { status: 'unavailable', memberId },
      }));
      return;
    }

    setSelectedRadarMemberId(target.id);
    setLocateResults((prev) => ({
      ...prev,
      [memberId]: { status: 'allowed', member: target },
    }));
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(familyCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSubmitMember = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddMember(trimmed, newRole);
    setNewName('');
    setShowAddForm(false);
  };

  // Compute relative radar positions (SVG viewBox 0 0 400 400, center 200,200)
  const radarNodes = useMemo(() => {
    const visibleCoords = members
      .filter((m) => canViewMemberLocation(m) && m.location)
      .map((m) => m.location!);

    const centerLat =
      visibleCoords.length > 0
        ? visibleCoords.reduce((sum, c) => sum + c.lat, 0) / visibleCoords.length
        : 30.0444;
    const centerLng =
      visibleCoords.length > 0
        ? visibleCoords.reduce((sum, c) => sum + c.lng, 0) / visibleCoords.length
        : 31.2357;

    return members.map((member, index) => {
      const canShow = canViewMemberLocation(member);
      let dx = 0;
      let dy = 0;

      if (canShow && member.location) {
        // Scale ~0.025 deg delta to ~130px radar radius
        const rawX = (member.location.lng - centerLng) * 4200;
        const rawY = -(member.location.lat - centerLat) * 4200;
        const dist = Math.hypot(rawX, rawY);
        if (dist > 140) {
          dx = (rawX / dist) * 135;
          dy = (rawY / dist) * 135;
        } else if (dist < 18) {
          // Slight offset so overlapping nodes stay readable
          const angle = (index / Math.max(members.length, 1)) * Math.PI * 2;
          dx = Math.cos(angle) * 46;
          dy = Math.sin(angle) * 46;
        } else {
          dx = rawX;
          dy = rawY;
        }
      } else {
        // Place privacy-protected or unlocated members on clean radial orbit
        const angle = (index / Math.max(members.length, 1)) * Math.PI * 2 - Math.PI / 4;
        dx = Math.cos(angle) * 95;
        dy = Math.sin(angle) * 95;
      }

      return {
        member,
        x: 200 + dx,
        y: 200 + dy,
        canShow,
      };
    });
  }, [members]);

  const waitingCount = members.filter((m) => m.status === 'waiting').length;

  return (
    <div className="space-y-6">
      {/* Header & Invite Code Bar */}
      <section className="bg-surface rounded-2xl border border-border-clinical p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-ink">{t.family.title}</h1>
          <p className="text-sm text-ink-muted">{t.family.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Family Code Card */}
          <div className="flex items-center gap-3 bg-surface-subtle border border-border-clinical rounded-xl px-4 py-2.5">
            <div>
              <span className="block text-[11px] font-semibold text-ink-muted">
                {t.family.inviteCodeLabel}
              </span>
              <span className="font-mono-tabular text-lg font-extrabold text-clinical-700 tracking-wider">
                {familyCode}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg bg-surface border border-border-clinical hover:border-clinical-600 text-ink font-bold text-xs cursor-pointer transition-colors"
            >
              {copied ? <Check size={15} className="text-emerald-700" /> : <Copy size={15} className="text-ink-muted" />}
              <span>{copied ? t.family.copied : t.family.copyCode}</span>
            </button>
          </div>

          {waitingCount > 0 && (
            <button
              type="button"
              onClick={onSendAllWaitingReminders}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm cursor-pointer transition-colors"
            >
              <Bell size={16} />
              <span>{t.family.sendAllRemindersBtn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-clinical-600 hover:bg-clinical-700 text-white font-bold text-sm cursor-pointer transition-colors"
          >
            <Plus size={18} />
            <span>{t.family.addMemberBtn}</span>
          </button>
        </div>
      </section>

      {/* Add Member Inline Form */}
      {showAddForm && (
        <form
          onSubmit={handleSubmitMember}
          className="bg-surface rounded-2xl border border-clinical-200 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
        >
          <div className="sm:col-span-5 space-y-1.5">
            <label htmlFor="new-member-name" className="block text-sm font-bold text-ink">
              {t.family.memberNameLabel}
            </label>
            <input
              id="new-member-name"
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={lang === 'ar' ? 'مثال: العم طارق' : 'e.g. Uncle Tarek'}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-border-clinical bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-clinical-600"
            />
          </div>

          <div className="sm:col-span-4 space-y-1.5">
            <label htmlFor="new-member-role" className="block text-sm font-bold text-ink">
              {t.family.memberRoleLabel}
            </label>
            <select
              id="new-member-role"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-border-clinical bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-clinical-600"
            >
              <option value="father">{t.family.rolePresets.father}</option>
              <option value="mother">{t.family.rolePresets.mother}</option>
              <option value="son">{t.family.rolePresets.son}</option>
              <option value="daughter">{t.family.rolePresets.daughter}</option>
              <option value="grandfather">{t.family.rolePresets.grandfather}</option>
              <option value="grandmother">{t.family.rolePresets.grandmother}</option>
              <option value="caregiver">{t.family.rolePresets.caregiver}</option>
            </select>
          </div>

          <div className="sm:col-span-3 flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-clinical-600 hover:bg-clinical-700 text-white font-bold text-sm cursor-pointer transition-colors"
            >
              {t.family.saveMember}
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              aria-label={t.family.cancel}
              className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-border-clinical hover:bg-surface-subtle text-ink-muted hover:text-ink flex items-center justify-center cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </form>
      )}

      {/* Main Split: Member Cards + Live Radar & Activity Log */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Family Member Cards */}
        <section className="xl:col-span-7 space-y-4">
          <h2 className="text-lg font-extrabold text-ink">{t.family.membersSection}</h2>

          {members.length === 0 && (
            <div className="bg-surface rounded-2xl border border-dashed border-border-clinical p-8 text-center space-y-2">
              <p className="text-base font-extrabold text-ink">{t.empty.title}</p>
              <p className="text-sm text-ink-muted">{t.empty.familyHint}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {members.map((member) => {
              const isActive = member.id === activeMemberId;
              const isRadarSelected = member.id === selectedRadarMemberId;
              const locationVisible = canViewMemberLocation(member);
              const mapsUrl = locationVisible ? buildGoogleMapsUrl(member.location) : null;

              return (
                <article
                  key={member.id}
                  className={`bg-surface rounded-2xl border p-5 shadow-sm flex flex-col justify-between gap-4 transition-colors ${
                    member.status === 'help'
                      ? 'border-red-400 bg-red-50/35'
                      : isRadarSelected || isActive
                        ? 'border-clinical-600'
                        : 'border-border-clinical'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Name & Active Button */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-extrabold text-ink truncate">
                            {getMemberDisplayName(member, lang)}
                          </h3>
                          <button
                            type="button"
                            onClick={() => setMemberToRemove(member)}
                            disabled={members.length <= 1}
                            title={
                              members.length <= 1
                                ? t.family.removeLastMemberHint
                                : `${t.family.removeMemberBtn}: ${getMemberDisplayName(member, lang)}`
                            }
                            aria-label={`${t.family.removeMemberBtn}: ${getMemberDisplayName(member, lang)}`}
                            className="inline-flex items-center gap-1 min-h-[28px] px-2 py-0.5 rounded-lg border border-border-clinical bg-surface-subtle hover:bg-red-50 hover:border-red-300 text-ink-muted hover:text-red-700 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-surface-subtle disabled:hover:border-border-clinical disabled:hover:text-ink-muted shrink-0"
                          >
                            <Trash2 size={12} className="shrink-0" />
                            <span>{t.family.removeMemberBtn}</span>
                          </button>
                        </div>
                        <p className="text-xs font-semibold text-ink-muted">
                          {getMemberDisplayRole(member, lang)} · {t.family.lastUpdated}:{' '}
                          <span className="tabular-nums text-ink">
                            {formatRelativeTime(member.lastCheckIn, lang, t)}
                          </span>
                        </p>
                      </div>

                      {isActive ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-clinical-700 bg-clinical-50 border border-clinical-200 px-2.5 py-1 rounded-md whitespace-nowrap shrink-0">
                          <UserCheck size={13} />
                          <span>{t.family.activeTag}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectActiveMember(member.id)}
                          className="text-xs font-bold text-clinical-700 hover:text-clinical-800 bg-surface-subtle hover:bg-clinical-50 border border-border-clinical px-2.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                        >
                          {t.family.setActiveBtn}
                        </button>
                      )}
                    </div>

                    {/* Status Badge */}
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={member.status} t={t} size="sm" />
                      {member.reminderPending && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                          <Bell size={13} />
                          <span>{t.family.reminderSentTag}</span>
                        </span>
                      )}
                    </div>

                    {/* Privacy Toggle */}
                    <div className="space-y-1.5 pt-1">
                      <span className="block text-xs font-semibold text-ink-muted">
                        {t.family.privacyLabel}
                      </span>
                      <div className="grid grid-cols-2 gap-1 p-1 bg-surface-subtle rounded-xl border border-border-clinical">
                        <button
                          type="button"
                          onClick={() => onTogglePrivacy(member.id, 'always')}
                          className={`min-h-[36px] px-2 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                            member.privacy === 'always'
                              ? 'bg-surface text-clinical-700 shadow-sm'
                              : 'text-ink-muted hover:text-ink'
                          }`}
                        >
                          {t.family.privacyAlways}
                        </button>
                        <button
                          type="button"
                          onClick={() => onTogglePrivacy(member.id, 'emergency')}
                          className={`min-h-[36px] px-2 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                            member.privacy === 'emergency'
                              ? 'bg-surface text-ink shadow-sm'
                              : 'text-ink-muted hover:text-ink'
                          }`}
                        >
                          {t.family.privacyEmergency}
                        </button>
                      </div>
                    </div>

                    {/* On-Demand Locate Member Lookup Result */}
                    {locateResults[member.id] && (() => {
                      const result = locateResults[member.id];
                      if (result.status === 'blocked' || !canViewMemberLocation(member)) {
                        return (
                          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-950 flex items-start gap-2">
                            <Lock size={14} className="text-amber-700 shrink-0 mt-0.5" />
                            <span className="font-semibold">{t.family.locateBlockedNotice}</span>
                          </div>
                        );
                      }
                      if (result.status === 'unavailable' || !member.location) {
                        return (
                          <div className="rounded-xl bg-surface-subtle border border-border-clinical px-3 py-2.5 text-xs text-ink-muted">
                            {t.family.locateUnavailableNotice}
                          </div>
                        );
                      }
                      const latestMaps = buildGoogleMapsUrl(member.location);
                      return (
                        <div className="rounded-xl bg-clinical-50 border border-clinical-200 px-3 py-2.5 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-clinical-800 flex items-center gap-1">
                              <Crosshair size={13} className="text-clinical-600" />
                              <span>{t.family.locateAllowedTitle}</span>
                            </span>
                            <span className="text-[11px] font-semibold text-clinical-700">
                              {t.family.focusedOnRadar}
                            </span>
                          </div>
                          <p className="font-mono-tabular text-ink">
                            {t.family.coordinatesLabel}: {member.location.lat.toFixed(5)},{' '}
                            {member.location.lng.toFixed(5)}
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                            <span className="text-clinical-700 tabular-nums">
                              {t.family.locatedAtLabel}:{' '}
                              {formatExactTime(member.location.updatedAt, lang)} (
                              {formatRelativeTime(member.location.updatedAt, lang, t)})
                            </span>
                            {latestMaps && (
                              <a
                                href={latestMaps}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-bold text-clinical-800 underline underline-offset-4"
                              >
                                <MapPin size={12} />
                                <span>{t.family.openMaps}</span>
                                <ExternalLink size={11} />
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Card Footer Actions: Locate Member, Maps Link & Reminder */}
                  <div className="pt-3 border-t border-border-clinical/60 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleLocateMember(member.id)}
                        disabled={locatingMemberId === member.id}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-clinical-600 hover:bg-clinical-700 text-white font-bold text-xs cursor-pointer transition-colors disabled:opacity-60"
                      >
                        <Crosshair
                          size={14}
                          className={locatingMemberId === member.id ? 'animate-spin' : ''}
                        />
                        <span>
                          {locatingMemberId === member.id
                            ? t.family.locatingMember
                            : t.family.locateMemberBtn}
                        </span>
                      </button>

                      {mapsUrl && (
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-clinical-700 hover:text-clinical-800 underline underline-offset-4"
                        >
                          <ExternalLink size={12} className="shrink-0" />
                          <span>{t.family.openMaps}</span>
                        </a>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onSendReminder(member.id)}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-border-clinical bg-surface hover:bg-amber-50 hover:border-amber-300 text-ink font-bold text-xs cursor-pointer transition-colors"
                    >
                      <Bell size={14} className="text-amber-700 shrink-0" />
                      <span>{t.family.sendReminderBtn}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Live Radar Map & Activity Log */}
        <aside className="xl:col-span-5 space-y-6">
          {/* Interactive Live Radar */}
          <div className="bg-surface rounded-2xl border border-border-clinical p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-ink flex items-center gap-2">
                  <Radio size={18} className="text-clinical-600" />
                  <span>{t.family.radarTitle}</span>
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">{t.family.radarSubtitle}</p>
              </div>
              <span className="text-xs font-mono-tabular font-bold text-clinical-700 bg-clinical-50 border border-clinical-200 px-2 py-1 rounded-md">
                {members.length}
              </span>
            </div>

            <div className="relative rounded-2xl bg-[#0B161C] border border-clinical-800/80 overflow-hidden p-3">
              <svg
                viewBox="0 0 400 400"
                className="w-full max-w-[380px] mx-auto block"
                role="img"
                aria-label={t.family.radarTitle}
              >
                <defs>
                  <radialGradient id="radarGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#246279" stopOpacity="0.28" />
                    <stop offset="70%" stopColor="#246279" stopOpacity="0.07" />
                    <stop offset="100%" stopColor="#0B161C" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Radar Surface */}
                <circle cx="200" cy="200" r="175" fill="url(#radarGlow)" />

                {/* Concentric Distance Rings */}
                <circle cx="200" cy="200" r="55" fill="none" stroke="#1E3540" strokeWidth="1" />
                <circle cx="200" cy="200" r="110" fill="none" stroke="#1E3540" strokeWidth="1" />
                <circle
                  cx="200"
                  cy="200"
                  r="165"
                  fill="none"
                  stroke="#2C4A58"
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                />

                {/* Crosshairs */}
                <line x1="25" y1="200" x2="375" y2="200" stroke="#1E3540" strokeWidth="1" />
                <line x1="200" y1="25" x2="200" y2="375" stroke="#1E3540" strokeWidth="1" />

                {/* Sweep Sector */}
                <g className="radar-sweep-arm">
                  <path
                    d="M200,200 L200,35 A165,165 0 0,1 316,83 Z"
                    fill="#4F97B0"
                    fillOpacity="0.11"
                  />
                  <line
                    x1="200"
                    y1="200"
                    x2="200"
                    y2="35"
                    stroke="#7CB9CD"
                    strokeOpacity="0.45"
                    strokeWidth="1.5"
                  />
                </g>

                {/* Compass Labels */}
                <text x="200" y="18" textAnchor="middle" fill="#8FAAB6" fontSize="11" fontWeight="700">
                  {lang === 'ar' ? 'ش' : 'N'}
                </text>
                <text x="200" y="392" textAnchor="middle" fill="#8FAAB6" fontSize="11" fontWeight="700">
                  {lang === 'ar' ? 'ج' : 'S'}
                </text>
                <text x="386" y="204" textAnchor="middle" fill="#8FAAB6" fontSize="11" fontWeight="700">
                  {lang === 'ar' ? 'ق' : 'E'}
                </text>
                <text x="14" y="204" textAnchor="middle" fill="#8FAAB6" fontSize="11" fontWeight="700">
                  {lang === 'ar' ? 'غ' : 'W'}
                </text>

                {/* Center Hub */}
                <circle cx="200" cy="200" r="6" fill="#4F97B0" />
                <text x="200" y="218" textAnchor="middle" fill="#BBD4DF" fontSize="10">
                  {t.family.radarCenterLabel}
                </text>

                {/* Family Member Pins */}
                {radarNodes.map(({ member, x, y, canShow }) => {
                  const color =
                    member.status === 'help'
                      ? '#ef4444'
                      : member.status === 'ok'
                        ? '#16a34a'
                        : '#4F97B0';

                  const isSelected = member.id === selectedRadarMemberId;
                  const shortName = getMemberDisplayName(member, lang).split(' ').slice(0, 2).join(' ');

                  return (
                    <g
                      key={member.id}
                      onClick={() =>
                        setSelectedRadarMemberId((prev) =>
                          prev === member.id ? null : member.id
                        )
                      }
                      className="cursor-pointer"
                    >
                      {member.status === 'help' && (
                        <circle
                          cx={x}
                          cy={y}
                          r="18"
                          fill="#ef4444"
                          fillOpacity="0.25"
                          stroke="#ef4444"
                          strokeWidth="1.5"
                        />
                      )}
                      {isSelected && (
                        <circle
                          cx={x}
                          cy={y}
                          r="15"
                          fill="none"
                          stroke="#7CB9CD"
                          strokeWidth="2"
                        />
                      )}
                      <circle
                        cx={x}
                        cy={y}
                        r="9"
                        fill={color}
                        stroke="#0B161C"
                        strokeWidth="2.5"
                      />
                      {!canShow && (
                        <circle cx={x} cy={y} r="3" fill="#ffffff" />
                      )}
                      <rect
                        x={x - 42}
                        y={y + 13}
                        width="84"
                        height="18"
                        rx="4"
                        fill="#102029"
                        fillOpacity="0.92"
                      />
                      <text
                        x={x}
                        y={y + 25}
                        textAnchor="middle"
                        fill="#F4F7F8"
                        fontSize="10"
                        fontWeight="700"
                      >
                        {shortName}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Selected Member Radar Info Overlay */}
              {selectedRadarMemberId && (() => {
                const selected = members.find((m) => m.id === selectedRadarMemberId);
                if (!selected) return null;
                const maps = canViewMemberLocation(selected)
                  ? buildGoogleMapsUrl(selected.location)
                  : null;
                return (
                  <div className="mt-2 rounded-xl bg-[#11212A] border border-clinical-700 px-3.5 py-2.5 text-white flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">
                        {getMemberDisplayName(selected, lang)}
                      </p>
                      <p className="text-xs text-clinical-200">
                        {t.status[selected.status]} ·{' '}
                        {formatRelativeTime(selected.lastCheckIn, lang, t)}
                      </p>
                    </div>
                    {maps ? (
                      <a
                        href={maps}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-clinical-300 hover:text-white whitespace-nowrap"
                      >
                        <MapPin size={13} />
                        <span>{t.family.openMaps}</span>
                      </a>
                    ) : (
                      <Shield size={16} className="text-clinical-300 shrink-0" />
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Live Activity Log */}
          <div className="bg-surface rounded-2xl border border-border-clinical p-5 sm:p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-extrabold text-ink">{t.family.activityTitle}</h2>
            {activityLog.length === 0 ? (
              <p className="text-sm text-ink-muted">{t.family.noActivity}</p>
            ) : (
              <ul className="divide-y divide-border-clinical/60 max-h-[340px] overflow-y-auto pr-1">
                {activityLog.slice(0, 15).map((entry) => {
                  const dotColor =
                    entry.type === 'help_triggered'
                      ? 'bg-red-600'
                      : entry.type === 'reminder_sent'
                        ? 'bg-amber-500'
                        : entry.type === 'location_updated'
                          ? 'bg-clinical-600'
                          : entry.type === 'member_removed'
                            ? 'bg-slate-400'
                            : 'bg-emerald-600';
                  return (
                    <li key={entry.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${dotColor}`}
                          aria-hidden="true"
                        />
                        <div className="text-sm">
                          <span className="font-bold text-ink">
                            {lang === 'ar' ? entry.memberNameAr : entry.memberName}
                          </span>{' '}
                          <span className="text-ink-muted">{t.activity[entry.type]}</span>
                        </div>
                      </div>
                      <span className="text-xs text-ink-muted whitespace-nowrap shrink-0 tabular-nums">
                        {formatExactTime(entry.timestamp, lang)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {/* Confirm Member Removal Modal */}
      {memberToRemove && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-member-dialog-title"
          onClick={() => setMemberToRemove(null)}
        >
          <div
            className="w-full max-w-md bg-surface rounded-2xl border border-border-clinical shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
                <AlertTriangle size={20} className="text-red-600" />
              </div>
              <div className="space-y-1 min-w-0">
                <h3
                  id="remove-member-dialog-title"
                  className="text-lg font-extrabold text-ink"
                >
                  {t.family.removeConfirmTitle}
                </h3>
                <p className="text-sm font-bold text-clinical-700 truncate">
                  {getMemberDisplayName(memberToRemove, lang)} ({getMemberDisplayRole(memberToRemove, lang)})
                </p>
                <p className="text-xs text-ink-muted leading-relaxed">
                  {t.family.removeConfirmDesc}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setMemberToRemove(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-border-clinical bg-surface hover:bg-surface-subtle text-ink font-bold text-sm cursor-pointer transition-colors"
              >
                {t.family.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmRemoveMember}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Trash2 size={15} />
                <span>{t.family.removeConfirmAction}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
