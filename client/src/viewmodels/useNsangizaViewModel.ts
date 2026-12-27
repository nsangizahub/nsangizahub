import { useCallback, useEffect, useRef, useState } from 'react';
import {
  EMPTY_SITE_CONTENT,
  type AppointmentItem,
  type AppointmentStatus,
  type AuditLogEntry,
  type BookItem,
  type CheckInDomainScore,
  type CheckInEntry,
  type CheckInQuestion,
  type ConsultationMessage,
  type ConsultationType,
  type EducationalResource,
  type EmergencyContact,
  type LanguageCode,
  type LegalSection,
  type ManagedUserRecord,
  type PageId,
  type PaymentMethod,
  type PaymentRecord,
  type ProfessionalProfile,
  type PublicStaffProfile,
  type SeminarItem,
  type ServiceCategory,
  type SiteContentConfig,
  type SocialLinks,
  type UserLocationRecord,
  type UserSession,
  type VerificationStatus,
} from '../models/nsangizaModels';
import { TRANSLATIONS } from '../models/translations';
import {
  apiClient,
  type BootstrapPayload,
  type DashboardPayload,
  type ProfessionalAdminInput,
  type ProfessionalAdminSaveResult,
} from '../services/apiClient';
import { pageFromPathname, pathForPage } from '../services/routes';
import {
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
  requestCurrentGpsLocation,
  sendBrandedBrowserNotification,
  startGpsWatch,
  stopGpsWatch,
  type BrowserNotificationPermission,
} from '../services/devicePermissions';
import { downloadVerifiedPaymentPdf } from '../services/paymentReceiptPdf';
import {
  appendUniqueMessage,
  buildBrandNotificationPayload,
  canAccessAppointmentThread,
  canTransitionAppointment,
  shouldSkipPreloader,
  type DirectoryFilterState,
} from './filters';

const DEFAULT_FILTERS: DirectoryFilterState = {
  search: '',
  category: 'ALL',
  city: 'ALL',
  language: 'ALL',
  consultationType: 'ALL',
  maxPriceRwf: null,
  verifiedOnly: false,
};

const LANGUAGE_STORAGE_KEY = 'nsangiza_language';

function readStoredLanguage(): LanguageCode {
  if (typeof window === 'undefined') return 'en';
  try {
    const raw = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (raw === 'en' || raw === 'rw' || raw === 'fr') return raw;
  } catch {
    // storage may be unavailable in private mode
  }
  return 'en';
}

function persistLanguage(code: LanguageCode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
  } catch {
    // ignore storage failures
  }
}

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

function initialPage(): PageId {
  if (typeof window === 'undefined') return 'home';
  return pageFromPathname(window.location.pathname);
}

const PUBLIC_CACHE_KEY = 'nsangiza_public_content_v1';
const PUBLIC_CACHE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const BOOT_PROGRESS_MAX_MS = 8_000;

type CachedPublicContent = Partial<BootstrapPayload>;

function arrayOrEmpty<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function readCachedPublicContent(): CachedPublicContent | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PUBLIC_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { cachedAt?: unknown; data?: unknown };
    if (
      typeof parsed?.cachedAt !== 'number' ||
      Date.now() - parsed.cachedAt > PUBLIC_CACHE_MAX_AGE_MS ||
      !parsed.data ||
      typeof parsed.data !== 'object'
    ) {
      return null;
    }
    return parsed.data as CachedPublicContent;
  } catch {
    return null;
  }
}

function writeCachedPublicContent(data: BootstrapPayload): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      PUBLIC_CACHE_KEY,
      JSON.stringify({ cachedAt: Date.now(), data })
    );
  } catch {
    // Storage may be unavailable or full; network loading still works.
  }
}

let cachedPublicContent: CachedPublicContent | null | undefined;
function initialPublicContent(): CachedPublicContent | null {
  if (cachedPublicContent === undefined) {
    cachedPublicContent = readCachedPublicContent();
  }
  return cachedPublicContent;
}

export function useNsangizaViewModel() {
  const cachedContent = initialPublicContent();
  const [activePage, setActivePage] = useState<PageId>(initialPage);
  const [language, setLanguageState] = useState<LanguageCode>(readStoredLanguage);
  const [isBootLoading, setIsBootLoading] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return !shouldSkipPreloader(window.location.search);
  });
  const [isBootFading, setIsBootFading] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [routeLoaderKey, setRouteLoaderKey] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);

  // Auth session lives in memory; refresh token stays in an httpOnly cookie.
  const [session, setSession] = useState<UserSession | null>(null);
  const sessionRef = useRef<UserSession | null>(null);
  const [notificationPermission, setNotificationPermission] =
    useState<BrowserNotificationPermission>(() => getBrowserNotificationPermission());
  const [locationRecord, setLocationRecord] = useState<UserLocationRecord | null>(null);
  const [gpsWatching, setGpsWatching] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const gpsWatchRef = useRef<number | null>(null);

  // Public catalogue is hydrated from a short-lived cache for instant paint,
  // then refreshed from /api/bootstrap in the background.
  const [professionals, setProfessionals] = useState<ProfessionalProfile[]>(() =>
    arrayOrEmpty<ProfessionalProfile>(cachedContent?.professionals)
  );
  const [staffProfiles, setStaffProfiles] = useState<PublicStaffProfile[]>(() =>
    arrayOrEmpty<PublicStaffProfile>(cachedContent?.staffProfiles)
  );
  const [seminars, setSeminars] = useState<SeminarItem[]>(() =>
    arrayOrEmpty<SeminarItem>(cachedContent?.seminars)
  );
  const [resources, setResources] = useState<EducationalResource[]>(() =>
    arrayOrEmpty<EducationalResource>(cachedContent?.resources)
  );
  const [books, setBooks] = useState<BookItem[]>(() =>
    arrayOrEmpty<BookItem>(cachedContent?.books)
  );
  const [siteContent, setSiteContent] = useState<SiteContentConfig>(() => ({
    ...EMPTY_SITE_CONTENT,
    ...(cachedContent?.siteContent && typeof cachedContent.siteContent === 'object'
      ? cachedContent.siteContent
      : {}),
  }));
  const [emergencyContacts, setEmergencyContacts] = useState<EmergencyContact[]>(() =>
    arrayOrEmpty<EmergencyContact>(cachedContent?.emergencyContacts)
  );
  const [privacySections, setPrivacySections] = useState<LegalSection[]>(() =>
    arrayOrEmpty<LegalSection>(cachedContent?.privacySections)
  );
  const [termsSections, setTermsSections] = useState<LegalSection[]>(() =>
    arrayOrEmpty<LegalSection>(cachedContent?.termsSections)
  );
  const [checkInQuestions, setCheckInQuestions] = useState<CheckInQuestion[]>(() =>
    arrayOrEmpty<CheckInQuestion>(cachedContent?.checkInQuestions)
  );
  const [superAdminRegistrationOpen, setSuperAdminRegistrationOpen] = useState(
    cachedContent?.superAdminRegistrationOpen !== false
  );

  // Authenticated, role-scoped data (loaded from /api/me/dashboard).
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [checkIns, setCheckIns] = useState<CheckInEntry[]>([]);
  const [seminarRegistrations, setSeminarRegistrations] = useState<string[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [messages, setMessages] = useState<ConsultationMessage[]>([]);
  const messagesRef = useRef<ConsultationMessage[]>([]);
  const [savedResourceIds, setSavedResourceIds] = useState<string[]>([]);
  const [managedUsers, setManagedUsers] = useState<ManagedUserRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);

  const [directoryFilters, setDirectoryFilters] =
    useState<DirectoryFilterState>(DEFAULT_FILTERS);
  const [resourceTab, setResourceTab] = useState<'articles' | 'seminars' | 'books'>('articles');

  // Modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authVariant, setAuthVariant] = useState<'standard' | 'superadmin'>('standard');
  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);
  const [selectedProfessional, setSelectedProfessional] =
    useState<ProfessionalProfile | null>(null);
  const [bookingProfessional, setBookingProfessional] =
    useState<ProfessionalProfile | null>(null);
  const [selectedResource, setSelectedResource] = useState<EducationalResource | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const t = TRANSLATIONS[language];

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const notify = useCallback((message: string) => {
    setStatusNotice(message);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === message ? null : prev));
    }, 4200);
  }, []);

  const pushPath = useCallback((page: PageId) => {
    if (typeof window === 'undefined') return;
    const path = pathForPage(page);
    if (window.location.pathname !== path) {
      window.history.pushState({ page }, '', path);
    }
  }, []);

  const applyDashboard = useCallback((dash: DashboardPayload, user: UserSession) => {
    setAppointments(dash.appointments ?? []);
    setPayments(dash.payments ?? []);
    setMessages(dash.messages ?? []);
    messagesRef.current = dash.messages ?? [];
    setCheckIns(dash.checkIns ?? []);
    setSeminarRegistrations(dash.seminarRegistrations ?? []);
    setSavedResourceIds(dash.savedResourceIds ?? []);
    setManagedUsers(dash.managedUsers ?? []);
    setAuditLogs(dash.auditLogs ?? []);
    if (dash.checkInQuestions) {
      setCheckInQuestions(dash.checkInQuestions);
    }
    if (user.role === 'SUPER_ADMIN') {
      if (dash.professionals) setProfessionals(dash.professionals);
      if (dash.staffProfiles) setStaffProfiles(dash.staffProfiles);
    }
  }, []);

  const loadDashboardFor = useCallback(
    async (user: UserSession, silent = false): Promise<void> => {
      try {
        const dash = await apiClient.fetchDashboard();
        applyDashboard(dash, user);
      } catch (err) {
        if (!silent) {
          notify(errorMessage(err, 'Unable to load your workspace data right now.'));
        }
      }
    },
    [applyDashboard, notify]
  );

  const refreshDashboard = useCallback(async (): Promise<void> => {
    const user = sessionRef.current;
    if (!user) return;
    try {
      const dash = await apiClient.fetchDashboard();
      applyDashboard(dash, user);
    } catch {
      // background refresh is best-effort
    }
  }, [applyDashboard]);

  const auditTimerRef = useRef<number | null>(null);
  const appendAudit = useCallback(
    (_action: string, _target: string, _actorOverride?: string) => {
      if (sessionRef.current?.role !== 'SUPER_ADMIN') return;
      if (auditTimerRef.current !== null) window.clearTimeout(auditTimerRef.current);
      auditTimerRef.current = window.setTimeout(() => {
        auditTimerRef.current = null;
        void refreshDashboard();
      }, 350);
    },
    [refreshDashboard]
  );

  const loadBootstrap = useCallback(
    async (silent = false): Promise<void> => {
      try {
        const data = await apiClient.fetchBootstrap();
        writeCachedPublicContent(data);
        setSiteContent({ ...EMPTY_SITE_CONTENT, ...(data.siteContent ?? {}) });
        setProfessionals(data.professionals ?? []);
        setStaffProfiles(data.staffProfiles ?? []);
        setSeminars(data.seminars ?? []);
        setResources(data.resources ?? []);
        setBooks(data.books ?? []);
        setEmergencyContacts(data.emergencyContacts ?? []);
        setPrivacySections(data.privacySections ?? []);
        setTermsSections(data.termsSections ?? []);
        setCheckInQuestions(data.checkInQuestions ?? []);
        setSuperAdminRegistrationOpen(data.superAdminRegistrationOpen !== false);
      } catch (err) {
        if (!silent) {
          notify(
            errorMessage(
              err,
              'Live content is unavailable right now. Please try again shortly.'
            )
          );
        }
      }
    },
    [notify]
  );

  // Load public content, restore any refresh-cookie session, and handle browser history.
  useEffect(() => {
    let cancelled = false;
    let bootFinishing = false;
    let bootFadeTimer: number | null = null;
    let bootMaxTimer: number | null = null;

    const onPopState = () => {
      setSelectedProfessional(null);
      setSelectedResource(null);
      setBookingProfessional(null);
      setActivePage(pageFromPathname(window.location.pathname));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', onPopState);

    const showInitialProgress = !shouldSkipPreloader(window.location.search);
    const finishBootProgress = () => {
      if (cancelled || bootFinishing) return;
      bootFinishing = true;
      if (bootMaxTimer !== null) {
        window.clearTimeout(bootMaxTimer);
        bootMaxTimer = null;
      }
      setIsBootFading(true);
      bootFadeTimer = window.setTimeout(() => {
        if (cancelled) return;
        setIsBootLoading(false);
        setIsBootFading(false);
      }, 160);
    };

    if (showInitialProgress) {
      bootMaxTimer = window.setTimeout(finishBootProgress, BOOT_PROGRESS_MAX_MS);
    }

    const bootstrapPromise = loadBootstrap();
    if (showInitialProgress) {
      void bootstrapPromise.then(finishBootProgress, finishBootProgress);
    }

    void (async () => {
      const user = await apiClient.restoreSession();
      if (cancelled || !user) return;
      sessionRef.current = user;
      setSession(user);
      void loadDashboardFor(user, true);
    })();

    return () => {
      cancelled = true;
      if (bootFadeTimer !== null) window.clearTimeout(bootFadeTimer);
      if (bootMaxTimer !== null) window.clearTimeout(bootMaxTimer);
      window.removeEventListener('popstate', onPopState);
      stopGpsWatch(gpsWatchRef.current);
      gpsWatchRef.current = null;
      if (auditTimerRef.current !== null) {
        window.clearTimeout(auditTimerRef.current);
        auditTimerRef.current = null;
      }
    };
  }, [loadBootstrap, loadDashboardFor]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 360);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const openAuth = useCallback((variant: 'standard' | 'superadmin' = 'standard') => {
    setAuthVariant(variant);
    setAuthModalOpen(true);
  }, []);

  const triggerDeviceNotice = useCallback(
    (
      kind:
        | 'BOOKING_REQUEST'
        | 'BOOKING_CONFIRMED'
        | 'MESSAGE'
        | 'PAYMENT_UPDATE'
        | 'VERIFICATION_DECISION'
        | 'INCOMING_CALL',
      detail: string
    ) => {
      const payload = buildBrandNotificationPayload(kind, detail);
      void sendBrandedBrowserNotification({ ...payload, url: '/' });
    },
    []
  );

  const enableNotifications = useCallback(async () => {
    const result = await requestBrowserNotificationPermission();
    setNotificationPermission(result);
    if (result === 'granted') {
      notify('Browser notifications enabled with Nsangiza Hub NH branding.');
      await sendBrandedBrowserNotification({
        ...buildBrandNotificationPayload(
          'BOOKING_CONFIRMED',
          'Notifications are active. You will receive booking, message, call, and payment alerts.'
        ),
        url: '/',
      });
    } else if (result === 'denied') {
      notify('Notifications were blocked. Enable them in your browser settings anytime.');
    }
  }, [notify]);

  const sendTestNotification = useCallback(async () => {
    const sent = await sendBrandedBrowserNotification({
      ...buildBrandNotificationPayload(
        'BOOKING_REQUEST',
        'Sample alert: A new consultation request is ready for review in Nsangiza Hub.'
      ),
      url: '/',
    });
    notify(
      sent
        ? 'Test notification sent with the Nsangiza Hub NH logo.'
        : 'Allow browser notifications first to preview desktop or phone alerts.'
    );
  }, [notify]);

  const syncLocationToBackend = useCallback(
    async (record: UserLocationRecord) => {
      if (!sessionRef.current) return;
      try {
        await apiClient.updateLocationConsent(record);
      } catch {
        // Non-blocking sync
      }
    },
    []
  );

  const captureGpsOnce = useCallback(async () => {
    setGpsError(null);
    try {
      const record = await requestCurrentGpsLocation();
      setLocationRecord(record);
      void syncLocationToBackend(record);
      notify(`Location captured near ${record.nearestCity} (${record.distanceKm} km).`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to read GPS location.';
      setGpsError(msg);
      notify(msg);
    }
  }, [notify, syncLocationToBackend]);

  const toggleGpsWatch = useCallback(() => {
    if (gpsWatching) {
      stopGpsWatch(gpsWatchRef.current);
      gpsWatchRef.current = null;
      setGpsWatching(false);
      notify('Real-time GPS tracking paused.');
      return;
    }
    setGpsError(null);
    const id = startGpsWatch(
      (record) => {
        setLocationRecord(record);
        void syncLocationToBackend(record);
      },
      (msg) => {
        setGpsError(msg);
        setGpsWatching(false);
      }
    );
    if (id !== null) {
      gpsWatchRef.current = id;
      setGpsWatching(true);
      notify('Real-time GPS tracking started with your consent.');
    }
  }, [gpsWatching, notify, syncLocationToBackend]);

  const revokeGps = useCallback(() => {
    stopGpsWatch(gpsWatchRef.current);
    gpsWatchRef.current = null;
    setGpsWatching(false);
    setLocationRecord(null);
    setGpsError(null);
    notify('Location sharing cleared.');
  }, [notify]);

  const setLanguage = useCallback((code: LanguageCode) => {
    setLanguageState(code);
    persistLanguage(code);
  }, []);

  const navigate = useCallback(
    (
      page: PageId,
      options?: {
        category?: 'ALL' | ServiceCategory;
        resourceTab?: 'articles' | 'seminars' | 'books';
      }
    ) => {
      if (options?.category) {
        setDirectoryFilters((prev) => ({ ...prev, category: options.category! }));
      }
      if (options?.resourceTab) {
        setResourceTab(options.resourceTab);
      }
      if (page === activePage) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setIsNavigating(true);
      setRouteLoaderKey((k) => k + 1);
      pushPath(page);
      setActivePage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      window.setTimeout(() => setIsNavigating(false), 120);
    },
    [activePage, pushPath]
  );

  const signIn = useCallback(
    (nextSession: UserSession, isNewRegistration = false) => {
      sessionRef.current = nextSession;
      setSession(nextSession);
      setAuthModalOpen(false);
      setAuthVariant('standard');
      pushPath('workspace');
      setActivePage('workspace');
      void loadDashboardFor(nextSession, true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      notify(
        isNewRegistration
          ? `Welcome, ${nextSession.name}. Complete your setup inside the workspace.`
          : `Signed in as ${nextSession.name}.`
      );
    },
    [loadDashboardFor, notify, pushPath]
  );

  const updateUserProfile = useCallback(
    (patch: {
      name: string;
      phone: string;
      city: string;
      bio: string;
      avatarUrl: string;
      socialLinks: SocialLinks;
    }) => {
      if (!session) return;
      const currentSession = session;
      void (async () => {
        try {
          const updated = await apiClient.updateProfile({
            name: patch.name,
            phone: patch.phone,
            city: patch.city,
            bio: patch.bio,
            avatarUrl: patch.avatarUrl || undefined,
            socialLinks: patch.socialLinks,
          });
          sessionRef.current = updated;
          setSession(updated);
          setManagedUsers((prev) =>
            prev.map((u) =>
              u.id === updated.id || u.email.toLowerCase() === updated.email.toLowerCase()
                ? {
                    ...u,
                    name: updated.name,
                    phone: updated.phone ?? '',
                    district: updated.city ?? '',
                    bio: updated.bio ?? '',
                    avatarUrl: updated.avatarUrl ?? u.avatarUrl,
                    socialLinks: updated.socialLinks,
                  }
                : u
            )
          );
          if (currentSession.role === 'PROFESSIONAL') {
            setProfessionals((prev) =>
              prev.map((p) =>
                p.id === updated.linkedProfessionalId || p.ownerUserId === updated.id
                  ? {
                      ...p,
                      name: updated.name,
                      city: updated.city ?? p.city,
                      biography: updated.bio || p.biography,
                      imageUrl: updated.avatarUrl || p.imageUrl,
                      contactPhone: updated.phone || p.contactPhone,
                      contactEmail: updated.email,
                      socialLinks: updated.socialLinks,
                    }
                  : p
              )
            );
          }
          appendAudit('Profile Updated', `${patch.name} (${updated.role})`, updated.name);
          void refreshDashboard();
          notify('Profile updated and share preview refreshed.');
        } catch (err) {
          notify(errorMessage(err, 'Unable to update your profile right now.'));
        }
      })();
    },
    [appendAudit, notify, refreshDashboard, session]
  );

  const signOut = useCallback(() => {
    void apiClient.logout();
    stopGpsWatch(gpsWatchRef.current);
    gpsWatchRef.current = null;
    setGpsWatching(false);
    sessionRef.current = null;
    setSession(null);
    setAppointments([]);
    setPayments([]);
    setMessages([]);
    messagesRef.current = [];
    setCheckIns([]);
    setSeminarRegistrations([]);
    setSavedResourceIds([]);
    setManagedUsers([]);
    setAuditLogs([]);
    setStaffProfiles((prev) => prev.filter((s) => s.published));
    setActivePage('home');
    pushPath('home');
    void loadBootstrap(true);
    notify('You have signed out securely.');
  }, [loadBootstrap, notify, pushPath]);

  const requestAppointment = useCallback(
    (input: {
      professional: ProfessionalProfile;
      category: ServiceCategory;
      consultationType: ConsultationType;
      scheduledDate: string;
      scheduledTime: string;
      notes: string;
    }) => {
      const current = sessionRef.current;
      if (!current) {
        setAuthVariant('standard');
        setAuthModalOpen(true);
        notify('Sign in with a member account to book a consultation.');
        return;
      }
      if (current.role !== 'USER') {
        notify('Only member accounts can book consultations. Sign in as a member to continue.');
        return;
      }
      void (async () => {
        try {
          const { appointment, payment } = await apiClient.createAppointment({
            professionalId: input.professional.id,
            category: input.category,
            consultationType: input.consultationType,
            scheduledDate: input.scheduledDate,
            scheduledTime: input.scheduledTime,
            notes: input.notes,
          });
          setAppointments((prev) => [appointment, ...prev.filter((a) => a.id !== appointment.id)]);
          setPayments((prev) => [payment, ...prev.filter((p) => p.id !== payment.id)]);
          appendAudit(
            'Appointment Requested',
            `${input.professional.name} (${input.scheduledDate} ${input.scheduledTime})`
          );
          triggerDeviceNotice(
            'BOOKING_REQUEST',
            `${input.professional.name} · ${input.scheduledDate} at ${input.scheduledTime} CAT`
          );
          setBookingProfessional(null);
          notify('Appointment requested. Payment stays pending until confirmed by both sides.');
        } catch (err) {
          notify(errorMessage(err, 'Unable to request this appointment right now.'));
        }
      })();
    },
    [appendAudit, notify, triggerDeviceNotice]
  );

  const updateAppointmentStatus = useCallback(
    (id: string, nextStatus: AppointmentStatus, followUpNote?: string) => {
      const current = appointments.find((a) => a.id === id);
      if (!current) return;
      if (!canTransitionAppointment(current.status, nextStatus)) {
        notify(`Cannot change an appointment from ${current.status.toLowerCase()} to ${nextStatus.toLowerCase()}.`);
        return;
      }
      void (async () => {
        try {
          const updated = await apiClient.transitionAppointment(id, nextStatus, followUpNote);
          setAppointments((prev) => prev.map((apt) => (apt.id === id ? updated : apt)));
          appendAudit('Appointment Updated', `${id} -> ${nextStatus}`);
          notify(`Appointment status updated to ${nextStatus.toLowerCase()}.`);
        } catch (err) {
          notify(errorMessage(err, 'Unable to update this appointment status.'));
        }
      })();
    },
    [appendAudit, appointments, notify]
  );

  const addCheckIn = useCallback(
    (entry: {
      mood: number;
      stress: number;
      reflection: string;
      tags?: string[];
      scorePercent?: number;
      tierLabel?: string;
      domainScores?: CheckInDomainScore[];
      recommendations?: string[];
      questionCount?: number;
    }) => {
      if (!sessionRef.current) {
        setAuthVariant('standard');
        setAuthModalOpen(true);
        notify('Sign in as a member to save private wellbeing check-ins.');
        return;
      }
      void (async () => {
        try {
          const saved = await apiClient.createCheckIn({
            mood: entry.mood,
            stress: entry.stress,
            reflection: entry.reflection.trim(),
            tags: entry.tags && entry.tags.length > 0 ? entry.tags : undefined,
            scorePercent: entry.scorePercent,
            tierLabel: entry.tierLabel,
            domainScores: entry.domainScores,
            recommendations: entry.recommendations,
            questionCount: entry.questionCount,
          });
          setCheckIns((prev) => [saved, ...prev.filter((c) => c.id !== saved.id)]);
          notify(
            entry.scorePercent !== undefined
              ? `Check-in complete · Wellbeing score ${entry.scorePercent}/100.`
              : 'Private check-in saved.'
          );
        } catch (err) {
          notify(errorMessage(err, 'Unable to save your check-in right now.'));
        }
      })();
    },
    [notify]
  );

  const deleteCheckIn = useCallback(
    (id: string) => {
      void (async () => {
        try {
          await apiClient.deleteCheckIn(id);
          setCheckIns((prev) => prev.filter((item) => item.id !== id));
          notify('Check-in removed.');
        } catch (err) {
          notify(errorMessage(err, 'Unable to remove this check-in right now.'));
        }
      })();
    },
    [notify]
  );

  const saveCheckInQuestion = useCallback(
    (question: CheckInQuestion) => {
      void (async () => {
        try {
          const saved = await apiClient.saveCheckInQuestion(question);
          setCheckInQuestions((prev) => {
            const exists = prev.some((q) => q.id === saved.id);
            return exists ? prev.map((q) => (q.id === saved.id ? saved : q)) : [saved, ...prev];
          });
          appendAudit('Check-In Question Saved', `${saved.domain} · ${saved.prompt.slice(0, 48)}`);
          notify('Check-in question saved.');
        } catch (err) {
          notify(errorMessage(err, 'Unable to save this check-in question.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const deleteCheckInQuestion = useCallback(
    (id: string) => {
      void (async () => {
        try {
          await apiClient.deleteCheckInQuestion(id);
          setCheckInQuestions((prev) => prev.filter((q) => q.id !== id));
          appendAudit('Check-In Question Removed', id);
          notify('Check-in question removed.');
        } catch (err) {
          notify(errorMessage(err, 'Unable to remove this check-in question.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const sendConsultationMessage = useCallback(
    (appointmentId: string, body: string): ConsultationMessage | null => {
      const clean = body.trim();
      if (!clean || !session) return null;
      const targetApt = appointments.find((a) => a.id === appointmentId);
      if (!targetApt || !canAccessAppointmentThread(session, targetApt)) {
        notify('Only the requester and assigned professional can message in this private room.');
        return null;
      }

      const senderRole: 'USER' | 'PROFESSIONAL' =
        session.role === 'PROFESSIONAL' ? 'PROFESSIONAL' : 'USER';
      const clientMessageId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const optimistic: ConsultationMessage = {
        id: clientMessageId,
        appointmentId,
        senderUserId: session.id,
        recipientId:
          senderRole === 'PROFESSIONAL'
            ? targetApt.userId
            : targetApt.professionalId,
        senderRole,
        senderName: session.name,
        body: clean,
        sentAt: new Date().toISOString(),
      };
      setMessages((prev) => {
        const next = appendUniqueMessage(prev, optimistic);
        messagesRef.current = next;
        return next;
      });

      void apiClient
        .sendMessage(appointmentId, clean, clientMessageId)
        .then((saved) => {
          setMessages((prev) => {
            const next = prev.map((m) => (m.id === saved.id ? saved : m));
            messagesRef.current = next;
            return next;
          });
        })
        .catch((err: unknown) => {
          setMessages((prev) => {
            const next = prev.filter((m) => m.id !== clientMessageId);
            messagesRef.current = next;
            return next;
          });
          notify(errorMessage(err, 'Message could not be delivered. Please try again.'));
        });

      triggerDeviceNotice('MESSAGE', `${session.name}: ${clean.slice(0, 72)}`);
      return optimistic;
    },
    [appointments, notify, session, triggerDeviceNotice]
  );

  const receiveRemoteMessage = useCallback(
    (incoming: ConsultationMessage) => {
      const current = sessionRef.current;
      if (!current) return;
      const targetApt = appointments.find((a) => a.id === incoming.appointmentId);
      if (!targetApt || !canAccessAppointmentThread(current, targetApt)) return;
      if (messagesRef.current.some((m) => m.id === incoming.id)) return;
      setMessages((prev) => {
        const next = appendUniqueMessage(prev, incoming);
        messagesRef.current = next;
        return next;
      });
      triggerDeviceNotice('MESSAGE', `${incoming.senderName}: ${incoming.body.slice(0, 72)}`);
    },
    [appointments, triggerDeviceNotice]
  );

  const toggleProfessionalAvailableNow = useCallback(
    (_profId: string) => {
      void (async () => {
        try {
          const updated = await apiClient.toggleAvailableNow();
          setProfessionals((prev) => {
            const exists = prev.some((p) => p.id === updated.id);
            return exists
              ? prev.map((p) => (p.id === updated.id ? updated : p))
              : [updated, ...prev];
          });
          notify(
            updated.availableNow
              ? 'You are now Available Now — clients can join live calls anytime.'
              : 'Live availability set to Away.'
          );
        } catch (err) {
          notify(errorMessage(err, 'Unable to update your live availability.'));
        }
      })();
    },
    [notify]
  );

  const setAppointmentCallLive = useCallback(
    (appointmentId: string, live: boolean) => {
      const target = appointments.find((a) => a.id === appointmentId);
      if (!target || !session || !canAccessAppointmentThread(session, target)) {
        return;
      }
      void (async () => {
        try {
          const updated = await apiClient.setCallLive(appointmentId, live);
          setAppointments((prev) => prev.map((apt) => (apt.id === appointmentId ? updated : apt)));
          if (live) {
            triggerDeviceNotice(
              'INCOMING_CALL',
              `${session.name} started a live consultation call (${target.scheduledTime} CAT).`
            );
          }
        } catch (err) {
          notify(errorMessage(err, 'Unable to update the call room state.'));
        }
      })();
    },
    [appointments, notify, session, triggerDeviceNotice]
  );

  const confirmPaymentSide = useCallback(
    (
      paymentId: string,
      payload: {
        actor: 'USER' | 'PROFESSIONAL' | 'ADMIN';
        action: 'CONFIRM' | 'DISPUTE' | 'REFUND' | 'FAIL';
        method?: PaymentMethod;
        transactionRef?: string;
        note?: string;
      }
    ) => {
      void (async () => {
        try {
          const updated = await apiClient.confirmPaymentSide(paymentId, payload);
          setPayments((prev) =>
            prev.some((p) => p.id === updated.id)
              ? prev.map((p) => (p.id === updated.id ? updated : p))
              : [updated, ...prev]
          );
          setAppointments((prev) =>
            prev.map((apt) =>
              apt.id === updated.appointmentId
                ? { ...apt, paymentStatus: updated.status }
                : apt
            )
          );
          appendAudit(
            'Payment Confirmation Updated',
            `${paymentId} · ${payload.actor} -> ${payload.action}`
          );

          if (payload.action === 'CONFIRM' && updated.status === 'PAID') {
            const matchedApt = appointments.find((a) => a.id === updated.appointmentId);
            const matchedPro = professionals.find(
              (p) => p.id === (updated.professionalId ?? matchedApt?.professionalId)
            );
            downloadVerifiedPaymentPdf({
              payment: updated,
              appointment: matchedApt,
              professional: matchedPro,
              client:
                session && session.role === 'USER'
                  ? session
                  : matchedApt
                    ? { name: matchedApt.userName }
                    : session ?? undefined,
            });
            triggerDeviceNotice(
              'PAYMENT_UPDATE',
              `Payment verified! Your PDF payment verification receipt (${updated.reference}) is ready.`
            );
            notify('Payment verified by both sides! Your PDF receipt is ready and downloading.');
          } else if (payload.action === 'CONFIRM') {
            triggerDeviceNotice(
              'PAYMENT_UPDATE',
              `Payment ${paymentId}: ${payload.actor} submitted confirm.`
            );
            notify('Confirmation recorded. Payment becomes PAID once both sides verify.');
          } else {
            triggerDeviceNotice(
              'PAYMENT_UPDATE',
              `Payment ${paymentId}: ${payload.actor} submitted ${payload.action.toLowerCase()}.`
            );
            notify(`Payment status updated (${payload.action.toLowerCase()}).`);
          }
        } catch (err) {
          notify(errorMessage(err, 'Unable to update this payment right now.'));
        }
      })();
    },
    [appendAudit, appointments, notify, professionals, session, triggerDeviceNotice]
  );

  const toggleSavedResource = useCallback(
    (resourceId: string) => {
      if (!session) {
        setAuthVariant('standard');
        setAuthModalOpen(true);
        notify('Sign in to save guides to your reading list.');
        return;
      }
      const wasSaved = savedResourceIds.includes(resourceId);
      void (async () => {
        try {
          const res = await apiClient.toggleSavedResource(resourceId);
          setSavedResourceIds(res.savedResourceIds);
          notify(wasSaved ? 'Removed from saved guides.' : 'Saved to your reading list.');
        } catch (err) {
          notify(errorMessage(err, 'Unable to update your saved resources.'));
        }
      })();
    },
    [notify, savedResourceIds, session]
  );

  const toggleSeminarRegistration = useCallback(
    (seminarId: string) => {
      if (!session) {
        setAuthVariant('standard');
        setAuthModalOpen(true);
        notify('Sign in to register for seminars.');
        return;
      }
      const already = seminarRegistrations.includes(seminarId);
      void (async () => {
        try {
          const res = await apiClient.toggleSeminarRegistration(seminarId);
          const registered = Boolean(res.registered);
          setSeminarRegistrations((prev) =>
            registered
              ? prev.includes(seminarId)
                ? prev
                : [...prev, seminarId]
              : prev.filter((id) => id !== seminarId)
          );
          if (res.seminar) {
            setSeminars((prev) =>
              prev.map((sem) => (sem.id === seminarId ? res.seminar : sem))
            );
          }
          appendAudit(already ? 'Seminar Unregistered' : 'Seminar Registered', res.seminar?.title ?? seminarId);
          notify(
            registered
              ? already
                ? 'Already registered for this seminar.'
                : 'Registered for seminar. Paid sessions remain pending provider verification.'
              : 'Seminar registration removed.'
          );
        } catch (err) {
          notify(errorMessage(err, 'Unable to update your seminar registration.'));
        }
      })();
    },
    [appendAudit, notify, seminarRegistrations, session]
  );

  const updateVerificationStatus = useCallback(
    async (
      profId: string,
      category: ServiceCategory,
      status: VerificationStatus,
      reviewNote?: string,
      checkedDocIds?: string[],
      detailsReviewed?: boolean
    ): Promise<void> => {
      try {
        const updated = await apiClient.reviewVerification(profId, {
          category,
          status,
          reviewNote: reviewNote ?? '',
          checkedDocIds,
          detailsReviewed,
        });
        setProfessionals((prev) => prev.map((prof) => (prof.id === profId ? updated : prof)));
        appendAudit('Category Verification Updated', `${profId} [${category}] -> ${status}`);
        triggerDeviceNotice(
          'VERIFICATION_DECISION',
          `${category.replace('_', ' ')} review marked ${status.replace('_', ' ')}.`
        );
        notify(`Updated ${category.replace('_', ' ')} status to ${status.replace('_', ' ')}.`);
      } catch (err) {
        notify(errorMessage(err, 'Unable to update verification status.'));
        throw err;
      }
    },
    [appendAudit, notify, triggerDeviceNotice]
  );

  // Wizard persists onboarding through apiClient.submitOnboarding; this keeps local state in sync.
  const submitProfessionalOnboarding = useCallback(
    (profId: string, patch: Partial<ProfessionalProfile>) => {
      setProfessionals((prev) => {
        if (!prev.some((p) => p.id === profId)) {
          return patch.name ? [...prev, { id: profId, ...patch } as ProfessionalProfile] : prev;
        }
        return prev.map((prof) => (prof.id === profId ? { ...prof, ...patch } : prof));
      });
      void refreshDashboard();
      appendAudit('Onboarding Submitted', `Professional ${profId} awaiting separate review`);
      triggerDeviceNotice(
        'VERIFICATION_DECISION',
        'Onboarding dossier submitted for administrator review.'
      );
      notify('Onboarding credentials submitted for separate category review.');
    },
    [appendAudit, notify, refreshDashboard, triggerDeviceNotice]
  );

  const addStaffProfile = useCallback(
    (input: {
      fullName: string;
      roleTitle: string;
      department: string;
      bio: string;
      imageUrl?: string;
      contactEmail?: string;
      socialLinks?: SocialLinks;
      published: boolean;
    }) => {
      const created: PublicStaffProfile = {
        id: `stf-${Date.now()}`,
        fullName: input.fullName.trim(),
        roleTitle: input.roleTitle.trim(),
        department: input.department.trim(),
        bio: input.bio.trim(),
        imageUrl: input.imageUrl?.trim() || undefined,
        contactEmail: input.contactEmail?.trim() || undefined,
        socialLinks: input.socialLinks,
        published: input.published,
        updatedAt: new Date().toLocaleString('en-GB'),
      };
      void (async () => {
        try {
          const saved = await apiClient.saveStaffProfile(created);
          setStaffProfiles((prev) => [saved, ...prev.filter((s) => s.id !== saved.id)]);
          appendAudit(
            'Staff Profile Created',
            `${saved.fullName} (${saved.published ? 'Published' : 'Draft'})`
          );
          notify(`Staff profile "${saved.fullName}" saved.`);
        } catch (err) {
          notify(errorMessage(err, 'Unable to save this staff profile.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const updateStaffProfile = useCallback(
    (id: string, patch: Partial<Omit<PublicStaffProfile, 'id'>>) => {
      void (async () => {
        try {
          const saved = await apiClient.updateStaffProfile(id, patch);
          setStaffProfiles((prev) => prev.map((item) => (item.id === id ? saved : item)));
          appendAudit('Staff Profile Updated', id);
          notify('Staff profile updated.');
        } catch (err) {
          notify(errorMessage(err, 'Unable to update this staff profile.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const toggleStaffPublished = useCallback(
    (id: string) => {
      void (async () => {
        try {
          const saved = await apiClient.toggleStaffPublished(id);
          setStaffProfiles((prev) => prev.map((item) => (item.id === id ? saved : item)));
          appendAudit('Staff Visibility Toggled', id);
        } catch (err) {
          notify(errorMessage(err, 'Unable to toggle staff profile visibility.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const deleteStaffProfile = useCallback(
    (id: string) => {
      void (async () => {
        try {
          await apiClient.deleteStaffProfile(id);
          setStaffProfiles((prev) => prev.filter((item) => item.id !== id));
          appendAudit('Staff Profile Removed', id);
          notify('Staff profile removed.');
        } catch (err) {
          notify(errorMessage(err, 'Unable to remove this staff profile.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const saveProfessionalAdmin = useCallback(
    async (
      data: ProfessionalAdminInput,
      existingId?: string
    ): Promise<ProfessionalAdminSaveResult> => {
      try {
        const result = await apiClient.saveProfessionalAdmin(data, existingId);
        const saved = result.professional;
        setProfessionals((prev) =>
          prev.some((p) => p.id === saved.id)
            ? prev.map((p) => (p.id === saved.id ? saved : p))
            : [saved, ...prev]
        );
        if (result.account?.user) {
          const accountUser = result.account.user;
          setManagedUsers((prev) =>
            prev.some((u) => u.id === accountUser.id)
              ? prev.map((u) => (u.id === accountUser.id ? accountUser : u))
              : [accountUser, ...prev]
          );
        }
        appendAudit(
          existingId ? 'Professional Profile Updated' : 'Professional Profile Created',
          saved.name
        );
        notify(
          existingId
            ? `Updated profile for "${saved.name}".`
            : `Added "${saved.name}" — login account ready and verification remains pending review.`
        );
        return result;
      } catch (err) {
        notify(errorMessage(err, 'Unable to save this professional profile.'));
        throw err;
      }
    },
    [appendAudit, notify]
  );

  const addManagedUser = useCallback(
    (input: Omit<ManagedUserRecord, 'id' | 'createdAt'>) => {
      void (async () => {
        try {
          const { temporaryPassword, ...created } = await apiClient.addManagedUser(input);
          setManagedUsers((prev) => [created, ...prev.filter((u) => u.id !== created.id)]);
          appendAudit('User Account Created', `${created.name} (${created.role})`);
          notify(
            temporaryPassword
              ? `Account created for ${created.name} (${created.role}). Temporary password: ${temporaryPassword} — share it securely and ask them to change it.`
              : `Account created for ${created.name} (${created.role}).`
          );
        } catch (err) {
          notify(errorMessage(err, 'Unable to create this user account.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const updateManagedUser = useCallback(
    (id: string, patch: Partial<ManagedUserRecord>) => {
      void (async () => {
        try {
          const { id: _ignoredId, createdAt: _ignoredCreatedAt, ...safePatch } = patch;
          void _ignoredId;
          void _ignoredCreatedAt;
          const updated = await apiClient.updateManagedUser(id, safePatch);
          setManagedUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
          appendAudit(
            'User Account Updated',
            `${id}${patch.role ? ` -> role:${patch.role}` : ''}${
              patch.status ? ` -> ${patch.status}` : ''
            }`
          );
          notify('Account updated.');
        } catch (err) {
          notify(errorMessage(err, 'Unable to update this user account.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const deleteManagedUser = useCallback(
    (id: string) => {
      void (async () => {
        try {
          await apiClient.deleteManagedUser(id);
          setManagedUsers((prev) => prev.filter((u) => u.id !== id));
          appendAudit('User Account Removed', id);
          notify('Account removed.');
        } catch (err) {
          notify(errorMessage(err, 'Unable to remove this user account.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const updateSuperAdminRegistration = useCallback(
    (open: boolean) => {
      void (async () => {
        try {
          const res = await apiClient.updatePlatformSettings(open);
          setSuperAdminRegistrationOpen(res.superAdminRegistrationOpen);
          appendAudit(
            'Super Admin Registration Updated',
            res.superAdminRegistrationOpen ? 'Registration opened' : 'Registration disabled'
          );
          notify(
            `Super Admin registration ${res.superAdminRegistrationOpen ? 'enabled' : 'disabled'}.`
          );
        } catch (err) {
          notify(errorMessage(err, 'Unable to update Super Admin registration right now.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const saveSiteContent = useCallback(
    (next: SiteContentConfig, sectionLabel?: string) => {
      void (async () => {
        try {
          const res = await apiClient.saveSiteContent(next, sectionLabel);
          setSiteContent(res.content ?? next);
          const label = sectionLabel?.trim() || 'Website content';
          appendAudit('Website Content Updated', `${label} saved`);
          notify(`${label} saved and published live.`);
        } catch (err) {
          notify(errorMessage(err, 'Unable to save website content right now.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const saveResourceItem = useCallback(
    (item: EducationalResource) => {
      void (async () => {
        try {
          const saved = await apiClient.saveResource(item);
          setResources((prev) =>
            prev.some((r) => r.id === saved.id)
              ? prev.map((r) => (r.id === saved.id ? saved : r))
              : [saved, ...prev]
          );
          appendAudit('Article Published', saved.title);
          notify(`Article "${saved.title}" saved.`);
        } catch (err) {
          notify(errorMessage(err, 'Unable to save this article.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const deleteResourceItem = useCallback(
    (id: string) => {
      void (async () => {
        try {
          await apiClient.deleteResource(id);
          setResources((prev) => prev.filter((r) => r.id !== id));
          appendAudit('Article Removed', id);
          notify('Article removed.');
        } catch (err) {
          notify(errorMessage(err, 'Unable to remove this article.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const saveBookItem = useCallback(
    (item: BookItem) => {
      void (async () => {
        try {
          const saved = await apiClient.saveBook(item);
          setBooks((prev) =>
            prev.some((b) => b.id === saved.id)
              ? prev.map((b) => (b.id === saved.id ? saved : b))
              : [saved, ...prev]
          );
          appendAudit('Book Saved', saved.title);
          notify(`Book "${saved.title}" saved.`);
        } catch (err) {
          notify(errorMessage(err, 'Unable to save this book.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const deleteBookItem = useCallback(
    (id: string) => {
      void (async () => {
        try {
          await apiClient.deleteBook(id);
          setBooks((prev) => prev.filter((b) => b.id !== id));
          appendAudit('Book Removed', id);
          notify('Book removed.');
        } catch (err) {
          notify(errorMessage(err, 'Unable to remove this book.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const updateProfessionalSettings = useCallback(
    (
      _profId: string,
      patch: {
        availabilitySlots?: string[];
        consultationTypes?: ConsultationType[];
        priceRwf?: number;
      }
    ) => {
      void (async () => {
        try {
          const updated = await apiClient.updateProfessionalSettings(patch);
          setProfessionals((prev) =>
            prev.some((p) => p.id === updated.id)
              ? prev.map((prof) => (prof.id === updated.id ? updated : prof))
              : [updated, ...prev]
          );
          appendAudit('Professional Availability Updated', updated.id);
          notify('Availability and consultation settings saved.');
        } catch (err) {
          notify(errorMessage(err, 'Unable to save availability settings.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const deleteProfessionalAdmin = useCallback(
    (profId: string) => {
      void (async () => {
        try {
          await apiClient.deleteProfessionalAdmin(profId);
          setProfessionals((prev) => prev.filter((p) => p.id !== profId));
          appendAudit('Professional Deleted', profId);
          notify('Professional profile removed.');
        } catch (err) {
          notify(errorMessage(err, 'Unable to remove this professional profile.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const createSeminar = useCallback(
    (input: {
      title: string;
      category: ServiceCategory;
      format: 'ONLINE' | 'IN_PERSON';
      location: string;
      date: string;
      time: string;
      priceRwf: number;
      hostName: string;
      description: string;
      capacity?: number;
    }) => {
      const created: SeminarItem = {
        id: `sem-${Date.now()}`,
        title: input.title,
        category: input.category,
        format: input.format,
        location: input.location,
        date: input.date,
        time: input.time,
        priceRwf: input.priceRwf,
        hostName: input.hostName,
        description: input.description,
        capacity: Math.max(1, input.capacity ?? 50),
        registeredCount: 0,
      };
      void (async () => {
        try {
          const saved = await apiClient.saveSeminar(created);
          setSeminars((prev) => [saved, ...prev.filter((s) => s.id !== saved.id)]);
          appendAudit('Seminar Created', saved.title);
          notify(`Seminar "${saved.title}" published.`);
        } catch (err) {
          notify(errorMessage(err, 'Unable to create this seminar.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const updateSeminar = useCallback(
    (item: SeminarItem) => {
      void (async () => {
        try {
          const saved = await apiClient.saveSeminar(item);
          setSeminars((prev) => prev.map((s) => (s.id === saved.id ? saved : s)));
          appendAudit('Seminar Updated', saved.title);
          notify(`Seminar "${saved.title}" updated.`);
        } catch (err) {
          notify(errorMessage(err, 'Unable to update this seminar.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const deleteSeminar = useCallback(
    (id: string) => {
      void (async () => {
        try {
          await apiClient.deleteSeminar(id);
          setSeminars((prev) => prev.filter((s) => s.id !== id));
          appendAudit('Seminar Deleted', id);
          notify('Seminar removed.');
        } catch (err) {
          notify(errorMessage(err, 'Unable to remove this seminar.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const saveEmergencyContact = useCallback(
    (item: EmergencyContact) => {
      void (async () => {
        try {
          const saved = await apiClient.saveEmergencyContact(item);
          setEmergencyContacts((prev) =>
            prev.some((c) => c.id === saved.id)
              ? prev.map((c) => (c.id === saved.id ? saved : c))
              : [...prev, saved]
          );
          appendAudit('Emergency Contact Saved', `${saved.label} (${saved.number})`);
          notify(`Emergency line "${saved.label}" saved.`);
        } catch (err) {
          notify(errorMessage(err, 'Unable to save this emergency contact.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const deleteEmergencyContact = useCallback(
    (id: string) => {
      void (async () => {
        try {
          await apiClient.deleteEmergencyContact(id);
          setEmergencyContacts((prev) => prev.filter((c) => c.id !== id));
          appendAudit('Emergency Contact Deleted', id);
          notify('Emergency line deleted.');
        } catch (err) {
          notify(errorMessage(err, 'Unable to delete this emergency contact.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const saveLegalSection = useCallback(
    (docType: 'privacy' | 'terms', section: LegalSection) => {
      void (async () => {
        try {
          const saved = await apiClient.saveLegalSection(docType, section);
          const apply = (prev: LegalSection[]) =>
            prev.some((s) => s.id === saved.id)
              ? prev.map((s) => (s.id === saved.id ? saved : s))
              : [...prev, saved];
          if (docType === 'privacy') setPrivacySections(apply);
          else setTermsSections(apply);
          appendAudit('Legal Section Saved', `${docType.toUpperCase()} · ${saved.title}`);
          notify(
            `${docType === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'} section saved.`
          );
        } catch (err) {
          notify(errorMessage(err, 'Unable to save this legal section.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const deleteLegalSection = useCallback(
    (docType: 'privacy' | 'terms', id: string) => {
      void (async () => {
        try {
          await apiClient.deleteLegalSection(docType, id);
          if (docType === 'privacy') {
            setPrivacySections((prev) => prev.filter((s) => s.id !== id));
          } else {
            setTermsSections((prev) => prev.filter((s) => s.id !== id));
          }
          appendAudit('Legal Section Deleted', `${docType.toUpperCase()} · ${id}`);
          notify('Legal section deleted.');
        } catch (err) {
          notify(errorMessage(err, 'Unable to delete this legal section.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const savePaymentAdmin = useCallback(
    (item: PaymentRecord) => {
      void (async () => {
        try {
          const saved = await apiClient.savePaymentAdmin(item);
          setPayments((prev) =>
            prev.some((p) => p.id === saved.id)
              ? prev.map((p) => (p.id === saved.id ? saved : p))
              : [saved, ...prev]
          );
          appendAudit('Payment Record Saved', `${saved.reference} · ${saved.amountRwf} RWF`);
          notify(`Payment record ${saved.reference} saved.`);
        } catch (err) {
          notify(errorMessage(err, 'Unable to save this payment record.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const deletePaymentAdmin = useCallback(
    (id: string) => {
      void (async () => {
        try {
          await apiClient.deletePaymentAdmin(id);
          setPayments((prev) => prev.filter((p) => p.id !== id));
          appendAudit('Payment Record Deleted', id);
          notify('Payment record removed.');
        } catch (err) {
          notify(errorMessage(err, 'Unable to remove this payment record.'));
        }
      })();
    },
    [appendAudit, notify]
  );

  const deleteAuditLog = useCallback(
    (id: string) => {
      void (async () => {
        try {
          await apiClient.deleteAuditLog(id);
          setAuditLogs((prev) => prev.filter((l) => l.id !== id));
        } catch (err) {
          notify(errorMessage(err, 'Unable to remove this audit log entry.'));
        }
      })();
    },
    [notify]
  );

  const clearAuditLogs = useCallback(() => {
    void (async () => {
      try {
        await apiClient.clearAuditLogs();
        setAuditLogs([]);
        notify('Audit log cleared.');
      } catch (err) {
        notify(errorMessage(err, 'Unable to clear the audit log.'));
      }
    })();
  }, [notify]);

  return {
    activePage,
    language,
    setLanguage,
    t,
    isBootLoading,
    isBootFading,
    isNavigating,
    routeLoaderKey,
    showScrollTop,
    session,
    signIn,
    signOut,
    notificationPermission,
    enableNotifications,
    sendTestNotification,
    locationRecord,
    gpsWatching,
    gpsError,
    captureGpsOnce,
    toggleGpsWatch,
    revokeGps,
    professionals,
    staffProfiles,
    publishedStaffProfiles: staffProfiles.filter((s) => s.published),
    managedUsers,
    siteContent,
    appointments,
    checkIns,
    checkInQuestions,
    resources,
    books,
    seminars,
    seminarRegistrations,
    payments,
    emergencyContacts,
    privacySections,
    termsSections,
    auditLogs,
    messages,
    savedResourceIds,
    directoryFilters,
    setDirectoryFilters,
    resetFilters: () => setDirectoryFilters(DEFAULT_FILTERS),
    resourceTab,
    setResourceTab,
    authModalOpen,
    setAuthModalOpen,
    authVariant,
    openAuth,
    superAdminRegistrationOpen,
    emergencyModalOpen,
    setEmergencyModalOpen,
    selectedProfessional,
    setSelectedProfessional,
    bookingProfessional,
    setBookingProfessional,
    selectedResource,
    setSelectedResource,
    statusNotice,
    dismissNotice: () => setStatusNotice(null),
    navigate,
    requestAppointment,
    updateAppointmentStatus,
    addCheckIn,
    deleteCheckIn,
    saveCheckInQuestion,
    deleteCheckInQuestion,
    sendConsultationMessage,
    receiveRemoteMessage,
    toggleProfessionalAvailableNow,
    setAppointmentCallLive,
    confirmPaymentSide,
    toggleSavedResource,
    toggleSeminarRegistration,
    updateVerificationStatus,
    submitProfessionalOnboarding,
    addStaffProfile,
    updateStaffProfile,
    toggleStaffPublished,
    deleteStaffProfile,
    saveProfessionalAdmin,
    deleteProfessionalAdmin,
    addManagedUser,
    updateManagedUser,
    deleteManagedUser,
    updateSuperAdminRegistration,
    saveSiteContent,
    saveResourceItem,
    deleteResourceItem,
    saveBookItem,
    deleteBookItem,
    updateProfessionalSettings,
    createSeminar,
    updateSeminar,
    deleteSeminar,
    saveEmergencyContact,
    deleteEmergencyContact,
    saveLegalSection,
    deleteLegalSection,
    savePaymentAdmin,
    deletePaymentAdmin,
    deleteAuditLog,
    clearAuditLogs,
    updateUserProfile,
  };
}

export type NsangizaVM = ReturnType<typeof useNsangizaViewModel>;
