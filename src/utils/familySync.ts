import type {
  AppSettings,
  FamilyPayload,
  SupabaseClientLike,
  SupabaseRealtimeChannel,
} from '../types';

export const DEFAULT_SUPABASE_URL = 'https://duwdccmnubjsctmtbshw.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_ZZ3lS8GYpHcOFH7W45n14w_S38tD4y_';

const SETTINGS_STORAGE_KEY = 'ana_kwayes_settings_v1';
const DATA_STORAGE_PREFIX = 'ana_kwayes_family_data_v1_';
const ACTIVE_MEMBER_STORAGE_KEY = 'ana_kwayes_active_member_v1';
const PREFS_STORAGE_KEY = 'ana_kwayes_ui_prefs_v1';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function normalizeFamilyCode(code: string): string {
  return (code || '').trim().toUpperCase();
}

export function generateFamilyCode(): string {
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return `AK-${suffix}`;
}

export function createEmptyFamilyPayload(familyCode: string): FamilyPayload {
  return {
    familyCode: normalizeFamilyCode(familyCode),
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
    (import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim() ||
    DEFAULT_SUPABASE_ANON_KEY.trim();
  return { url, anonKey };
}

export function loadSettings(): AppSettings {
  const envCfg = getEnvSupabaseConfig();
  try {
    const raw = localStorage.getItem(