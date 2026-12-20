import type { Coordinates, FamilyMember, Language, Translations } from '../types';

export function formatRelativeTime(isoString: string, lang: Language, t: Translations): string {
  if (!isoString) return t.mobile.never;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return t.mobile.never;

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return t.time.justNow;
  if (diffMin < 60) return t.time.minutesAgo(diffMin);
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return t.time.hoursAgo(diffHours);
  const diffDays = Math.floor(diffHours / 24);
  return t.time.daysAgo(diffDays);
}

export function formatExactTime(isoString: string, lang: Language): string {
  if (!isoString) return '--:--';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '--:--';
  try {
    return date.toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return date.toTimeString().slice(0, 5);
  }
}

export function canViewMemberLocation(member: FamilyMember): boolean {
  if (!member.location) return false;
  if (member.status === 'help') return true;
  if (typeof member.locationSharingEnabled === 'boolean') {
    return member.locationSharingEnabled;
  }
  return member.privacy === 'always';
}

export function buildGoogleMapsUrl(coords: Coordinates | null): string | null {
  if (!coords) return null;
  return `https://maps.google.com/?q=${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`;
}

export function getMemberDisplayName(member: FamilyMember, lang: Language): string {
  return lang === 'ar' ? member.nameAr || member.name : member.name || member.nameAr;
}

export function getMemberDisplayRole(member: FamilyMember, lang: Language): string {
  return lang === 'ar' ? member.roleAr || member.role : member.role || member.roleAr;
}

export function getCurrentPositionSafe(): Promise<Coordinates | null> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve(null);
      return;
    }

    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: Math.round(pos.coords.accuracy),
            updatedAt: new Date().toISOString(),
          });
        },
        () => {
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 6000,
          maximumAge: 30000,
        }
      );
    } catch {
      resolve(null);
    }
  });
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
