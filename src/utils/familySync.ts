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

export function getEnvSupabaseConfig(): { url: string; anonKey: string } {
  const url =
    (import.meta.env.VITE_SUPABASE_URL || '').trim() ||
    (import.meta.env.NEXT_PUBLIC_SUPABASE_URL || '').trim() ||
    DEFAULT_SUPABASE_URL;
  const anonKey =
    (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim() ||
    (import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  return { url, anonKey };
}

export function loadSettings(): AppSettings {
  const envCfg = getEnvSupabaseConfig();
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      return {
        supabaseUrl: (envCfg.url || parsed.supabaseUrl || DEFAULT_SUPABASE_URL).trim(),
        supabaseKey: (envCfg.anonKey || parsed.supabaseKey || '').trim(),
        familyCode: (parsed.familyCode || '').trim().toUpperCase(),
        pushFunctionName: (parsed.pushFunctionName || 'send-family-push').trim(),
      };
    }
  } catch {
    // Ignore malformed localStorage
  }
  return {
    supabaseUrl: envCfg.url,
    supabaseKey: envCfg.anonKey,
    familyCode: '',
    pushFunctionName: 'send-family-push',
  };
}

/**
 * Merge locally saved members (added offline before connecting) into the remote Supabase payload
 * without resurrecting members that were explicitly deleted remotely.
 */
export function mergeLocalAndRemotePayloads(
  localData: FamilyPayload,
  remoteData: FamilyPayload
): { payload: FamilyPayload; needsUpload: boolean } {
  const code = remoteData.familyCode.trim().toUpperCase();
  const remoteMemberIds = new Set(remoteData.members.map((m) => m.id));

  // Track latest removal timestamp per member from remote activity log
  const remoteRemovedAt = new Map<string, number>();
  for (const act of remoteData.activityLog) {
    if (act.type === 'member_removed') {
      const ts = Date.parse(act.timestamp) || 0;
      const prev = remoteRemovedAt.get(act.memberId) || 0;
      if (ts > prev) remoteRemovedAt.set(act.memberId, ts);
    }
  }

  const localOnlyMembers = localData.members.filter((m) => {
    if (remoteMemberIds.has(m.id)) return false;
    const removedTs = remoteRemovedAt.get(m.id);
    if (removedTs !== undefined) {
      const localTs = Date.parse(m.lastCheckIn) || 0;
      if (localTs <= removedTs) return false;
    }
    return true;
  });

  const remoteActivityIds = new Set(remoteData.activityLog.map((a) => a.id));
  const localOnlyActivities = localData.activityLog.filter(
    (a) => !remoteActivityIds.has(a.id)
  );

  if (localOnlyMembers.length === 0 && localOnlyActivities.length === 0) {
    return { payload: remoteData, needsUpload: false };
  }

  const mergedActivity = [...localOnlyActivities, ...remoteData.activityLog]
    .sort((a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0))
    .slice(0, 40);

  return {
    payload: {
      familyCode: code,
      lastUpdated: new Date().toISOString(),
      members: [...remoteData.members, ...localOnlyMembers],
      activityLog: mergedActivity,
    },
    needsUpload: true,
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
