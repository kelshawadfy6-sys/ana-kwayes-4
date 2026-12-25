import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Volume2, X } from 'lucide-react';
import { FamilyCodeGate } from './components/FamilyCodeGate';
import { FamilyRadarView } from './components/FamilyRadarView';
import { MobileAppView } from './components/MobileAppView';
import { SettingsModal } from './components/SettingsModal';
import { SmartWatchView } from './components/SmartWatchView';
import { TopBar } from './components/TopBar';
import { UrgentAlertBanner } from './components/UrgentAlertBanner';
import { translations } from './i18n';
import type {
  ActiveTab,
  ActivityLogItem,
  ActivityType,
  AppSettings,
  FamilyMember,
  FamilyPayload,
  Language,
  LocationPrivacy,
  SupabaseClientLike,
  SupabaseRealtimeChannel,
  SyncState,
} from './types';
import {
  createEmptyFamilyPayload,
  createSupabaseClientSafe,
  fetchFamilyStatusFromSupabase,
  getDataStorageKey,
  loadActiveMemberId,
  loadLocalFamilyPayload,
  loadSettings,
  loadUiPrefs,
  mergeLocalAndRemotePayloads,
  saveActiveMemberId,
  saveLocalFamilyPayload,
  saveSettings,
  saveUiPrefs,
  subscribeToFamilyStatus,
  upsertFamilyStatusToSupabase,
} from './utils/familySync';
import { generateId, getCurrentPositionSafe } from './utils/helpers';
import {
  getNotificationPermissionSafe,
  playHelpAlert,
  playOkChime,
  triggerVibration,
  unlockAudioContext,
} from './utils/soundAlerts';
import {
  getCurrentPushSubscription,
  registerServiceWorkerSafe,
  removePushSubscriptionFromSupabase,
  requestAndSubscribeWebPush,
  savePushSubscriptionToSupabase,
  showNotificationViaSW,
  triggerFamilyPushBroadcast,
  unsubscribeFromWebPush,
} from './utils/webPush';

export default function App() {
  const initialPrefs = useMemo(() => loadUiPrefs(), []);
  const [lang, setLang] = useState<Language>(initialPrefs.lang);
  const [largeText, setLargeText] = useState<boolean>(initialPrefs.largeText);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(initialPrefs.soundEnabled);
  const [activeTab, setActiveTab] = useState<ActiveTab>('mobile');
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [familyPayload, setFamilyPayload] = useState<FamilyPayload>(() =>
    loadLocalFamilyPayload(loadSettings().familyCode)
  );
  const [activeMemberId, setActiveMemberId] = useState<string>(() => loadActiveMemberId());

  const [syncState, setSyncState] = useState<SyncState>(() => {
    const initial = loadSettings();
    if (initial.supabaseUrl && initial.supabaseKey) {
      return initial.familyCode ? 'syncing' : 'ready';
    }
    return 'local';
  });
  const [syncErrorDetail, setSyncErrorDetail] = useState<string | null>(null);

  const [helpConfirmOpen, setHelpConfirmOpen] = useState<boolean>(false);
  const [checkInFeedback, setCheckInFeedback] = useState<boolean>(false);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [audioBlockedType, setAudioBlockedType] = useState<'ok' | 'help' | null>(null);
  const [notifPermission, setNotifPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => getNotificationPermissionSafe());
  const [pushSubscribed, setPushSubscribed] = useState<boolean>(false);
  const [pushBusy, setPushBusy] = useState<boolean>(false);
  const [pushBannerDismissed, setPushBannerDismissed] = useState<boolean>(false);
  const [pushToast, setPushToast] = useState<{ text: string; tone: 'ok' | 'info' } | null>(null);

  const supabaseClientRef = useRef<SupabaseClientLike | null>(null);
  const realtimeChannelRef = useRef<SupabaseRealtimeChannel | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const pushToastTimerRef = useRef<number | null>(null);
  const latestPayloadRef = useRef<FamilyPayload>(familyPayload);
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  const langRef = useRef<Language>(lang);

  const t = translations[lang];

  // Sync HTML lang, dir, A+ accessibility root class, and sound prefs
  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    html.classList.toggle('a11y-large', largeText);
    saveUiPrefs({ lang, largeText, soundEnabled });
  }, [lang, largeText, soundEnabled]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    latestPayloadRef.current = familyPayload;
  }, [familyPayload]);

  // Unlock Web Audio API AudioContext cleanly on the user's first interaction
  useEffect(() => {
    const handleFirstGesture = async () => {
      const unlocked = await unlockAudioContext();
      if (unlocked) {
        setAudioBlockedType(null);
        window.removeEventListener('pointerdown', handleFirstGesture);
        window.removeEventListener('keydown', handleFirstGesture);
      }
    };
    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, []);

  // Process incoming remote/cross-tab payload and fire alerts only for genuine new status updates
  const handleRemotePayloadUpdate = useCallback((incomingPayload: FamilyPayload) => {
    const prevPayload = latestPayloadRef.current;

    // Ignore exact duplicate / echo of our own latest local commit
    if (prevPayload.lastUpdated === incomingPayload.lastUpdated) {
      return;
    }

    const prevActivityIds = new Set(prevPayload.activityLog.map((a) => a.id));
    const newActivities = incomingPayload.activityLog.filter(
      (a) => !prevActivityIds.has(a.id)
    );

    let alertKind: 'help' | 'ok' | null = null;
    let alertMemberName = '';

    const helpEvent = newActivities.find((a) => a.type === 'help_triggered');
    if (helpEvent) {
      alertKind = 'help';
      alertMemberName =
        langRef.current === 'ar' ? helpEvent.memberNameAr : helpEvent.memberName;
    } else {
      const okEvent = newActivities.find(
        (a) => a.type === 'checkin_ok' || a.type === 'help_resolved'
      );
      if (okEvent) {
        alertKind = 'ok';
        alertMemberName =
          langRef.current === 'ar' ? okEvent.memberNameAr : okEvent.memberName;
      } else {
        // Fallback diff on member status/check-in timestamps if no activity entry matched
        for (const nextMember of incomingPayload.members) {
          const prevMember = prevPayload.members.find((m) => m.id === nextMember.id);
          if (
            nextMember.status === 'help' &&
            (!prevMember || prevMember.status !== 'help')
          ) {
            alertKind = 'help';
            alertMemberName =
              langRef.current === 'ar' ? nextMember.nameAr : nextMember.name;
            break;
          }
          if (
            nextMember.status === 'ok' &&
            prevMember &&
            (prevMember.status !== 'ok' ||
              prevMember.lastCheckIn !== nextMember.lastCheckIn)
          ) {
            alertKind = 'ok';
            alertMemberName =
              langRef.current === 'ar' ? nextMember.nameAr : nextMember.name;
          }
        }
      }
    }

    latestPayloadRef.current = incomingPayload;
    setFamilyPayload(incomingPayload);
    saveLocalFamilyPayload(incomingPayload);

    if (alertKind) {
      const activeLang = langRef.current;
      const dict = translations[activeLang];

      triggerVibration(alertKind);

      if (alertKind === 'help') {
        void showNotificationViaSW(
          `${dict.urgentBanner.title}`,
          `${alertMemberName} ${dict.urgentBanner.subtitle}`,
          'ana-kwayes-urgent-help',
          true
        );
        if (soundEnabledRef.current) {
          playHelpAlert().then((res) => {
            if (res.blocked) setAudioBlockedType('help');
          });
        }
      } else {
        void showNotificationViaSW(
          dict.appName,
          `${alertMemberName} ${dict.activity.checkin_ok}`,
          'ana-kwayes-ok-checkin',
          false
        );
        if (soundEnabledRef.current) {
          playOkChime().then((res) => {
            if (res.blocked) setAudioBlockedType('ok');
          });
        }
      }
    }
  }, []);

  // Ensure activeMember resolves to a valid member, or null when family circle is empty
  const activeMember = useMemo<FamilyMember | null>(() => {
    return (
      familyPayload.members.find((m) => m.id === activeMemberId) ||
      familyPayload.members[0] ||
      null
    );
  }, [familyPayload.members, activeMemberId]);

  // Keep persisted activeMemberId valid if the active member is removed locally or remotely
  useEffect(() => {
    if (
      familyPayload.members.length > 0 &&
      !familyPayload.members.some((m) => m.id === activeMemberId)
    ) {
      const fallbackId = familyPayload.members[0].id;
      setActiveMemberId(fallbackId);
      saveActiveMemberId(fallbackId);
    }
  }, [familyPayload.members, activeMemberId]);

  const showPushToast = useCallback((text: string, tone: 'ok' | 'info' = 'ok') => {
    if (pushToastTimerRef.current) {
      window.clearTimeout(pushToastTimerRef.current);
    }
    setPushToast({ text, tone });
    pushToastTimerRef.current = window.setTimeout(() => {
      setPushToast(null);
    }, 5000);
  }, []);

  // Register Service Worker on startup and inspect existing Web Push subscription
  useEffect(() => {
    let mounted = true;
    const initSw = async () => {
      await registerServiceWorkerSafe();
      const existing = await getCurrentPushSubscription();
      if (mounted) {
        setNotifPermission(getNotificationPermissionSafe());
        setPushSubscribed(Boolean(existing));
      }
    };
    void initSw();
    return () => {
      mounted = false;
    };
  }, []);

  // Keep existing push subscription bound to current family_code + activeMember in Supabase
  useEffect(() => {
    if (!pushSubscribed || !activeMember || !settings.familyCode.trim()) return;
    let mounted = true;
    const syncSub = async () => {
      const sub = await getCurrentPushSubscription();
      if (!mounted || !sub) return;
      await savePushSubscriptionToSupabase(supabaseClientRef.current, {
        familyCode: settings.familyCode,
        member: activeMember,
        subscription: sub,
      });
    };
    void syncSub();
    return () => {
      mounted = false;
    };
  }, [pushSubscribed, activeMember, settings.familyCode, settings.supabaseKey, syncState]);

  const handleEnablePush = useCallback(async () => {
    if (pushBusy) return;
    setPushBusy(true);
    try {
      const result = await requestAndSubscribeWebPush();
      setNotifPermission(result.permission);
      if (result.subscription) {
        setPushSubscribed(true);
        if (activeMember && settings.familyCode.trim()) {
          await savePushSubscriptionToSupabase(supabaseClientRef.current, {
            familyCode: settings.familyCode,
            member: activeMember,
            subscription: result.subscription,
          });
        }
        showPushToast(translations[langRef.current].push.subscribedToast, 'ok');
      } else if (result.permission === 'granted') {
        setPushSubscribed(false);
        showPushToast(
          result.error || translations[langRef.current].push.enabledFallbackNote,
          'info'
        );
      }
    } finally {
      setPushBusy(false);
    }
  }, [activeMember, pushBusy, settings.familyCode, showPushToast]);

  const handleDisablePush = useCallback(async () => {
    if (pushBusy) return;
    setPushBusy(true);
    try {
      const endpoint = await unsubscribeFromWebPush();
      if (endpoint) {
        await removePushSubscriptionFromSupabase(supabaseClientRef.current, endpoint);
      }
      setPushSubscribed(false);
      showPushToast(translations[langRef.current].push.unsubscribedToast, 'info');
    } finally {
      setPushBusy(false);
    }
  }, [pushBusy, showPushToast]);

  const helpMembers = useMemo(
    () => familyPayload.members.filter((m) => m.status === 'help'),
    [familyPayload.members]
  );

  // Persist payload locally and push to Supabase if configured
  const commitPayload = useCallback(
    async (nextPayload: FamilyPayload) => {
      latestPayloadRef.current = nextPayload;
      setFamilyPayload(nextPayload);
      saveLocalFamilyPayload(nextPayload);

      const client = supabaseClientRef.current;
      if (client) {
        const res = await upsertFamilyStatusToSupabase(client, nextPayload);
        if (res.ok) {
          setSyncState('connected');
          setSyncErrorDetail(null);
        } else {
          setSyncState('error');
          setSyncErrorDetail(res.error);
        }
      }
    },
    []
  );

  // Initialize Supabase connection, initial load, and Realtime subscription
  useEffect(() => {
    let isMounted = true;

    const cleanupRealtime = async () => {
      if (supabaseClientRef.current && realtimeChannelRef.current) {
        try {
          await supabaseClientRef.current.removeChannel(realtimeChannelRef.current);
        } catch {
          // Ignore cleanup failure
        }
      }
      realtimeChannelRef.current = null;
    };

    const initConnection = async () => {
      await cleanupRealtime();

      const trimmedCode = settings.familyCode.trim().toUpperCase();
      const hasSupabaseConfig = Boolean(settings.supabaseUrl && settings.supabaseKey);
      if (!trimmedCode) {
        supabaseClientRef.current = hasSupabaseConfig
          ? createSupabaseClientSafe(settings.supabaseUrl, settings.supabaseKey)
          : null;
        if (isMounted) {
          const empty = createEmptyFamilyPayload('');
          latestPayloadRef.current = empty;
          setFamilyPayload(empty);
          setSyncState(hasSupabaseConfig ? 'ready' : 'local');
          setSyncErrorDetail(null);
        }
        return;
      }

      const localData = loadLocalFamilyPayload(trimmedCode);
      if (isMounted) {
        latestPayloadRef.current = localData;
        setFamilyPayload(localData);
      }

      if (!settings.supabaseKey || !settings.supabaseUrl) {
        supabaseClientRef.current = null;
        if (isMounted) {
          setSyncState('local');
          setSyncErrorDetail(null);
        }
        return;
      }

      if (isMounted) {
        setSyncState('syncing');
        setSyncErrorDetail(null);
      }

      const client = createSupabaseClientSafe(settings.supabaseUrl, settings.supabaseKey);
      if (!client) {
        supabaseClientRef.current = null;
        if (isMounted) {
          setSyncState('local');
          setSyncErrorDetail('Supabase CDN client unavailable — running in local mode.');
        }
        return;
      }

      supabaseClientRef.current = client;

      // 1. Fetch initial state for user-chosen family_code (silent hydration — no alerts on load)
      const { payload: remotePayload, error } = await fetchFamilyStatusFromSupabase(
        client,
        trimmedCode
      );

      if (!isMounted) return;

      if (error) {
        setSyncState('error');
        setSyncErrorDetail(error);
      } else if (remotePayload) {
        // Merge any locally saved members (created offline before connecting) without resurrecting remotely deleted ones
        const { payload: mergedPayload, needsUpload } = mergeLocalAndRemotePayloads(
          localData,
          remotePayload
        );
        latestPayloadRef.current = mergedPayload;
        setFamilyPayload(mergedPayload);
        saveLocalFamilyPayload(mergedPayload);

        if (needsUpload) {
          const uploadRes = await upsertFamilyStatusToSupabase(client, mergedPayload);
          if (!isMounted) return;
          if (uploadRes.ok) {
            setSyncState('connected');
            setSyncErrorDetail(null);
          } else {
            setSyncState('error');
            setSyncErrorDetail(uploadRes.error);
          }
        } else {
          setSyncState('connected');
        }
      } else if (localData.members.length > 0 || localData.activityLog.length > 0) {
        // Local data exists for this family_code before Supabase had a row — upload it automatically!
        const uploadRes = await upsertFamilyStatusToSupabase(client, localData);
        if (!isMounted) return;
        if (uploadRes.ok) {
          setSyncState('connected');
          setSyncErrorDetail(null);
        } else {
          setSyncState('error');
          setSyncErrorDetail(uploadRes.error);
        }
      } else {
        // No remote or local data yet for this family code — stay empty until the user adds a member
        setSyncState('connected');
      }

      // 2. Subscribe to Supabase Realtime postgres_changes
      const channel = subscribeToFamilyStatus(
        client,
        trimmedCode,
        (incomingPayload) => {
          if (!isMounted) return;
          handleRemotePayloadUpdate(incomingPayload);
          setSyncState('connected');
        },
        (status) => {
          if (!isMounted) return;
          if (status === 'SUBSCRIBED') {
            setSyncState((prev) => (prev === 'error' ? prev : 'connected'));
          }
        }
      );

      realtimeChannelRef.current = channel;
    };

    initConnection();

    return () => {
      isMounted = false;
      if (supabaseClientRef.current && realtimeChannelRef.current) {
        supabaseClientRef.current.removeChannel(realtimeChannelRef.current).catch(() => {});
        realtimeChannelRef.current = null;
      }
    };
  }, [settings, handleRemotePayloadUpdate]);

  // Same-browser cross-tab localStorage sync (triggers alerts on remote tab updates too)
  useEffect(() => {
    const trimmedCode = settings.familyCode.trim().toUpperCase();
    if (!trimmedCode) return;
    const key = getDataStorageKey(trimmedCode);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as FamilyPayload;
          if (parsed && Array.isArray(parsed.members)) {
            handleRemotePayloadUpdate(parsed);
          }
        } catch {
          // Ignore malformed storage payload
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [settings.familyCode, handleRemotePayloadUpdate]);

  const appendActivity = useCallback(
    (
      member: FamilyMember,
      type: ActivityType,
      existingLog: ActivityLogItem[]
    ): ActivityLogItem[] => {
      const entry: ActivityLogItem = {
        id: generateId('act'),
        memberId: member.id,
        memberName: member.name,
        memberNameAr: member.nameAr,
        type,
        timestamp: new Date().toISOString(),
      };
      return [entry, ...existingLog].slice(0, 40);
    },
    []
  );

  // Immediate urgent help dispatch when user confirms "Request Now"
  const handleConfirmHelpNow = useCallback(async () => {
    if (!activeMember) return;
    setHelpConfirmOpen(false);
    const nowIso = new Date().toISOString();

    await unlockAudioContext();
    triggerVibration('help');
    if (soundEnabledRef.current) {
      playHelpAlert().then((res) => {
        if (res.blocked) setAudioBlockedType('help');
      });
    }

    const updatedMembers = familyPayload.members.map((m) => {
      if (m.id !== activeMember.id) return m;
      return {
        ...m,
        status: 'help' as const,
        lastCheckIn: nowIso,
        reminderPending: false,
      };
    });

    const immediatePayload: FamilyPayload = {
      ...familyPayload,
      lastUpdated: nowIso,
      members: updatedMembers,
      activityLog: appendActivity(activeMember, 'help_triggered', familyPayload.activityLog),
    };

    await commitPayload(immediatePayload);

    // Broadcast background Web Push notification to all other family members
    void triggerFamilyPushBroadcast(supabaseClientRef.current, settings, {
      sender: activeMember,
      eventType: 'help',
    });

    // Attach fresh GPS coordinates if browser geolocation permits
    const coords = await getCurrentPositionSafe();
    if (coords) {
      const enrichedMembers = immediatePayload.members.map((m) =>
        m.id === activeMember.id ? { ...m, location: coords } : m
      );
      await commitPayload({
        ...immediatePayload,
        lastUpdated: new Date().toISOString(),
        members: enrichedMembers,
      });
    }
  }, [activeMember, appendActivity, commitPayload, familyPayload, settings]);

  const handleSelectActiveMember = (id: string) => {
    setActiveMemberId(id);
    saveActiveMemberId(id);
    setHelpConfirmOpen(false);
  };

  // Single-tap "I'm OK"
  const handleImOk = async () => {
    if (!activeMember) return;
    setHelpConfirmOpen(false);
    const nowIso = new Date().toISOString();

    await unlockAudioContext();
    triggerVibration('ok');
    if (soundEnabledRef.current) {
      playOkChime().then((res) => {
        if (res.blocked) setAudioBlockedType('ok');
      });
    }

    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    setCheckInFeedback(true);
    feedbackTimerRef.current = window.setTimeout(() => {
      setCheckInFeedback(false);
    }, 3500);

    // Respect privacy toggle: only capture/update location if sharing is enabled
    const sharingEnabled =
      typeof activeMember.locationSharingEnabled === 'boolean'
        ? activeMember.locationSharingEnabled
        : activeMember.privacy === 'always';
    const coords = sharingEnabled ? await getCurrentPositionSafe() : null;

    const updatedMembers = familyPayload.members.map((m) => {
      if (m.id !== activeMember.id) return m;
      return {
        ...m,
        status: 'ok' as const,
        lastCheckIn: nowIso,
        reminderPending: false,
        location: coords || m.location,
      };
    });

    const nextPayload: FamilyPayload = {
      ...familyPayload,
      lastUpdated: nowIso,
      members: updatedMembers,
      activityLog: appendActivity(activeMember, 'checkin_ok', familyPayload.activityLog),
    };

    await commitPayload(nextPayload);

    // Broadcast background Web Push notification to all other family members
    const updatedSender =
      updatedMembers.find((m) => m.id === activeMember.id) || activeMember;
    void triggerFamilyPushBroadcast(supabaseClientRef.current, settings, {
      sender: updatedSender,
      eventType: 'ok',
    });
  };

  const handleOpenHelpConfirm = () => {
    setCheckInFeedback(false);
    setHelpConfirmOpen(true);
  };

  const handleCancelHelpConfirm = () => {
    setHelpConfirmOpen(false);
  };

  const handleResolveHelp = async (memberId: string) => {
    const target = familyPayload.members.find((m) => m.id === memberId);
    if (!target) return;
    const nowIso = new Date().toISOString();

    const updatedMembers = familyPayload.members.map((m) =>
      m.id === memberId
        ? {
            ...m,
            status: 'ok' as const,
            lastCheckIn: nowIso,
            reminderPending: false,
          }
        : m
    );

    const nextPayload: FamilyPayload = {
      ...familyPayload,
      lastUpdated: nowIso,
      members: updatedMembers,
      activityLog: appendActivity(target, 'help_resolved', familyPayload.activityLog),
    };

    await commitPayload(nextPayload);
  };

  const handleRefreshLocation = async () => {
    if (!activeMember) return;
    setIsLocating(true);
    const coords = await getCurrentPositionSafe();
    setIsLocating(false);

    if (!coords) return;
    const nowIso = new Date().toISOString();

    const updatedMembers = familyPayload.members.map((m) =>
      m.id === activeMember.id ? { ...m, location: coords } : m
    );

    const nextPayload: FamilyPayload = {
      ...familyPayload,
      lastUpdated: nowIso,
      members: updatedMembers,
      activityLog: appendActivity(activeMember, 'location_updated', familyPayload.activityLog),
    };

    await commitPayload(nextPayload);
  };

  const handleTogglePrivacy = async (memberId: string, privacy: LocationPrivacy) => {
    const nowIso = new Date().toISOString();
    const updatedMembers = familyPayload.members.map((m) =>
      m.id === memberId
        ? { ...m, privacy, locationSharingEnabled: privacy === 'always' }
        : m
    );
    await commitPayload({
      ...familyPayload,
      lastUpdated: nowIso,
      members: updatedMembers,
    });
  };

  const handleSyncLatestForLocate = useCallback(async (): Promise<FamilyMember[]> => {
    const client = supabaseClientRef.current;
    if (!client) {
      return familyPayload.members;
    }
    const { payload: remotePayload, error } = await fetchFamilyStatusFromSupabase(
      client,
      settings.familyCode
    );
    if (!error && remotePayload && Array.isArray(remotePayload.members)) {
      setFamilyPayload(remotePayload);
      saveLocalFamilyPayload(remotePayload);
      setSyncState('connected');
      return remotePayload.members;
    }
    return familyPayload.members;
  }, [familyPayload.members, settings.familyCode]);

  const handleSendReminder = async (memberId: string) => {
    const target = familyPayload.members.find((m) => m.id === memberId);
    if (!target) return;
    const nowIso = new Date().toISOString();

    const updatedMembers = familyPayload.members.map((m) =>
      m.id === memberId
        ? {
            ...m,
            reminderPending: true,
            status: m.status === 'help' ? ('help' as const) : ('waiting' as const),
          }
        : m
    );

    await commitPayload({
      ...familyPayload,
      lastUpdated: nowIso,
      members: updatedMembers,
      activityLog: appendActivity(target, 'reminder_sent', familyPayload.activityLog),
    });
  };

  const handleSendAllWaitingReminders = async () => {
    const waitingMembers = familyPayload.members.filter((m) => m.status === 'waiting');
    if (waitingMembers.length === 0) return;

    const nowIso = new Date().toISOString();
    const updatedMembers = familyPayload.members.map((m) =>
      m.status === 'waiting' ? { ...m, reminderPending: true } : m
    );

    let nextLog = familyPayload.activityLog;
    for (const wm of waitingMembers) {
      nextLog = appendActivity(wm, 'reminder_sent', nextLog);
    }

    await commitPayload({
      ...familyPayload,
      lastUpdated: nowIso,
      members: updatedMembers,
      activityLog: nextLog,
    });
  };

  const handleAddMember = async (name: string, roleKey: string) => {
    const nowIso = new Date().toISOString();
    const roleEn =
      translations.en.family.rolePresets[
        roleKey as keyof typeof translations.en.family.rolePresets
      ] || roleKey;
    const roleAr =
      translations.ar.family.rolePresets[
        roleKey as keyof typeof translations.ar.family.rolePresets
      ] || roleKey;

    const newMember: FamilyMember = {
      id: generateId('member'),
      name,
      nameAr: name,
      role: roleEn,
      roleAr,
      status: 'waiting',
      lastCheckIn: nowIso,
      privacy: 'always',
      locationSharingEnabled: true,
      location: {
        lat: 30.0444 + (Math.random() - 0.5) * 0.025,
        lng: 31.2357 + (Math.random() - 0.5) * 0.025,
        updatedAt: nowIso,
      },
      reminderPending: false,
    };

    if (familyPayload.members.length === 0) {
      setActiveMemberId(newMember.id);
      saveActiveMemberId(newMember.id);
    }

    await commitPayload({
      ...familyPayload,
      lastUpdated: nowIso,
      members: [...familyPayload.members, newMember],
      activityLog: appendActivity(newMember, 'member_added', familyPayload.activityLog),
    });
  };

  const handleRemoveMember = async (memberId: string) => {
    const currentPayload = latestPayloadRef.current;
    if (currentPayload.members.length <= 1) return;

    const target = currentPayload.members.find((m) => m.id === memberId);
    if (!target) return;

    const remainingMembers = currentPayload.members.filter((m) => m.id !== memberId);
    if (remainingMembers.length === 0) return;

    if (memberId === activeMemberId) {
      const nextActiveId = remainingMembers[0].id;
      setActiveMemberId(nextActiveId);
      saveActiveMemberId(nextActiveId);
      setHelpConfirmOpen(false);
    }

    const nowIso = new Date().toISOString();
    await commitPayload({
      ...currentPayload,
      lastUpdated: nowIso,
      members: remainingMembers,
      activityLog: appendActivity(target, 'member_removed', currentPayload.activityLog),
    });
  };

  const handleSaveSettings = (nextSettings: AppSettings) => {
    const normalized: AppSettings = {
      ...nextSettings,
      familyCode: nextSettings.familyCode.trim().toUpperCase(),
    };
    saveSettings(normalized);
    setSettings(normalized);
  };

  const handleConfirmFamilyCode = (code: string) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return;
    const nextSettings: AppSettings = {
      ...settings,
      familyCode: normalized,
    };
    saveSettings(nextSettings);
    setSettings(nextSettings);
    setActiveMemberId('');
    saveActiveMemberId('');
  };

  const hasFamilyCode = Boolean(settings.familyCode.trim());

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <TopBar
        t={t}
        lang={lang}
        activeTab={activeTab}
        largeText={largeText}
        syncState={syncState}
        notifPermission={notifPermission}
        pushSubscribed={pushSubscribed}
        pushBusy={pushBusy}
        onEnablePush={() => void handleEnablePush()}
        onSelectTab={setActiveTab}
        onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
        onToggleLargeText={() => setLargeText((prev) => !prev)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {hasFamilyCode && (
        <UrgentAlertBanner
          helpMembers={helpMembers}
          lang={lang}
          t={t}
          onResolveHelp={handleResolveHelp}
        />
      )}

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {hasFamilyCode && notifPermission === 'default' && !pushBannerDismissed && (
          <div className="mb-6 rounded-2xl bg-clinical-50 border border-clinical-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-clinical-600 text-white flex items-center justify-center shrink-0">
                <Bell size={20} />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-extrabold text-ink">{t.push.bannerTitle}</p>
                <p className="text-xs text-ink-muted">{t.push.bannerDesc}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleEnablePush()}
                disabled={pushBusy}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-clinical-600 hover:bg-clinical-700 text-white text-xs font-extrabold cursor-pointer transition-colors disabled:opacity-60"
              >
                {pushBusy ? t.push.subscribing : t.push.enableBtn}
              </button>
              <button
                type="button"
                onClick={() => setPushBannerDismissed(true)}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-border-clinical bg-surface hover:bg-surface-subtle text-ink-muted text-xs font-bold cursor-pointer transition-colors"
              >
                {t.push.dismissBtn}
              </button>
            </div>
          </div>
        )}

        {!hasFamilyCode ? (
          <FamilyCodeGate
            t={t}
            lang={lang}
            onConfirmCode={handleConfirmFamilyCode}
          />
        ) : (
          <>
            {activeTab === 'mobile' && (
              <MobileAppView
                t={t}
                lang={lang}
                members={familyPayload.members}
                activeMember={activeMember}
                activityLog={familyPayload.activityLog}
                helpConfirmOpen={helpConfirmOpen}
                checkInFeedback={checkInFeedback}
                isLocating={isLocating}
                onSelectActiveMember={handleSelectActiveMember}
                onImOk={handleImOk}
                onOpenHelpConfirm={handleOpenHelpConfirm}
                onConfirmHelpNow={handleConfirmHelpNow}
                onCancelHelpConfirm={handleCancelHelpConfirm}
                onResolveHelp={handleResolveHelp}
                onRefreshLocation={handleRefreshLocation}
                onOpenFamilyTab={() => setActiveTab('family')}
              />
            )}

            {activeTab === 'family' && (
              <FamilyRadarView
                t={t}
                lang={lang}
                familyCode={settings.familyCode}
                members={familyPayload.members}
                activeMemberId={activeMember?.id || ''}
                activityLog={familyPayload.activityLog}
                onSelectActiveMember={handleSelectActiveMember}
                onTogglePrivacy={handleTogglePrivacy}
                onSendReminder={handleSendReminder}
                onSendAllWaitingReminders={handleSendAllWaitingReminders}
                onAddMember={handleAddMember}
                onRemoveMember={handleRemoveMember}
                onSyncLatestForLocate={handleSyncLatestForLocate}
              />
            )}

            {activeTab === 'watch' && (
              <SmartWatchView
                t={t}
                lang={lang}
                members={familyPayload.members}
                activeMember={activeMember}
                helpConfirmOpen={helpConfirmOpen}
                checkInFeedback={checkInFeedback}
                onSelectActiveMember={handleSelectActiveMember}
                onImOk={handleImOk}
                onOpenHelpConfirm={handleOpenHelpConfirm}
                onConfirmHelpNow={handleConfirmHelpNow}
                onCancelHelpConfirm={handleCancelHelpConfirm}
                onResolveHelp={handleResolveHelp}
                onOpenFamilyTab={() => setActiveTab('family')}
              />
            )}
          </>
        )}
      </main>

      {/* Subtle Toast Banner when Browser Autoplay Blocks Audio */}
      {audioBlockedType && (
        <div
          role="status"
          className="fixed bottom-4 inset-x-4 z-40 max-w-xl mx-auto bg-ink text-white rounded-2xl border border-clinical-400/50 shadow-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <Volume2 size={18} className="text-clinical-300 shrink-0" />
            <span>{t.audioBlocked.message}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                const pendingType = audioBlockedType;
                await unlockAudioContext();
                setAudioBlockedType(null);
                if (soundEnabledRef.current) {
                  if (pendingType === 'help') {
                    await playHelpAlert();
                  } else {
                    await playOkChime();
                  }
                }
              }}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-clinical-500 hover:bg-clinical-400 text-white font-bold text-xs cursor-pointer transition-colors"
            >
              {t.audioBlocked.enableBtn}
            </button>
            <button
              type="button"
              onClick={() => setAudioBlockedType(null)}
              aria-label={t.audioBlocked.dismissBtn}
              className="min-w-[38px] min-h-[38px] rounded-xl hover:bg-white/10 text-slate-300 flex items-center justify-center cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Feedback Toast for Web Push Activation / Unsubscribe */}
      {pushToast && (
        <div
          role="status"
          className={`fixed bottom-4 inset-x-4 z-40 max-w-xl mx-auto rounded-2xl border shadow-xl px-4 py-3 flex items-center justify-between gap-3 ${
            pushToast.tone === 'ok'
              ? 'bg-emerald-800 border-emerald-600 text-white'
              : 'bg-ink border-clinical-400/50 text-white'
          }`}
        >
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <Bell size={18} className="shrink-0" />
            <span>{pushToast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setPushToast(null)}
            aria-label={t.audioBlocked.dismissBtn}
            className="min-w-[36px] min-h-[36px] rounded-xl hover:bg-white/10 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <SettingsModal
        isOpen={settingsOpen}
        t={t}
        settings={settings}
        syncState={syncState}
        syncErrorDetail={syncErrorDetail}
        soundEnabled={soundEnabled}
        notifPermission={notifPermission}
        pushSubscribed={pushSubscribed}
        pushBusy={pushBusy}
        onEnablePush={handleEnablePush}
        onDisablePush={handleDisablePush}
        onToggleSound={() => setSoundEnabled((prev) => !prev)}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
      />
    </div>
  );
}
