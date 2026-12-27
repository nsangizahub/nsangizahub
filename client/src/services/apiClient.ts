import type {
  AppointmentItem,
  AppointmentStatus,
  AuditLogEntry,
  BookItem,
  CheckInDomainScore,
  CheckInEntry,
  CheckInQuestion,
  ConsultationMessage,
  ConsultationType,
  EducationalResource,
  EmergencyContact,
  LanguageCode,
  LegalSection,
  ManagedUserRecord,
  PaymentMethod,
  PaymentRecord,
  ProfessionalProfile,
  PublicStaffProfile,
  Role,
  SeminarItem,
  ServiceCategory,
  SiteContentConfig,
  UserLocationRecord,
  UserSession,
  VerificationStatus,
} from '../models/nsangizaModels';

/**
 * In-memory access token store.
 * Access tokens are never persisted to localStorage/sessionStorage; the refresh
 * token lives in an httpOnly cookie scoped to /api/auth.
 */
let inMemoryAccessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token && token.trim() ? token.trim() : null;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

const PUBLIC_SITE_HOSTS = new Set(['www.nsangizahub.rw', 'nsangizahub.rw']);
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);
const PRODUCTION_WS_ORIGIN = 'wss://hub-jn4e.onrender.com';

function toWebSocketOrigin(value: string): string {
  const normalized = value
    .trim()
    .replace(/^http:\/\//i, 'ws://')
    .replace(/^https:\/\//i, 'wss://')
    .replace(/\/api\/?$/i, '')
    .replace(/\/ws\/?$/i, '')
    .replace(/\/+$/i, '');
  if (normalized.startsWith('/') && typeof window !== 'undefined') {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}${normalized}`.replace(/\/+$/, '');
  }
  return normalized;
}

export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname.toLowerCase();
    if (PUBLIC_SITE_HOSTS.has(hostname)) return '/api';
  }
  const raw = (import.meta.env.VITE_API_URL as string | undefined) ?? '';
  const trimmed = raw.trim().replace(/\/+$/, '');
  return trimmed || '/api';
}

export function getWebSocketBaseUrl(): string {
  const configured = ((import.meta.env.VITE_WS_URL as string | undefined) ?? '').trim();
  if (configured) return toWebSocketOrigin(configured);

  const apiBase = getApiBaseUrl();
  if (/^https?:\/\//i.test(apiBase)) return toWebSocketOrigin(apiBase);

  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname.toLowerCase();
    if (LOCAL_HOSTS.has(hostname)) {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${protocol}//${window.location.host}`;
    }
  }
  return PRODUCTION_WS_ORIGIN;
}

export function isBackendConfigured(): boolean {
  const url = getApiBaseUrl();
  return url.startsWith('/') || /^https?:\/\/.+/i.test(url);
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status = 0, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  timeoutMs?: number;
  signal?: AbortSignal;
  retryOnUnauthorized?: boolean;
}

const DEFAULT_REQUEST_TIMEOUT_MS = 25_000;
const AUTH_REQUEST_TIMEOUT_MS = 110_000;
const BOOTSTRAP_REQUEST_TIMEOUT_MS = 110_000;
const RENDER_WAKEUP_RETRY_MS = 2_500;
const RENDER_WAKEUP_STATUSES = new Set([200, 502, 503, 504]);
const RENDER_WAKEUP_PATTERN = /Render\s*-\s*Application loading|Application loading|ROUTER_EXTERNAL_TARGET/i;

const AUTH_NO_RETRY = [
  '/auth/login',
  '/auth/register',
  '/auth/superadmin/login',
  '/auth/superadmin/register',
  '/auth/refresh',
  '/auth/logout',
];

interface ParsedApiResponse {
  response: Response;
  data: unknown;
  isJson: boolean;
  raw: string;
}

async function readResponse(response: Response): Promise<ParsedApiResponse> {
  const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
  const raw = await response.text().catch(() => '');
  if (contentType.includes('application/json')) {
    if (!raw) return { response, data: null, isJson: true, raw };
    try {
      return { response, data: JSON.parse(raw) as unknown, isJson: true, raw };
    } catch {
      return { response, data: raw, isJson: false, raw };
    }
  }
  return { response, data: raw, isJson: false, raw };
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

async function requestJson(
  url: string,
  init: RequestInit,
  options: { timeoutMs?: number; signal?: AbortSignal } = {}
): Promise<ParsedApiResponse> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
  const controller = new AbortController();
  const deadline = Date.now() + timeoutMs;
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  const onOuterAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) controller.abort();
    else options.signal.addEventListener('abort', onOuterAbort, { once: true });
  }

  try {
    for (;;) {
      const response = await fetch(url, { ...init, signal: controller.signal });
      const parsed = await readResponse(response);
      const serverWaking =
        RENDER_WAKEUP_PATTERN.test(parsed.raw) && RENDER_WAKEUP_STATUSES.has(response.status);
      if (!serverWaking) return parsed;

      const remaining = deadline - Date.now();
      if (remaining <= 500) {
        throw new ApiError(
          'The Nsangiza Hub server is still starting up. Please wait a moment and try again.',
          503,
          'SERVER_STARTING'
        );
      }
      await wait(Math.min(RENDER_WAKEUP_RETRY_MS, Math.max(250, remaining - 250)), controller.signal);
    }
  } finally {
    window.clearTimeout(timeoutId);
    if (options.signal) options.signal.removeEventListener('abort', onOuterAbort);
  }
}

function extractError(data: unknown, status: number): ApiError {
  if (data && typeof data === 'object') {
    const rec = data as { message?: unknown; error?: unknown; code?: unknown };
    const message =
      typeof rec.message === 'string'
        ? rec.message
        : typeof rec.error === 'string'
          ? rec.error
          : `Request failed with status ${status}.`;
    const code = typeof rec.code === 'string' ? rec.code : 'HTTP_ERROR';
    return new ApiError(message, status, code);
  }
  if (typeof data === 'string' && RENDER_WAKEUP_PATTERN.test(data)) {
    return new ApiError(
      'The Nsangiza Hub server is starting up. Please wait a moment and try again.',
      status,
      'SERVER_UNAVAILABLE'
    );
  }
  return new ApiError(`Request failed with status ${status}.`, status, 'HTTP_ERROR');
}

async function refreshAccessToken(): Promise<{ token: string; user: UserSession } | null> {
  const baseUrl = getApiBaseUrl();
  try {
    const { response, data, isJson } = await requestJson(
      `${baseUrl}/auth/refresh`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        credentials: 'include',
      },
      { timeoutMs: AUTH_REQUEST_TIMEOUT_MS }
    );
    if (!response.ok || !isJson) {
      setAccessToken(null);
      return null;
    }
    const payload = data as AuthResponse;
    const token = payload.token ?? payload.accessToken ?? null;
    if (!token || !payload.user) {
      setAccessToken(null);
      return null;
    }
    setAccessToken(token);
    return { token, user: payload.user };
  } catch {
    return null;
  }
}

let refreshInFlight: Promise<{ token: string; user: UserSession } | null> | null = null;

export function refreshSession(): Promise<{ token: string; user: UserSession } | null> {
  if (!refreshInFlight) {
    refreshInFlight = refreshAccessToken().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const baseUrl = getApiBaseUrl();
  if (!isBackendConfigured()) {
    throw new ApiError(
      'Backend API URL is not configured. Set VITE_API_URL to your API base URL.',
      0,
      'BACKEND_NOT_CONFIGURED'
    );
  }

  const timeoutMs = options.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const canRetry =
    options.retryOnUnauthorized !== false &&
    !AUTH_NO_RETRY.some((authPath) => cleanPath.startsWith(authPath));
  const url = `${baseUrl}${cleanPath}`;

  const buildInit = (): RequestInit => {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    };
    if (options.body !== undefined && !isFormData) {
      headers['Content-Type'] = 'application/json';
    }
    if (inMemoryAccessToken) {
      headers.Authorization = `Bearer ${inMemoryAccessToken}`;
    }
    return {
      method: options.method ?? 'GET',
      headers,
      body:
        options.body === undefined
          ? undefined
          : isFormData
            ? (options.body as FormData)
            : JSON.stringify(options.body),
      credentials: 'include',
    };
  };

  try {
    let result = await requestJson(url, buildInit(), {
      timeoutMs,
      signal: options.signal,
    });
    if (result.response.status === 401 && canRetry) {
      const refreshed = await refreshSession();
      if (refreshed) {
        result = await requestJson(url, buildInit(), {
          timeoutMs,
          signal: options.signal,
        });
      }
    }

    if (!result.response.ok) {
      throw extractError(result.data, result.response.status);
    }
    if (!result.isJson) {
      throw new ApiError(
        'The Nsangiza Hub server returned an unexpected response. Please try again in a moment.',
        502,
        'INVALID_RESPONSE'
      );
    }
    return result.data as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError(
        'The server took too long to respond. Please check your connection and try again.',
        408,
        'TIMEOUT'
      );
    }
    throw new ApiError(
      'Unable to reach the Nsangiza Hub server. Check your internet connection and try again.',
      0,
      'NETWORK_ERROR'
    );
  }
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  city: string;
  preferredLanguage: LanguageCode;
  role: Extract<Role, 'USER' | 'PROFESSIONAL'>;
}

export interface AuthResponse {
  token?: string;
  accessToken?: string;
  user: UserSession;
}

export interface SuperAdminRegisterPayload {
  fullName: string;
  email: string;
  password: string;
}

export interface BootstrapPayload {
  siteContent: SiteContentConfig;
  professionals: ProfessionalProfile[];
  staffProfiles: PublicStaffProfile[];
  seminars: SeminarItem[];
  resources: EducationalResource[];
  books: BookItem[];
  emergencyContacts: EmergencyContact[];
  privacySections: LegalSection[];
  termsSections: LegalSection[];
  checkInQuestions: CheckInQuestion[];
  superAdminRegistrationOpen: boolean;
}

export interface PlatformSettingsPayload {
  superAdminRegistrationOpen: boolean;
}

export interface DashboardPayload {
  appointments: AppointmentItem[];
  payments: PaymentRecord[];
  messages: ConsultationMessage[];
  checkIns: CheckInEntry[];
  seminarRegistrations: string[];
  savedResourceIds: string[];
  managedUsers: ManagedUserRecord[];
  auditLogs: AuditLogEntry[];
  checkInQuestions: CheckInQuestion[];
  professionals?: ProfessionalProfile[];
  staffProfiles?: PublicStaffProfile[];
}

export interface OnboardingPayload {
  title: string;
  providerType: string;
  categories: ServiceCategory[];
  specialisations: string[];
  city: string;
  languages: LanguageCode[];
  consultationTypes: ConsultationType[];
  priceRwf: number;
  yearsExperience: number;
  qualifications: string;
  licenseNumber: string;
  biography: string;
  availabilitySlots: string[];
  credentialDocs: {
    id: string;
    category: ServiceCategory;
    docType: string;
    fileName: string;
    fileUrl: string;
    fileSizeKb?: number;
    uploadedAt: string;
    notes: string;
  }[];
  imageUrl?: string;
}

export interface CallTokenResponse {
  provider: 'LIVEKIT' | 'PEER_PREVIEW';
  token?: string;
  serverUrl?: string;
  roomName: string;
}

export interface UploadedImageResponse {
  url: string;
  publicId?: string;
  width?: number;
  height?: number;
  bytes?: number;
  source: string;
  optimized: boolean;
}

export interface UploadedDocumentResponse {
  url: string;
  publicId?: string;
  fileName: string;
  bytes?: number;
  sizeKb: number;
  mimeType?: string;
  source: string;
}

export interface CreateAppointmentPayload {
  professionalId: string;
  category: ServiceCategory;
  consultationType: ConsultationType;
  scheduledDate: string;
  scheduledTime: string;
  notes: string;
}

export interface ProfessionalAdminInput {
  name: string;
  title: string;
  providerType: string;
  city: string;
  priceRwf: number;
  yearsExperience: number;
  qualifications: string;
  biography: string;
  categories: ServiceCategory[];
  imageUrl: string;
  active: boolean;
  email?: string;
  username?: string;
  password?: string;
  phone?: string;
  licenseNumber?: string;
  specialisations?: string[];
}

export interface ProfessionalAdminAccount {
  username?: string;
  email: string;
  temporaryPassword?: string;
  user: ManagedUserRecord;
}

export interface ProfessionalAdminSaveResult {
  professional: ProfessionalProfile;
  account?: ProfessionalAdminAccount;
}

function authRequest(payload: RegisterPayload) {
  return {
    ...payload,
    email: payload.email.trim().toLowerCase(),
    fullName: payload.fullName.trim(),
    phone: payload.phone.trim(),
    city: payload.city.trim(),
  };
}

export const apiClient = {
  async checkHealth(): Promise<{ ok: boolean; latencyMs: number; message: string }> {
    const start = performance.now();
    try {
      await apiRequest('/health', { method: 'GET', timeoutMs: 12000, retryOnUnauthorized: false });
      return {
        ok: true,
        latencyMs: Math.round(performance.now() - start),
        message: 'Connected to live backend API.',
      };
    } catch (err) {
      return {
        ok: false,
        latencyMs: Math.round(performance.now() - start),
        message: err instanceof Error ? err.message : 'Connection failed.',
      };
    }
  },

  // ---------- Auth ----------
  async login(identifier: string, password: string): Promise<UserSession> {
    const res = await apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: { email: identifier.trim().toLowerCase(), password },
      timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
    });
    setAccessToken(res.token ?? res.accessToken ?? null);
    return res.user;
  },

  async superAdminLogin(email: string, password: string): Promise<UserSession> {
    const res = await apiRequest<AuthResponse>('/auth/superadmin/login', {
      method: 'POST',
      body: { email: email.trim().toLowerCase(), password },
      timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
    });
    setAccessToken(res.token ?? res.accessToken ?? null);
    return res.user;
  },

  async superAdminRegister(payload: SuperAdminRegisterPayload): Promise<UserSession> {
    const res = await apiRequest<AuthResponse>('/auth/superadmin/register', {
      method: 'POST',
      body: {
        fullName: payload.fullName.trim(),
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
      },
      timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
    });
    setAccessToken(res.token ?? res.accessToken ?? null);
    return res.user;
  },

  async register(payload: RegisterPayload): Promise<UserSession> {
    const res = await apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: authRequest(payload),
      timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
    });
    setAccessToken(res.token ?? res.accessToken ?? null);
    return res.user;
  },

  async restoreSession(): Promise<UserSession | null> {
    const refreshed = await refreshSession();
    return refreshed?.user ?? null;
  },

  async getMe(): Promise<UserSession> {
    return apiRequest<UserSession>('/auth/me');
  },

  async logout(): Promise<void> {
    try {
      await apiRequest('/auth/logout', { method: 'POST', retryOnUnauthorized: false });
    } catch {
      // Best-effort server-side revocation; local token is still cleared.
    } finally {
      setAccessToken(null);
    }
  },

  // ---------- Public data ----------
  fetchBootstrap: () =>
    apiRequest<BootstrapPayload>('/bootstrap', { timeoutMs: BOOTSTRAP_REQUEST_TIMEOUT_MS }),

  subscribeNewsletter: (email: string) =>
    apiRequest<{ ok: boolean; message: string }>('/newsletter', {
      method: 'POST',
      body: { email: email.trim().toLowerCase() },
    }),

  // ---------- Dashboard / profile ----------
  fetchDashboard: () => apiRequest<DashboardPayload>('/me/dashboard'),

  updateProfile: (payload: {
    name: string;
    phone: string;
    city: string;
    bio: string;
    avatarUrl?: string;
    socialLinks: {
      linkedin?: string;
      twitter?: string;
      instagram?: string;
      facebook?: string;
      website?: string;
    };
  }) =>
    apiRequest<UserSession>('/me/profile', {
      method: 'PATCH',
      body: payload,
    }),

  updateLocationConsent: (payload: UserLocationRecord) =>
    apiRequest<{ ok: boolean }>('/location/consent', {
      method: 'POST',
      body: payload,
    }),

  toggleSavedResource: (resourceId: string) =>
    apiRequest<{ savedResourceIds: string[] }>(
      `/saved-resources/${encodeURIComponent(resourceId)}`,
      { method: 'POST' }
    ),

  toggleSeminarRegistration: (seminarId: string) =>
    apiRequest<{ registered: boolean; seminar: SeminarItem }>(
      `/seminars/${encodeURIComponent(seminarId)}/registration`,
      { method: 'POST' }
    ),

  // ---------- Professionals ----------
  fetchProfessionals: () => apiRequest<ProfessionalProfile[]>('/professionals'),

  submitOnboarding: (payload: OnboardingPayload) =>
    apiRequest<ProfessionalProfile>('/professionals/onboarding', {
      method: 'POST',
      body: payload,
    }),

  updateProfessionalSettings: (payload: {
    availabilitySlots?: string[];
    consultationTypes?: ConsultationType[];
    priceRwf?: number;
  }) =>
    apiRequest<ProfessionalProfile>('/professionals/me/settings', {
      method: 'PATCH',
      body: payload,
    }),

  toggleAvailableNow: () =>
    apiRequest<ProfessionalProfile>('/professionals/me/available-now', {
      method: 'POST',
    }),

  // ---------- Appointments / consultation ----------
  createAppointment: (payload: CreateAppointmentPayload) =>
    apiRequest<{ appointment: AppointmentItem; payment: PaymentRecord }>('/appointments', {
      method: 'POST',
      body: payload,
    }),

  transitionAppointment: (
    appointmentId: string,
    status: AppointmentStatus,
    followUpNote?: string
  ) =>
    apiRequest<AppointmentItem>(
      `/appointments/${encodeURIComponent(appointmentId)}/status`,
      {
        method: 'PATCH',
        body: { status, followUpNote },
      }
    ),

  setCallLive: (appointmentId: string, live: boolean) =>
    apiRequest<AppointmentItem>(
      `/appointments/${encodeURIComponent(appointmentId)}/call-live`,
      {
        method: 'PATCH',
        body: { live },
      }
    ),

  requestCallToken: (appointmentId: string, mode: 'AUDIO' | 'VIDEO') =>
    apiRequest<CallTokenResponse>('/calls/token', {
      method: 'POST',
      body: { appointmentId, mode },
    }),

  fetchMessages: (appointmentId: string) =>
    apiRequest<ConsultationMessage[]>(
      `/messages?appointmentId=${encodeURIComponent(appointmentId)}`
    ),

  sendMessage: (appointmentId: string, body: string, clientMessageId?: string) =>
    apiRequest<ConsultationMessage>('/messages', {
      method: 'POST',
      body: { appointmentId, body: body.trim(), clientMessageId },
    }),

  // ---------- Payments ----------
  confirmPaymentSide: (
    paymentId: string,
    payload: {
      actor?: 'USER' | 'PROFESSIONAL' | 'ADMIN';
      action: 'CONFIRM' | 'DISPUTE' | 'REFUND' | 'FAIL';
      method?: PaymentMethod;
      transactionRef?: string;
      note?: string;
    }
  ) =>
    apiRequest<PaymentRecord>(`/payments/${encodeURIComponent(paymentId)}/confirm`, {
      method: 'PATCH',
      body: {
        action: payload.action,
        method: payload.method,
        transactionRef: payload.transactionRef,
        note: payload.note,
      },
    }),

  // ---------- Check-ins ----------
  createCheckIn: (payload: {
    mood: number;
    stress: number;
    reflection: string;
    tags?: string[];
    scorePercent?: number;
    tierLabel?: string;
    domainScores?: CheckInDomainScore[];
    recommendations?: string[];
    questionCount?: number;
  }) =>
    apiRequest<CheckInEntry>('/checkins', {
      method: 'POST',
      body: payload,
    }),

  deleteCheckIn: (id: string) =>
    apiRequest<{ ok: boolean }>(`/checkins/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // ---------- Uploads ----------
  uploadImage: (file: File, folder = 'nsangiza-hub') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);
    return apiRequest<UploadedImageResponse>('/uploads/image', {
      method: 'POST',
      body: formData,
      timeoutMs: 90000,
      retryOnUnauthorized: false,
    });
  },

  uploadDocument: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest<UploadedDocumentResponse>('/uploads/document', {
      method: 'POST',
      body: formData,
      timeoutMs: 120000,
      retryOnUnauthorized: false,
    });
  },

  // ---------- Admin (SUPER_ADMIN only) ----------
  updatePlatformSettings: (superAdminRegistrationOpen: boolean) =>
    apiRequest<PlatformSettingsPayload>('/admin/platform-settings', {
      method: 'PATCH',
      body: { superAdminRegistrationOpen },
    }),

  saveSiteContent: (content: SiteContentConfig, label?: string) =>
    apiRequest<{ content: SiteContentConfig }>('/admin/site-content', {
      method: 'PUT',
      body: { content, label },
    }),

  saveResource: (item: EducationalResource) =>
    apiRequest<EducationalResource>('/admin/resources', { method: 'POST', body: item }),
  deleteResource: (id: string) =>
    apiRequest<{ ok: boolean }>(`/admin/resources/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  saveBook: (item: BookItem) =>
    apiRequest<BookItem>('/admin/books', { method: 'POST', body: item }),
  deleteBook: (id: string) =>
    apiRequest<{ ok: boolean }>(`/admin/books/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  saveSeminar: (item: SeminarItem) =>
    apiRequest<SeminarItem>('/admin/seminars', { method: 'POST', body: item }),
  deleteSeminar: (id: string) =>
    apiRequest<{ ok: boolean }>(`/admin/seminars/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  saveStaffProfile: (item: PublicStaffProfile) =>
    apiRequest<PublicStaffProfile>('/admin/staff', { method: 'POST', body: item }),
  updateStaffProfile: (id: string, patch: Partial<Omit<PublicStaffProfile, 'id'>>) =>
    apiRequest<PublicStaffProfile>(`/admin/staff/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: patch,
    }),
  toggleStaffPublished: (id: string) =>
    apiRequest<PublicStaffProfile>(
      `/admin/staff/${encodeURIComponent(id)}/toggle-published`,
      { method: 'PATCH' }
    ),
  deleteStaffProfile: (id: string) =>
    apiRequest<{ ok: boolean }>(`/admin/staff/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  saveEmergencyContact: (item: EmergencyContact) =>
    apiRequest<EmergencyContact>('/admin/emergency-contacts', {
      method: 'POST',
      body: item,
    }),
  deleteEmergencyContact: (id: string) =>
    apiRequest<{ ok: boolean }>(`/admin/emergency-contacts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  saveLegalSection: (docType: 'privacy' | 'terms', section: LegalSection) =>
    apiRequest<LegalSection>(`/admin/legal/${docType}`, {
      method: 'POST',
      body: section,
    }),
  deleteLegalSection: (docType: 'privacy' | 'terms', id: string) =>
    apiRequest<{ ok: boolean }>(
      `/admin/legal/${docType}/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    ),

  saveCheckInQuestion: (question: CheckInQuestion) =>
    apiRequest<CheckInQuestion>('/admin/checkin-questions', {
      method: 'POST',
      body: question,
    }),
  deleteCheckInQuestion: (id: string) =>
    apiRequest<{ ok: boolean }>(
      `/admin/checkin-questions/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    ),

  savePaymentAdmin: (item: PaymentRecord) =>
    apiRequest<PaymentRecord>('/admin/payments', { method: 'POST', body: item }),
  deletePaymentAdmin: (id: string) =>
    apiRequest<{ ok: boolean }>(`/admin/payments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  saveProfessionalAdmin: (input: ProfessionalAdminInput, existingId?: string) => {
    if (existingId) {
      return apiRequest<ProfessionalAdminSaveResult>(
        `/admin/professionals/${encodeURIComponent(existingId)}`,
        { method: 'PUT', body: input }
      );
    }
    return apiRequest<ProfessionalAdminSaveResult>('/admin/professionals', {
      method: 'POST',
      body: input,
    });
  },
  deleteProfessionalAdmin: (id: string) =>
    apiRequest<{ ok: boolean }>(`/admin/professionals/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  reviewVerification: (
    profId: string,
    payload: {
      category: ServiceCategory;
      status: VerificationStatus;
      reviewNote: string;
      checkedDocIds?: string[];
      detailsReviewed?: boolean;
    }
  ) =>
    apiRequest<ProfessionalProfile>(
      `/admin/verifications/${encodeURIComponent(profId)}`,
      { method: 'PATCH', body: payload }
    ),

  fetchManagedUsers: () => apiRequest<ManagedUserRecord[]>('/admin/users'),

  addManagedUser: (
    input: Omit<ManagedUserRecord, 'id' | 'createdAt'> & { password?: string }
  ) =>
    apiRequest<ManagedUserRecord & { temporaryPassword?: string }>('/admin/users', {
      method: 'POST',
      body: input,
    }),

  updateManagedUser: (id: string, patch: Partial<ManagedUserRecord> & { password?: string }) =>
    apiRequest<ManagedUserRecord>(`/admin/users/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: patch,
    }),

  deleteManagedUser: (id: string) =>
    apiRequest<{ ok: boolean }>(`/admin/users/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  deleteAuditLog: (id: string) =>
    apiRequest<{ ok: boolean }>(`/admin/audit-logs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  clearAuditLogs: () =>
    apiRequest<{ ok: boolean }>('/admin/audit-logs', { method: 'DELETE' }),
};
