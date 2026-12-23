import type { Language } from './types';

export interface Translations {
  appName: string;
  appTagline: string;
  tabs: {
    mobile: string;
    family: string;
    watch: string;
  };
  topBar: {
    largeText: string;
    largeTextTitle: string;
    langToggle: string;
    settings: string;
    liveConnected: string;
    localMode: string;
    syncing: string;
    syncError: string;
  };
  onboarding: {
    title: string;
    subtitle: string;
    codeLabel: string;
    codePlaceholder: string;
    joinBtn: string;
    orLabel: string;
    createBtn: string;
    createHint: string;
    emptyError: string;
    settingsBtn: string;
  };
  empty: {
    title: string;
    subtitle: string;
    addFirstBtn: string;
    familyHint: string;
  };
  status: {
    ok: string;
    waiting: string;
    help: string;
  };
  mobile: {
    activeProfile: string;
    switchMember: string;
    currentStatus: string;
    lastCheckIn: string;
    never: string;
    gpsLocation: string;
    openInMaps: string;
    locationHiddenPrivacy: string;
    locationUnavailable: string;
    refreshLocation: string;
    locating: string;
    imOkBtn: string;
    imOkSub: string;
    imOkConfirmed: string;
    needHelpBtn: string;
    needHelpSub: string;
    confirmHelpTitle: string;
    confirmHelpDesc: string;
    requestNowBtn: string;
    cancelHelpBtn: string;
    helpActiveTitle: string;
    helpActiveDesc: string;
    markSafeBtn: string;
    reminderNoticeTitle: string;
    familyPulse: string;
    viewFamilyRadar: string;
    recentCheckins: string;
    privacyPrefix: string;
  };
  family: {
    title: string;
    subtitle: string;
    inviteCodeLabel: string;
    copyCode: string;
    copied: string;
    addMemberBtn: string;
    memberNameLabel: string;
    memberRoleLabel: string;
    saveMember: string;
    cancel: string;
    membersSection: string;
    activeTag: string;
    setActiveBtn: string;
    removeMemberBtn: string;
    removeConfirmTitle: string;
    removeConfirmDesc: string;
    removeConfirmAction: string;
    removeLastMemberHint: string;
    lastUpdated: string;
    privacyLabel: string;
    privacyAlways: string;
    privacyEmergency: string;
    openMaps: string;
    locationHiddenNote: string;
    noLocationYet: string;
    locateMemberBtn: string;
    locatingMember: string;
    locateAllowedTitle: string;
    locateBlockedNotice: string;
    locateUnavailableNotice: string;
    coordinatesLabel: string;
    locatedAtLabel: string;
    focusedOnRadar: string;
    sendReminderBtn: string;
    sendAllRemindersBtn: string;
    reminderSentTag: string;
    radarTitle: string;
    radarSubtitle: string;
    radarCenterLabel: string;
    activityTitle: string;
    noActivity: string;
    rolePresets: {
      father: string;
      mother: string;
      son: string;
      daughter: string;
      grandfather: string;
      grandmother: string;
      caregiver: string;
    };
  };
  watch: {
    title: string;
    subtitle: string;
    watchModelLabel: string;
    imOkShort: string;
    needHelpShort: string;
    confirmTitle: string;
    requestNowShort: string;
    cancelShort: string;
    syncedBadge: string;
    locationShared: string;
    locationEmergencyOnly: string;
    crownHint: string;
    activeWearer: string;
    liveMirrorTitle: string;
    liveMirrorDesc: string;
    batteryLabel: string;
  };
  urgentBanner: {
    title: string;
    subtitle: string;
    openLocation: string;
    resolveBtn: string;
  };
  settings: {
    title: string;
    subtitle: string;
    supabaseUrlLabel: string;
    supabaseKeyLabel: string;
    supabaseKeyPlaceholder: string;
    familyCodeLabel: string;
    saveBtn: string;
    clearKeyBtn: string;
    closeBtn: string;
    savedToast: string;
    connectionModeLabel: string;
    localExplanation: string;
    connectedExplanation: string;
    errorExplanation: string;
    sqlTitle: string;
    sqlHint: string;
    alertsSectionTitle: string;
    soundAlertsLabel: string;
    soundAlertsDesc: string;
    soundOn: string;
    soundOff: string;
    testSoundBtn: string;
    testingOk: string;
    testingHelp: string;
    enableNotifBtn: string;
    notifGranted: string;
    notifDenied: string;
    notifDefault: string;
    notifUnsupported: string;
    vapidPublicKeyLabel: string;
    vapidPublicKeyPlaceholder: string;
    vapidHint: string;
    pushFunctionLabel: string;
    pushSqlTitle: string;
    pushSqlHint: string;
    pushSubscribedStatus: string;
    pushTabOnlyStatus: string;
  };
  push: {
    enableBtn: string;
    enabledBtn: string;
    blockedBtn: string;
    subscribing: string;
    bannerTitle: string;
    bannerDesc: string;
    dismissBtn: string;
    vapidMissingNote: string;
    subscribedToast: string;
    unsubscribeBtn: string;
    unsubscribedToast: string;
  };
  audioBlocked: {
    message: string;
    enableBtn: string;
    dismissBtn: string;
  };
  activity: {
    checkin_ok: string;
    help_triggered: string;
    help_resolved: string;
    reminder_sent: string;
    member_added: string;
    member_removed: string;
    location_updated: string;
  };
  time: {
    justNow: string;
    minutesAgo: (n: number) => string;
    hoursAgo: (n: number) => string;
    daysAgo: (n: number) => string;
  };
}

export const translations: Record<Language, Translations> = {
  ar: {
    appName: 'أنا كويس',
    appTagline: 'طمأنينة العائلة وطلب المساعدة الفوري',
    tabs: {
      mobile: 'تطبيق الهاتف',
      family: 'دائرة العائلة والرادار',
      watch: 'الساعة الذكية',
    },
    topBar: {
      largeText: 'A+',
      largeTextTitle: 'تكبير الخط لكبار السن',
      langToggle: 'English',
      settings: 'الإعدادات',
      liveConnected: 'متصل بالبث المباشر',
      localMode: 'الوضع المحلي / غير متصل',
      syncing: 'جاري المزامنة...',
      syncError: 'خطأ في المزامنة (وضع محلي)',
    },
    onboarding: {
      title: 'أهلاً بك في أنا كويس',
      subtitle: 'أدخل كود عائلتك للانضمام إليها أو أنشئ كوداً جديداً قبل عرض أو جلب أي بيانات.',
      codeLabel: 'كود العائلة (Family Code)',
      codePlaceholder: 'مثال: AK-7429',
      joinBtn: 'الدخول إلى العائلة',
      orLabel: 'أو',
      createBtn: 'إنشاء كود عائلة جديد',
      createHint: 'سيتم توليد كود خاص بك يمكنك مشاركته مع أفراد عائلتك.',
      emptyError: 'يرجى إدخال كود العائلة أولاً.',
      settingsBtn: 'إعدادات المزامنة وSupabase',
    },
    empty: {
      title: 'لا يوجد أعضاء في هذه العائلة بعد',
      subtitle: 'أضف أول فرد من أفراد العائلة للبدء في الطمأنينة ومتابعة الحالة.',
      addFirstBtn: 'إضافة أول عضو',
      familyHint: 'استخدم النموذج بالأعلى لإضافة أفراد عائلتك ومشاركة كود العائلة معهم.',
    },
    status: {
      ok: 'بخير ومطمئن',
      waiting: 'في انتظار الاطمئنان',
      help: 'يحتاج مساعدة عاجلة',
    },
    mobile: {
      activeProfile: 'الملف النشط حالياً',
      switchMember: 'تبديل العضو',
      currentStatus: 'الحالة الحالية',
      lastCheckIn: 'آخر طمأنة',
      never: 'لم يتم بعد',
      gpsLocation: 'الموقع الجغرافي (GPS)',
      openInMaps: 'فتح في خرائط جوجل',
      locationHiddenPrivacy: 'مخفي (مشاركة عند الطوارئ فقط)',
      locationUnavailable: 'الموقع غير محدد بعد',
      refreshLocation: 'تحديث الموقع',
      locating: 'جاري تحديد الموقع...',
      imOkBtn: 'أنا كويس',
      imOkSub: 'ضغطة واحدة لطمأنة العائلة فوراً',
      imOkConfirmed: 'تم إرسال طمأنتك للعائلة بنجاح!',
      needHelpBtn: 'محتاج مساعدة',
      needHelpSub: 'نافذة تأكيد فورية بخيارين قبل إرسال نداء الطوارئ',
      confirmHelpTitle: 'تأكيد طلب المساعدة العاجلة؟',
      confirmHelpDesc: 'سيتم إرسال تنبيه طارئ فوراً لجميع أفراد العائلة مع إرفاق آخر موقع مسموح.',
      requestNowBtn: 'الطلب حالا',
      cancelHelpBtn: 'إلغاء',
      helpActiveTitle: 'تم تفعيل حالة الطوارئ!',
      helpActiveDesc: 'جميع أفراد العائلة يرون تنبيهك وموقعك الآن.',
      markSafeBtn: 'أنا بخير الآن — إنهاء الطوارئ',
      reminderNoticeTitle: 'تذكير اطمئنان من العائلة',
      familyPulse: 'ملخص حالة العائلة',
      viewFamilyRadar: 'عرض رادار العائلة',
      recentCheckins: 'آخر التحديثات',
      privacyPrefix: 'خصوصية الموقع:',
    },
    family: {
      title: 'دائرة العائلة والرادار المباشر',
      subtitle: 'متابعة حالة جميع أفراد العائلة ومواقعهم في الوقت الفعلي',
      inviteCodeLabel: 'كود العائلة المشترك',
      copyCode: 'نسخ الكود',
      copied: 'تم النسخ',
      addMemberBtn: 'إضافة فرد للعائلة',
      memberNameLabel: 'الاسم',
      memberRoleLabel: 'الصفة / الدور',
      saveMember: 'إضافة العضو',
      cancel: 'إلغاء',
      membersSection: 'أفراد العائلة',
      activeTag: 'الحساب النشط',
      setActiveBtn: 'استخدام هذا الحساب',
      removeMemberBtn: 'إزالة',
      removeConfirmTitle: 'هل أنت متأكد من إزالة هذا العضو؟',
      removeConfirmDesc: 'سيتم حذف العضو فوراً من قائمة العائلة ومزامنة الحذف مع باقي الأجهزة.',
      removeConfirmAction: 'تأكيد الإزالة',
      removeLastMemberHint: 'يجب أن يبقى عضو واحد على الأقل في دائرة العائلة',
      lastUpdated: 'آخر تحديث',
      privacyLabel: 'مشاركة الموقع',
      privacyAlways: 'مشاركة دائمة',
      privacyEmergency: 'عند الطوارئ فقط',
      openMaps: 'خرائط جوجل',
      locationHiddenNote: 'الموقع محمي (يظهر عند الطوارئ فقط)',
      noLocationYet: 'لم يتم تسجيل موقع GPS بعد',
      locateMemberBtn: 'تحديد موقع العضو',
      locatingMember: 'جاري الجلب...',
      locateAllowedTitle: 'آخر موقع متزامن',
      locateBlockedNotice: 'هذا العضو أوقف مشاركة الموقع حالياً (عند الطوارئ فقط).',
      locateUnavailableNotice: 'لا تتوفر إحداثيات GPS مسجلة لهذا العضو بعد.',
      coordinatesLabel: 'الإحداثيات',
      locatedAtLabel: 'الوقت',
      focusedOnRadar: 'تم التركيز على الرادار',
      sendReminderBtn: 'إرسال تذكير اطمئنان',
      sendAllRemindersBtn: 'تذكير المنتظرين',
      reminderSentTag: 'تم إرسال تذكير',
      radarTitle: 'رادار العائلة المباشر',
      radarSubtitle: 'توزيع نسبي لمواقع وحالة أفراد العائلة',
      radarCenterLabel: 'مركز العائلة',
      activityTitle: 'سجل النشاط المباشر',
      noActivity: 'لا يوجد نشاط مسجل حتى الآن.',
      rolePresets: {
        father: 'الأب',
        mother: 'الأم',
        son: 'الابن',
        daughter: 'الابنة',
        grandfather: 'الجد',
        grandmother: 'الجدة',
        caregiver: 'مقدم رعاية',
      },
    },
    watch: {
      title: 'واجهة الساعة الذكية المتزامنة',
      subtitle: 'تجربة سريعة على المعصم متزامنة لحظياً مع الهاتف والرادار',
      watchModelLabel: 'ساعة أنا كويس',
      imOkShort: 'أنا كويس',
      needHelpShort: 'محتاج مساعدة',
      confirmTitle: 'طلب المساعدة الآن؟',
      requestNowShort: 'الطلب حالا',
      cancelShort: 'إلغاء',
      syncedBadge: 'متزامنة لحظياً',
      locationShared: 'الموقع مفعل',
      locationEmergencyOnly: 'عند الطوارئ',
      crownHint: 'التاج الرقمي للتبديل السريع',
      activeWearer: 'مرتدي الساعة',
      liveMirrorTitle: 'المزامنة الفورية مع باقي الأجهزة',
      liveMirrorDesc: 'أي ضغطة على الساعة تحدث شاشة الهاتف ورادار العائلة وقاعدة البيانات فوراً.',
      batteryLabel: 'البطارية',
    },
    urgentBanner: {
      title: 'تنبيه طوارئ عاجل!',
      subtitle: 'يطلب المساعدة العاجلة الآن',
      openLocation: 'عرض الموقع على الخريطة',
      resolveBtn: 'تم الاطمئنان / إنهاء التنبيه',
    },
    settings: {
      title: 'إعدادات المزامنة وقاعدة البيانات',
      subtitle: 'قم بربط مشروع Supabase للمزامنة اللحظية بين جميع أجهزة العائلة',
      supabaseUrlLabel: 'رابط مشروع Supabase (Project URL)',
      supabaseKeyLabel: 'مفتاح Supabase العام (anon / public key)',
      supabaseKeyPlaceholder: 'الصق مفتاح eyJhbGciOi... هنا',
      familyCodeLabel: 'كود العائلة المشترك (Family Code)',
      saveBtn: 'حفظ والاتصال',
      clearKeyBtn: 'مسح المفتاح (الوضع المحلي)',
      closeBtn: 'إغلاق',
      savedToast: 'تم حفظ الإعدادات وتحديث الاتصال',
      connectionModeLabel: 'حالة الاتصال الحالية',
      localExplanation: 'يعمل التطبيق محلياً عبر التخزين في المتصفح. أضف مفتاح Supabase لتفعيل المزامنة بين الأجهزة.',
      connectedExplanation: 'المزامنة المباشرة مفعّلة مع جدول family_status عبر Supabase Realtime.',
      errorExplanation: 'تعذر الاتصال بـ Supabase — تأكد من المفتاح أو إنشاء جدول family_status. تم الحفظ محلياً.',
      sqlTitle: 'هيكل جدول Supabase المطلوب (family_status)',
      sqlHint: 'تأكد من وجود الجدول وتفعيل Realtime عليه في لوحة Supabase:',
      alertsSectionTitle: 'التنبيهات الصوتية وإشعارات المتصفح',
      soundAlertsLabel: 'تفعيل صوت الإشعارات',
      soundAlertsDesc: 'تشغيل نغمة هادئة عند الاطمئنان وصوت تنبيه متكرر عند طلب المساعدة',
      soundOn: 'مفعّل',
      soundOff: 'مكتوم',
      testSoundBtn: 'تجربة الصوت',
      testingOk: 'جاري تجربة نغمة "أنا كويس"...',
      testingHelp: 'جاري تجربة تنبيه "محتاج مساعدة"...',
      enableNotifBtn: 'تفعيل إشعارات المتصفح',
      notifGranted: 'إشعارات المتصفح مفعّلة',
      notifDenied: 'تم رفض الإشعارات من المتصفح',
      notifDefault: 'الإشعارات غير مفعّلة بعد',
      notifUnsupported: 'المتصفح لا يدعم الإشعارات',
      vapidPublicKeyLabel: 'مفتاح VAPID العام (Public Key فقط)',
      vapidPublicKeyPlaceholder: 'الصق مفتاح VAPID العام هنا لتفعيل إشعارات الخلفية',
      vapidHint: 'المفتاح الخاص (Private Key) يُحفظ فقط في إعدادات Edge Function على Supabase ولا يوضع أبداً داخل التطبيق.',
      pushFunctionLabel: 'اسم دالة إرسال الإشعارات (Edge Function)',
      pushSqlTitle: 'جدول اشتراكات الإشعارات (push_subscriptions)',
      pushSqlHint: 'أنشئ هذا الجدول في Supabase لحفظ اشتراكات الإشعارات لكل عضو مرتبط بـ family_code:',
      pushSubscribedStatus: 'اشتراك Web Push بالخلفية مفعّل ومسجل لهذا الجهاز',
      pushTabOnlyStatus: 'إشعارات المتصفح مفعّلة (أضف مفتاح VAPID العام لإشعارات إغلاق التطبيق)',
    },
    push: {
      enableBtn: 'تفعيل الإشعارات',
      enabledBtn: 'الإشعارات مفعّلة',
      blockedBtn: 'الإشعارات محظورة',
      subscribing: 'جاري التفعيل...',
      bannerTitle: 'فعّل الإشعارات ليصلك تنبيه فوري',
      bannerDesc: 'احصل على إشعار فوري عند ضغط أي عضو في العائلة على «أنا كويس» أو زر الطوارئ حتى لو كان التطبيق مغلقاً.',
      dismissBtn: 'لاحقاً',
      vapidMissingNote: 'تم تفعيل إشعارات المتصفح والـ Service Worker. لتفعيل الإشعارات أثناء إغلاق التطبيق، أضف مفتاح VAPID العام في الإعدادات.',
      subscribedToast: 'تم تفعيل إشعارات الخلفية وحفظ اشتراك جهازك بنجاح!',
      unsubscribeBtn: 'إلغاء اشتراك الإشعارات',
      unsubscribedToast: 'تم إلغاء اشتراك إشعارات الخلفية لهذا الجهاز.',
    },
    audioBlocked: {
      message: 'حظر المتصفح تشغيل صوت التنبيه تلقائياً — اضغط لتفعيل الصوت.',
      enableBtn: 'تفعيل الصوت الآن',
      dismissBtn: 'إغلاق',
    },
    activity: {
      checkin_ok: 'أكد أنه بخير ومطمئن',
      help_triggered: 'أرسل نداء مساعدة عاجل!',
      help_resolved: 'تم إنهاء حالة الطوارئ والاطمئنان',
      reminder_sent: 'أرسل تذكير اطمئنان',
      member_added: 'انضم إلى دائرة العائلة',
      member_removed: 'تمت إزالته من دائرة العائلة',
      location_updated: 'قام بتحديث موقعه الجغرافي',
    },
    time: {
      justNow: 'الآن',
      minutesAgo: (n) => `منذ ${n} د`,
      hoursAgo: (n) => `منذ ${n} س`,
      daysAgo: (n) => `منذ ${n} يوم`,
    },
  },
  en: {
    appName: 'Ana Kwayes',
    appTagline: 'Family Reassurance & Urgent Help',
    tabs: {
      mobile: 'Mobile App',
      family: 'Family & Radar',
      watch: 'Smart Watch',
    },
    topBar: {
      largeText: 'A+',
      largeTextTitle: 'Enlarge text for older adults',
      langToggle: 'عربي',
      settings: 'Settings',
      liveConnected: 'Live Sync Connected',
      localMode: 'Local Mode / Offline',
      syncing: 'Syncing...',
      syncError: 'Sync Error (Local Fallback)',
    },
    onboarding: {
      title: 'Welcome to Ana Kwayes',
      subtitle: 'Enter your family code to join or create a new code before viewing or fetching any data.',
      codeLabel: 'Family Code',
      codePlaceholder: 'e.g. AK-7429',
      joinBtn: 'Join Family Circle',
      orLabel: 'or',
      createBtn: 'Create New Family Code',
      createHint: 'A unique code will be generated for you to share with your family.',
      emptyError: 'Please enter a family code first.',
      settingsBtn: 'Sync & Supabase Settings',
    },
    empty: {
      title: 'No family members yet',
      subtitle: 'Add your first family member to start check-ins and live reassurance.',
      addFirstBtn: 'Add First Member',
      familyHint: 'Use the form above to add family members and share your family code.',
    },
    status: {
      ok: 'OK & Safe',
      waiting: 'Waiting Check-in',
      help: 'Needs Urgent Help',
    },
    mobile: {
      activeProfile: 'Active Family Member',
      switchMember: 'Switch Member',
      currentStatus: 'Current Status',
      lastCheckIn: 'Last Check-in',
      never: 'Not yet',
      gpsLocation: 'GPS Location',
      openInMaps: 'Open in Google Maps',
      locationHiddenPrivacy: 'Hidden (Emergency Only)',
      locationUnavailable: 'Location not captured yet',
      refreshLocation: 'Update GPS',
      locating: 'Locating...',
      imOkBtn: "I'm OK",
      imOkSub: 'Single tap to reassure your family immediately',
      imOkConfirmed: 'Check-in sent! Your family knows you are OK.',
      needHelpBtn: 'Need Help',
      needHelpSub: 'Immediate two-choice confirmation before sending alert',
      confirmHelpTitle: 'Send Urgent Help Request?',
      confirmHelpDesc: 'An urgent alert and your latest permitted GPS location will be broadcast to all family devices immediately.',
      requestNowBtn: 'Request Now',
      cancelHelpBtn: 'Cancel',
      helpActiveTitle: 'Urgent Help Alert Active!',
      helpActiveDesc: 'All connected family devices see your alert and location.',
      markSafeBtn: "I'm Safe Now — Resolve Alert",
      reminderNoticeTitle: 'Check-in Reminder from Family',
      familyPulse: 'Family Circle Pulse',
      viewFamilyRadar: 'Open Family Radar',
      recentCheckins: 'Recent Activity',
      privacyPrefix: 'Location Privacy:',
    },
    family: {
      title: 'Family Circle & Live Radar',
      subtitle: 'Monitor loved ones, privacy settings, and real-time locations',
      inviteCodeLabel: 'Shared Family Code',
      copyCode: 'Copy Code',
      copied: 'Copied',
      addMemberBtn: 'Add Family Member',
      memberNameLabel: 'Name',
      memberRoleLabel: 'Family Role',
      saveMember: 'Add Member',
      cancel: 'Cancel',
      membersSection: 'Family Members',
      activeTag: 'Active',
      setActiveBtn: 'Switch to Profile',
      removeMemberBtn: 'Remove',
      removeConfirmTitle: 'Are you sure you want to remove this member?',
      removeConfirmDesc: 'This member will be removed immediately from your family circle and synced across all devices.',
      removeConfirmAction: 'Confirm Remove',
      removeLastMemberHint: 'At least one member must remain in the family circle',
      lastUpdated: 'Last Updated',
      privacyLabel: 'Location Sharing',
      privacyAlways: 'Always Share',
      privacyEmergency: 'Emergency Only',
      openMaps: 'Google Maps',
      locationHiddenNote: 'Protected (Visible in emergencies only)',
      noLocationYet: 'No GPS coordinates recorded yet',
      locateMemberBtn: 'Locate Member',
      locatingMember: 'Locating...',
      locateAllowedTitle: 'Latest Synced Location',
      locateBlockedNotice: 'Location sharing is currently turned off by this member (Emergency Only).',
      locateUnavailableNotice: 'No GPS coordinates have been recorded for this member yet.',
      coordinatesLabel: 'Coordinates',
      locatedAtLabel: 'Updated',
      focusedOnRadar: 'Focused on Radar',
      sendReminderBtn: 'Send Check-in Reminder',
      sendAllRemindersBtn: 'Remind Waiting',
      reminderSentTag: 'Reminder Sent',
      radarTitle: 'Live Family Radar',
      radarSubtitle: 'Relative positions and live status indicators',
      radarCenterLabel: 'Family Hub',
      activityTitle: 'Live Activity Log',
      noActivity: 'No activity recorded yet.',
      rolePresets: {
        father: 'Father',
        mother: 'Mother',
        son: 'Son',
        daughter: 'Daughter',
        grandfather: 'Grandfather',
        grandmother: 'Grandmother',
        caregiver: 'Caregiver',
      },
    },
    watch: {
      title: 'Synced Smart Watch Companion',
      subtitle: 'One-tap wrist interface synced live with Mobile and Family Radar',
      watchModelLabel: 'Ana Kwayes Watch',
      imOkShort: "I'm OK",
      needHelpShort: 'Need Help',
      confirmTitle: 'Request Help Now?',
      requestNowShort: 'Request Now',
      cancelShort: 'Cancel',
      syncedBadge: 'Live Synced',
      locationShared: 'GPS Shared',
      locationEmergencyOnly: 'Emergency Only',
      crownHint: 'Tap Crown to switch wearer',
      activeWearer: 'Active Wearer',
      liveMirrorTitle: 'Real-Time Cross-Device Mirroring',
      liveMirrorDesc: 'Every tap inside the watch face updates the Mobile App, Family Radar, Activity Log, and Supabase immediately.',
      batteryLabel: 'Battery',
    },
    urgentBanner: {
      title: 'Urgent Help Alert!',
      subtitle: 'is requesting immediate assistance',
      openLocation: 'View on Google Maps',
      resolveBtn: 'Mark Safe / Resolve',
    },
    settings: {
      title: 'Sync & Database Settings',
      subtitle: 'Connect your Supabase project for live cross-device family sync',
      supabaseUrlLabel: 'Supabase Project URL',
      supabaseKeyLabel: 'Supabase Anon / Public API Key',
      supabaseKeyPlaceholder: 'Paste your eyJhbGciOi... key here',
      familyCodeLabel: 'Shared Family Code',
      saveBtn: 'Save & Connect',
      clearKeyBtn: 'Clear Key (Local Mode)',
      closeBtn: 'Close',
      savedToast: 'Settings saved and connection updated',
      connectionModeLabel: 'Current Sync Status',
      localExplanation: 'Running in Local Mode via browser storage. Paste your Supabase anon key to sync across devices.',
      connectedExplanation: 'Live Realtime sync is active with the family_status table.',
      errorExplanation: 'Could not reach Supabase — verify your key or family_status table. Changes remain saved locally.',
      sqlTitle: 'Required Supabase Table (family_status)',
      sqlHint: 'Ensure this table exists and Realtime is enabled in your Supabase dashboard:',
      alertsSectionTitle: 'Sound Alerts & Browser Notifications',
      soundAlertsLabel: 'Sound Alerts',
      soundAlertsDesc: 'Play a calm chime on OK check-ins and a 3-pulse alert for urgent help',
      soundOn: 'Enabled',
      soundOff: 'Muted',
      testSoundBtn: 'Test Sound',
      testingOk: 'Playing "I\'m OK" chime...',
      testingHelp: 'Playing 3-pulse "Need Help" alert...',
      enableNotifBtn: 'Enable Browser Notifications',
      notifGranted: 'Browser notifications enabled',
      notifDenied: 'Notifications blocked in browser settings',
      notifDefault: 'Notifications not enabled yet',
      notifUnsupported: 'Browser notifications unsupported',
      vapidPublicKeyLabel: 'VAPID Public Key (Public key only)',
      vapidPublicKeyPlaceholder: 'Paste your Base64url VAPID public key here',
      vapidHint: 'Keep your VAPID Private Key strictly inside Supabase Edge Function secrets — never in the frontend.',
      pushFunctionLabel: 'Push Edge Function Name',
      pushSqlTitle: 'Push Subscriptions Table (push_subscriptions)',
      pushSqlHint: 'Run this SQL in Supabase to store each member\'s push subscription tied to family_code:',
      pushSubscribedStatus: 'Background Web Push subscription active on this device',
      pushTabOnlyStatus: 'Browser notifications enabled (add VAPID public key for closed-app push)',
    },
    push: {
      enableBtn: 'Enable Notifications',
      enabledBtn: 'Notifications On',
      blockedBtn: 'Notifications Blocked',
      subscribing: 'Enabling...',
      bannerTitle: 'Turn on notifications for instant alerts',
      bannerDesc: 'Receive instant alerts whenever a family member taps "I\'m OK" or Urgent Help — even when the app is closed.',
      dismissBtn: 'Later',
      vapidMissingNote: 'Service Worker and browser notifications enabled. Add your VAPID public key in Settings to activate closed-app Web Push.',
      subscribedToast: 'Background push notifications enabled and saved for this device!',
      unsubscribeBtn: 'Disable Push Subscription',
      unsubscribedToast: 'Background push subscription removed from this device.',
    },
    audioBlocked: {
      message: 'Browser blocked automatic alert audio — tap once to enable sound.',
      enableBtn: 'Enable Sound',
      dismissBtn: 'Dismiss',
    },
    activity: {
      checkin_ok: 'checked in as OK & Safe',
      help_triggered: 'triggered an Urgent Help alert!',
      help_resolved: 'resolved the urgent alert',
      reminder_sent: 'received a check-in reminder',
      member_added: 'joined the Family Circle',
      member_removed: 'was removed from the Family Circle',
      location_updated: 'updated GPS location',
    },
    time: {
      justNow: 'Just now',
      minutesAgo: (n) => `${n}m ago`,
      hoursAgo: (n) => `${n}h ago`,
      daysAgo: (n) => `${n}d ago`,
    },
  },
};
