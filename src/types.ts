export type Language = 'ar' | 'en';

export type ActiveTab = 'mobile' | 'family' | 'watch';

export type MemberStatus = 'ok' | 'waiting' | 'help';

export type LocationPrivacy = 'always' | 'emergency';

export interface Coordinates {
  lat: number;
  lng: number;
  accuracy?: number;
  updatedAt: string;
}

export interface FamilyMember {
  id: string;
  name: string;
  nameAr: string;
  role: string;
  roleAr: string;
  status: MemberStatus;
  lastCheckIn: string;
  privacy: LocationPrivacy;
  locationSharingEnabled?: boolean;
  location: Coordinates | null;
  reminderPending?: boolean;
  reminderMessage?: string;
}

export type ActivityType =
  | 'checkin_ok'
  | 'help_triggered'
  | 'help_resolved'
  | 'reminder_sent'
  | 'member_added'
  | 'member_removed'
  | 'location_updated';

export interface ActivityLogItem {
  id: string;
  memberId: string;
  memberName: string;
  memberNameAr: string;
  type: ActivityType;
  timestamp: string;
  note?: string;
  noteAr?: string;
}

export interface FamilyPayload {
  familyCode: string;
  members: FamilyMember[];
  activityLog: ActivityLogItem[];
  lastUpdated: string;
}

export interface AppSettings {
  supabaseUrl: string;
  supabaseKey: string;
  familyCode: string;
  vapidPublicKey?: string;
  pushFunctionName?: string;
}

export type SyncState = 'connected' | 'local' | 'syncing' | 'error';

declare global {
  interface Window {
    supabase?: {
      createClient: (
        url: string,
        key: string,
        options?: Record<string, unknown>
      ) => SupabaseClientLike;
    };
  }
}

export interface SupabaseRealtimeChannel {
  on: (
    event: string,
    filter: Record<string, unknown>,
    callback: (payload: { new?: { payload?: FamilyPayload; updated_at?: string } }) => void
  ) => SupabaseRealtimeChannel;
  subscribe: (callback?: (status: string) => void) => SupabaseRealtimeChannel;
}

export interface SupabaseClientLike {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: string) => {
        maybeSingle: () => Promise<{
          data: { payload?: FamilyPayload; updated_at?: string } | null;
          error: { message: string; code?: string } | null;
        }>;
      };
    };
    upsert: (
      values: Record<string, unknown>,
      options?: Record<string, unknown>
    ) => Promise<{
      data: unknown;
      error: { message: string; code?: string } | null;
    }>;
    delete?: () => {
      eq: (column: string, value: string) => Promise<{
        error: { message: string; code?: string } | null;
      }>;
    };
  };
  functions?: {
    invoke: (
      functionName: string,
      options?: { body?: Record<string, unknown> }
    ) => Promise<{
      data: unknown;
      error: { message: string } | null;
    }>;
  };
  channel: (name: string) => SupabaseRealtimeChannel;
  removeChannel: (channel: SupabaseRealtimeChannel) => Promise<unknown>;
}

export type { Translations } from './i18n';

