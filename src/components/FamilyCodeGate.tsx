import { useState } from 'react';
import { ArrowLeft, ArrowRight, KeyRound, Plus, Settings2, ShieldCheck } from 'lucide-react';
import type { Language, Translations } from '../types';
import { generateFamilyCode } from '../utils/familySync';

interface FamilyCodeGateProps {
  t: Translations;
  lang: Language;
  onConfirmCode: (familyCode: string) => void;
  onOpenSettings: () => void;
}

export function FamilyCodeGate({
  t,
  lang,
  onConfirmCode,
  onOpenSettings,
}: FamilyCodeGateProps) {
  const [codeInput, setCodeInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = codeInput.trim().toUpperCase();
    if (!normalized) {
      setError(t.onboarding.emptyError);
      return;
    }
    setError(null);
    onConfirmCode(normalized);
  };

  const handleCreateNew = () => {
    const freshCode = generateFamilyCode();
    setError(null);
    onConfirmCode(freshCode);
  };

  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <section className="max-w-lg mx-auto py-8 sm:py-14 px-1">
      <div className="bg-surface rounded-3xl border border-border-clinical shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-clinical-50 border border-clinical-200 text-clinical-700 flex items-center justify-center">
            <ShieldCheck size={28} />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold text-ink">{t.onboarding.title}</h1>
            <p className="text-sm text-ink-muted leading-relaxed">
              {t.onboarding.subtitle}
            </p>
          </div>
        </div>

        <form onSubmit={handleJoin} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="gate-family-code"
              className="flex items-center gap-1.5 text-sm font-bold text-ink"
            >
              <KeyRound size={15} className="text-clinical-600" />
              <span>{t.onboarding.codeLabel}</span>
            </label>
            <input
              id="gate-family-code"
              type="text"
              dir="ltr"
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value.toUpperCase());
                if (error) setError(null);
              }}
              placeholder={t.onboarding.codePlaceholder}
              autoFocus
              className="w-full min-h-[50px] px-4 py-2.5 rounded-xl border border-border-clinical bg-surface-subtle font-mono-tabular text-lg font-extrabold tracking-widest text-center text-ink focus:outline-none focus:ring-2 focus:ring-clinical-600"
            />
            {error && (
              <p className="text-xs font-bold text-red-700" role="alert">
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full min-h-[50px] px-5 py-2.5 rounded-xl bg-clinical-600 hover:bg-clinical-700 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <span>{t.onboarding.joinBtn}</span>
            <ArrowIcon size={18} />
          </button>
        </form>

        <div className="flex items-center gap-3 text-xs font-semibold text-ink-muted">
          <span className="h-px flex-1 bg-border-clinical" />
          <span>{t.onboarding.orLabel}</span>
          <span className="h-px flex-1 bg-border-clinical" />
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleCreateNew}
            className="w-full min-h-[48px] px-5 py-2.5 rounded-xl border border-clinical-300 bg-clinical-50 hover:bg-clinical-100 text-clinical-800 font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Plus size={18} />
            <span>{t.onboarding.createBtn}</span>
          </button>
          <p className="text-xs text-center text-ink-muted">{t.onboarding.createHint}</p>
        </div>

        <div className="pt-3 border-t border-border-clinical/60 text-center">
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-muted hover:text-clinical-700 cursor-pointer transition-colors"
          >
            <Settings2 size={14} />
            <span>{t.onboarding.settingsBtn}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
