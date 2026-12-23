import type {
  AppSettings,
  FamilyPayload,
  SupabaseClientLike,
  SupabaseRealtimeChannel,
} from '../types';

export const DEFAULT_SUPABASE_URL = 'https://cxyarnaxdcvcpzhqanip.supabase.co';

const SETTINGS_STORAGE_KEY = 'ana_kwayes_settings_v1';
const DATA_STORAGE_PREFIX = 'ana_kwayes_family_data_v1_';
const ACTIVE_MEMBER_STORAGE_KEY = 'ana_kwayes_active_member_v1';
const PREFS_STORAGE_KEY = 'ana_kwayes_ui_prefs_v1';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateFamilyCode(): string {
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return `AK-${suffix}`;
}

export function createEmptyFamilyPayload(familyCode: string): FamilyPayload {
  return {
    familyCode: familyCode.trim().toUpperCase(),
    lastUpdated: new Date().toISOString(),
    members: [],
    activityLog: [],
  };
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      return {
        supabaseUrl: (parsed.supabaseUrl || DEFAULT_SUPABASE_URL).trim(),
        supabaseKey: (parsed.supabaseKey || '').trim(),
        familyCode: (parsed.familyCode || '').trim().toUpperCase(),
        vapidPublicKey: (parsed.vapidPublicKey || '').trim(),
        pushFunctionName: (parsed.pushFunctionName || 'send-family-push').trim(),
      };
    }
  } catch {
    // Ignore malformed localStorage
  }
  return {
    supabaseUrl: DEFAULT_SUPABASE_URL,
    supabaseKey: '',
    familyCode: '',
    vapidPublicKey: '',
    pushFunctionName: 'send-family-push',
  };
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function getDataStorageKey(familyCode: string): string {
  return `${DATA_STORAGE_PREFIX}${familyCode.trim().toUpperCase()}`;
}

export function loadLocalFamilyPayload(familyCode: string): FamilyPayload {
  const code = familyCode.trim().toUpperCase();
  if (!code) {
    return createEmptyFamilyPayload('');
  }
  try {
    const raw = localStorage.getItem(getDataStorageKey(code));
    if (raw) {
      const parsed = JSON.parse(raw) as FamilyPayload;
      if (parsed && Array.isArray(parsed.members)) {
        return {
          ...parsed,
          familyCode: code,
          members: parsed.members.map((m) => ({
            ...m,
            locationSharingEnabled:
              typeof m.locationSharingEnabled === 'boolean'
                ? m.locationSharingEnabled
                : m.privacy === 'always',
          })),
          activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : [],
        };
      }
    }
  } catch {
    // Fall back to empty payload
  }
  return createEmptyFamilyPayload(code);
}

export function saveLocalFamilyPayload(payload: FamilyPayload): void {
  const code = payload.familyCode.trim().toUpperCase();
  if (!code) return;
  try {
    localStorage.setItem(getDataStorageKey(code), JSON.stringify({ ...payload, familyCode: code }));
  } catch {
    // Ignore storage errors
  }
}

export function loadActiveMemberId(): string {
  try {
    return localStorage.getItem(ACTIVE_MEMBER_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveActiveMemberId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_MEMBER_STORAGE_KEY, id);
  } catch {
    // Ignore
  }
}

export function loadUiPrefs(): {
  lang: 'ar' | 'en';
  largeText: boolean;
  soundEnabled: boolean;
} {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        lang?: string;
        largeText?: boolean;
        soundEnabled?: boolean;
      };
      return {
        lang: parsed.lang === 'en' ? 'en' : 'ar',
        largeText: Boolean(parsed.largeText),
        soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      };
    }
  } catch {
    // Ignore
  }
  return { lang: 'ar', largeText: false, soundEnabled: true };
}

export function saveUiPrefs(prefs: {
  lang: 'ar' | 'en';
  largeText: boolean;
  soundEnabled: boolean;
}): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore
  }
}

export function createSupabaseClientSafe(
  url: string,
  anonKey: string
): SupabaseClientLike | null {
  if (!url || !anonKey || typeof window === 'undefined') return null;
  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    return null;
  }
  try {
    return window.supabase.createClient(url.trim(), anonKey.trim(), {
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
  } catch {
    return null;
  }
}

export async function fetchFamilyStatusFromSupabase(
  client: SupabaseClientLike,
  familyCode: string
): Promise<{ payload: FamilyPayload | null; error: string | null }> {
  const code = familyCode.trim().toUpperCase();
  if (!code) {
    return { payload: null, error: null };
  }
  try {
    const { data, error } = await client
      .from('family_status')
      .select('payload, updated_at')
      .eq('family_code', code)
      .maybeSingle();

    if (error) {
      return { payload: null, error: error.message };
    }
    if (data && data.payload && Array.isArray(data.payload.members)) {
      return { payload: data.payload, error: null };
    }
    return { payload: null, error: null };
  } catch (err) {
    return {
      payload: null,
      error: err instanceof Error ? err.message : 'Unknown Supabase fetch error',
    };
  }
}

export async function upsertFamilyStatusToSupabase(
  client: SupabaseClientLike,
  payload: FamilyPayload
): Promise<{ ok: boolean; error: string | null }> {
  const code = payload.familyCode.trim().toUpperCase();
  if (!code) {
    return { ok: false, error: 'Missing family code.' };
  }
  try {
    const { error } = await client.from('family_status').upsert(
      {
        family_code: code,
        payload: { ...payload, familyCode: code },
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'family_code' }
    );
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true, error: null };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unknown Supabase upsert error',
    };
  }
}

export function subscribeToFamilyStatus(
  client: SupabaseClientLike,
  familyCode: string,
  onRemoteUpdate: (payload: FamilyPayload) => void,
  onStatusChange?: (status: string) => void
): SupabaseRealtimeChannel | null {
  try {
    const channel = client
      .channel(`family_status_${familyCode}_${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'family_status',
          filter: `family_code=eq.${familyCode}`,
        },
        (change) => {
          const nextPayload = change?.new?.payload;
          if (nextPayload && Array.isArray(nextPayload.members)) {
            onRemoteUpdate(nextPayload);
          }
        }
      )
      .subscribe((status) => {
        if (onStatusChange) onStatusChange(status);
      });
    return channel;
  } catch {
    return null;
  }
}
