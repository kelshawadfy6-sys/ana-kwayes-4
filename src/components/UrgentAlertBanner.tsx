import { AlertTriangle, CheckCircle2, MapPin } from 'lucide-react';
import type { FamilyMember, Language, Translations } from '../types';
import { buildGoogleMapsUrl, getMemberDisplayName, getMemberDisplayRole } from '../utils/helpers';

interface UrgentAlertBannerProps {
  helpMembers: FamilyMember[];
  lang: Language;
  t: Translations;
  onResolveHelp: (memberId: string) => void;
}

export function UrgentAlertBanner({
  helpMembers,
  lang,
  t,
  onResolveHelp,
}: UrgentAlertBannerProps) {
  if (helpMembers.length === 0) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="bg-red-700 text-white border-b-2 border-red-900"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col gap-2.5">
        {helpMembers.map((member) => {
          const mapsUrl = buildGoogleMapsUrl(member.location);
          return (
            <div
              key={member.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-red-800/80 border border-red-500/60 rounded-xl px-4 py-3"
            >
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white text-red-700 flex items-center justify-center shrink-0 urgent-pulse-ring">
                  <AlertTriangle size={22} />
                </div>
                <div>
                  <p className="text-base font-extrabold leading-snug">
                    {t.urgentBanner.title}{' '}
                    <span className="underline decoration-red-200 underline-offset-4">
                      {getMemberDisplayName(member, lang)}
                    </span>{' '}
                    <span className="text-red-100 font-semibold text-sm">
                      ({getMemberDisplayRole(member, lang)})
                    </span>
                  </p>
                  <p className="text-sm text-red-100">{t.urgentBanner.subtitle}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-white text-red-800 font-bold text-sm hover:bg-red-50 transition-colors whitespace-nowrap"
                  >
                    <MapPin size={16} />
                    <span>{t.urgentBanner.openLocation}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onResolveHelp(member.id)}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors whitespace-nowrap cursor-pointer"
                >
                  <CheckCircle2 size={16} />
                  <span>{t.urgentBanner.resolveBtn}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
