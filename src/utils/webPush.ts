import type { AppSettings, FamilyMember, SupabaseClientLike } from '../types';
import { buildGoogleMapsUrl } from './helpers';

const PUSH_SUB_STORAGE_PREFIX = 'ana_kwayes_push_sub_v1_';

export const DEFAULT_PUSH_FUNCTION_NAME = 'send-family-push';

// Safe public VAPID key (P-256 uncompressed point, Base64url).
// Private key must ONLY be configured in Supabase Edge Function secrets (VAPID_PRIVATE_KEY).
export const DEFAULT_VAPID_PUBLIC_KEY =
  (typeof import.meta !== 'undefined' &&
    (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env
      ?.VITE_VAPID_PUBLIC_KEY) ||
  'BINXABqVKfEwhIeXWb_XpltUtbThqxDNi6WSRYsSYvfKEgmHLUc5vvHdhgO15ejN6xFoVef-I2x1-thxLGQa_pA';

let swRegistrationPromise: Promise<ServiceWorkerRegistration | null> | null = null;

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof Notification !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window
  );
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const cleaned = base64String.trim();
  const padding = '='.repeat((4 - (cleaned.length % 4)) % 4);
  const base64 = (cleaned + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function registerServiceWorkerSafe(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return Promise.resolve(null);
  }
  if (!swRegistrationPromise) {
    swRegistrationPromise = navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .then((reg) => reg)
      .catch(() => {
        swRegistrationPromise = null;
        return null;
      });
  }
  return swRegistrationPromise;
}

export async function getCurrentPushSubscription(): Promise<PushSubscription | null> {
  if (!isWebPushSupported()) return null;
  try {
    const reg = await registerServiceWorkerSafe();
    if (!reg) return null;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export interface SubscribePushResult {
  permission: NotificationPermission | 'unsupported';
  subscription: PushSubscription | null;
  swRegistered: boolean;
  error?: string;
}

export async function requestAndSubscribeWebPush(
  vapidPublicKey: string = DEFAULT_VAPID_PUBLIC_KEY
): Promise<SubscribePushResult> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return {
      permission: 'unsupported',
      subscription: null,
      swRegistered: false,
    };
  }

  let permission: NotificationPermission;
  try {
    permission = await Notification.requestPermission();
  } catch {
    permission = Notification.permission;
  }

  if (permission !== 'granted') {
    return {
      permission,
      subscription: null,
      swRegistered: false,
    };
  }

  const reg = await registerServiceWorkerSafe();
  if (!reg) {
    return {
      permission,
      subscription: null,
      swRegistered: false,
    };
  }

  const key = (vapidPublicKey || DEFAULT_VAPID_PUBLIC_KEY).trim();
  if (!key || !('pushManager' in reg)) {
    return {
      permission,
      subscription: null,
      swRegistered: true,
    };
  }

  try {
    const expectedKeyBytes = urlBase64ToUint8Array(key);
    let sub = await reg.pushManager.getSubscription();

    // If an existing subscription was created with a different VAPID key, replace it
    if (sub && sub.options?.applicationServerKey) {
      const existingBytes = new Uint8Array(sub.options.applicationServerKey);
      const sameLength = existingBytes.length === expectedKeyBytes.length;
      const matches =
        sameLength && existingBytes.every((b, idx) => b === expectedKeyBytes[idx]);
      if (!matches) {
        try {
          await sub.unsubscribe();
        } catch {
          // Proceed to re-subscribe
        }
        sub = null;
      }
    }

    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: expectedKeyBytes,
      });
    }
    return {
      permission,
      subscription: sub,
      swRegistered: true,
    };
  } catch (err) {
    return {
      permission,
      subscription: null,
      swRegistered: true,
      error: err instanceof Error ? err.message : 'Push subscription failed.',
    };
  }
}

export async function unsubscribeFromWebPush(): Promise<string | null> {
  const existing = await getCurrentPushSubscription();
  if (!existing) return null;
  const endpoint = existing.endpoint;
  try {
    await existing.unsubscribe();
  } catch {
    // Ignore unsubscribe error
  }
  return endpoint;
}

function getPushSubStorageKey(familyCode: string, memberId: string): string {
  return `${PUSH_SUB_STORAGE_PREFIX}${familyCode.trim().toUpperCase()}_${memberId}`;
}

export async function savePushSubscriptionToSupabase(
  client: SupabaseClientLike | null,
  params: {
    familyCode: string;
    member: FamilyMember;
    subscription: PushSubscription;
  }
): Promise<{ ok: boolean; error: string | null }> {
  const code = params.familyCode.trim().toUpperCase();
  if (!code) return { ok: false, error: 'Missing family code.' };

  const json = params.subscription.toJSON();
  const record = {
    endpoint: params.subscription.endpoint,
    family_code: code,
    member_id: params.member.id,
    member_name: params.member.name,
    member_name_ar: params.member.nameAr,
    subscription: json,
    user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    updated_at: new Date().toISOString(),
  };

  try {
    localStorage.setItem(
      getPushSubStorageKey(code, params.member.id),
      JSON.stringify(record)
    );
  } catch {
    // Ignore localStorage quota error
  }

  if (!client) {
    return { ok: false, error: null };
  }

  try {
    const { error } = await client
      .from('push_subscriptions')
      .upsert(record, { onConflict: 'endpoint' });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true, error: null };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to save push subscription.',
    };
  }
}

export async function removePushSubscriptionFromSupabase(
  client: SupabaseClientLike | null,
  endpoint: string
): Promise<void> {
  if (!client || !endpoint) return;
  try {
    const table = client.from('push_subscriptions');
    if (typeof table.delete === 'function') {
      await table.delete().eq('endpoint', endpoint);
    }
  } catch {
    // Ignore deletion error
  }
}

/**
 * Trigger the Supabase Edge Function to send encrypted VAPID Web Push notifications
 * to all other devices subscribed under the same family_code.
 */
export async function triggerFamilyPushBroadcast(
  client: SupabaseClientLike | null,
  settings: AppSettings,
  params: {
    sender: FamilyMember;
    eventType: 'ok' | 'help';
  }
): Promise<{ ok: boolean; error?: string }> {
  const familyCode = settings.familyCode.trim().toUpperCase();
  if (!familyCode || !settings.supabaseUrl || !settings.supabaseKey) {
    return { ok: false };
  }

  const fnName = (settings.pushFunctionName || DEFAULT_PUSH_FUNCTION_NAME).trim();
  const body = {
    family_code: familyCode,
    sender_member_id: params.sender.id,
    sender_name: params.sender.name,
    sender_name_ar: params.sender.nameAr,
    event_type: params.eventType,
    maps_url:
      params.eventType === 'help' || params.sender.privacy === 'always'
        ? buildGoogleMapsUrl(params.sender.location)
        : null,
  };

  try {
    if (client?.functions?.invoke) {
      const { error } = await client.functions.invoke(fnName, { body });
      if (!error) return { ok: true };
      return { ok: false, error: error.message };
    }

    const endpoint = `${settings.supabaseUrl.replace(/\/+$/, '')}/functions/v1/${fnName}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: settings.supabaseKey,
        Authorization: `Bearer ${settings.supabaseKey}`,
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Push broadcast failed.',
    };
  }
}

export async function showNotificationViaSW(
  title: string,
  body: string,
  tag: string,
  urgent = false
): Promise<void> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return;
  if (Notification.permission !== 'granted') return;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await registerServiceWorkerSafe();
      if (reg && typeof reg.showNotification === 'function') {
        const options: NotificationOptions & {
          renotify?: boolean;
          vibrate?: number[];
        } = {
          body,
          tag,
          silent: false,
          renotify: true,
          requireInteraction: true,
          vibrate: urgent ? [300, 150, 300, 150, 300] : [200, 100, 200],
        };
        await reg.showNotification(title, options);
        return;
      }
    }
  } catch {
    // Fall back to direct Notification constructor
  }

  try {
    new Notification(title, { body, tag });
  } catch {
    // Ignore restricted notification context
  }
}
