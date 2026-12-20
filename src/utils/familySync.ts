import type {
  AppSettings,
  FamilyPayload,
  SupabaseClientLike,
  SupabaseRealtimeChannel,
} from '../types';

export const DEFAULT_SUPABASE_URL = 'https://cxyarnaxdcvcpzhqanip.supabase.co';
export const DEFAULT_FAMILY_CODE = 'KW-4829';

const SETTINGS_STORAGE_KEY = 'ana_kwayes_settings_v1';
const DATA_STORAGE_PREFIX = 'ana_kwayes_family_data_v1_';
const ACTIVE_MEMBER_STORAGE_KEY = 'ana_kwayes_active_member_v1';
const PREFS_STORAGE_KEY = 'ana_kwayes_ui_prefs_v1';

export function createInitialFamilyPayload(familyCode: string): FamilyPayload {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString();

  return {
    familyCode,
    lastUpdated: new Date(now).toISOString(),
    members: [
      {
        id: 'member_grandma',
        name: 'Grandma Fatma',
        nameAr: 'الجدة فاطمة',
        role: 'Grandmother',
        roleAr: 'الجدة',
        status: 'ok',
        lastCheckIn: minsAgo(14),
        privacy: 'always',
        locationSharingEnabled: true,
        location: {
          lat: 30.0444,
          lng: 31.2357,
          accuracy: 18,
          updatedAt: minsAgo(14),
        },
        reminderPending: false,
      },
      {
        id: 'member_father',
        name: 'Ahmed Hassan',
        nameAr: 'الأب أحمد',
        role: 'Father',
        roleAr: 'الأب',
        status: 'ok',
        lastCheckIn: minsAgo(42),
        privacy: 'always',
        locationSharingEnabled: true,
        location: {
          lat: 30.0561,
          lng: 31.2482,
          accuracy: 25,
          updatedAt: minsAgo(42),
        },
        reminderPending: false,
      },
      {
        id: 'member_mother',
        name: 'Nadia Samir',
        nameAr: 'الأم نادية',
        role: 'Mother',
        roleAr: 'الأم',
        status: 'waiting',
        lastCheckIn: minsAgo(235),
        privacy: 'emergency',
        locationSharingEnabled: false,
        location: {
          lat: 30.0332,
          lng: 31.2215,
          accuracy: 30,
          updatedAt: minsAgo(235),
        },
        reminderPending: false,
      },
      {
        id: 'member_son',
        name: 'Karim Ahmed',
        nameAr: 'الابن كريم',
        role: 'Son',
        roleAr: 'الابن',
        status: 'ok',
        lastCheckIn: minsAgo(8),
        privacy: 'always',
        locationSharingEnabled: true,
        location: {
          lat: 30.0628,
          lng: 31.2194,
          accuracy: 15,
          updatedAt: minsAgo(8),
        },
        reminderPending: false,
      },
    ],
    activityLog: [
      {
        id: 'act_seed_1',
        memberId: 'member_son',
        memberName: 'Karim Ahmed',
        memberNameAr: 'الابن كريم',
        type: 'checkin_ok',
        timestamp: minsAgo(8),
      },
      {
        id: 'act_seed_2',
        memberId: 'member_grandma',
        memberName: 'Grandma Fatma',
        memberNameAr: 'الجدة فاطمة',
        type: 'checkin_ok',
        timestamp: minsAgo(14),
      },
      {
        id: 'act_seed_3',
        memberId: 'member_father',
        memberName: 'Ahmed Hassan',
        memberNameAr: 'الأب أحمد',
        type: 'checkin_ok',
        timestamp: minsAgo(42),
      },
    ],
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
        familyCode: (parsed.familyCode || DEFAULT_FAMILY_CODE).trim().toUpperCase(),
      };
    }
  } catch {
    // Ignore malformed localStorage
  }
  return {
    supabaseUrl: DEFAULT_SUPABASE_URL,
    supabaseKey: '',
    familyCode: DEFAULT_FAMILY_CODE,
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
  const code = familyCode.trim().toUpperCase() || DEFAULT_FAMILY_CODE;
  try {
    const raw = localStorage.getItem(getDataStorageKey(code));
    if (raw) {
      const parsed = JSON.parse(raw) as FamilyPayload;
      if (parsed && Array.isArray(parsed.members) && parsed.members.length > 0) {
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
    // Fall back to default
  }
  const initial = createInitialFamilyPayload(code);
  saveLocalFamilyPayload(initial);
  return initial;
}

export function saveLocalFamilyPayload(payload: FamilyPayload): void {
  try {
    localStorage.setItem(getDataStorageKey(payload.familyCode), JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
}

export function loadActiveMemberId(): string {
  try {
    return localStorage.getItem(ACTIVE_MEMBER_STORAGE_KEY) || 'member_grandma';
  } catch {
    return 'member_grandma';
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
  try {
    const { data, error } = await client
      .from('family_status')
      .select('payload, updated_at')
      .eq('family_code', familyCode)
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
  try {
    const { error } = await client.from('family_status').upsert(
      {
        family_code: payload.familyCode,
        payload,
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
