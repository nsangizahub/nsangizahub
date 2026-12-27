import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  Bell,
  Bookmark,
  BookOpen,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileCheck2,
  FileDown,
  Globe,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Pencil,
  Phone,
  PhoneCall,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Trash2,
  UserCircle2,
  UserCog,
  Users,
  Video,
  Wallet,
  X,
} from 'lucide-react';
import {
  CONSULTATION_LABELS,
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
import type {
  ProfessionalAdminInput,
  ProfessionalAdminSaveResult,
} from '../services/apiClient';
import { optimizeCloudinaryUrl } from '../services/cloudinary';
import {
  downloadAdminProfessionalsPdf,
  downloadAdminSystemReportPdf,
  downloadAdminUsersPdf,
  downloadProfessionalClientsPdf,
  downloadSingleClientPdf,
} from '../services/platformReportsPdf';
import {
  buildCounsellorClients,
  buildCounsellorEarnings,
  buildIcsContent,
  buildReflectionSummary,
  calculateCheckInAverages,
  calculateVerificationCounts,
  canLaunchCallSession,
  evaluateProfessionalEligibility,
  filterAppointmentsForSession,
  formatRwf,
  getAllowedNextStatuses,
  verificationLabel,
} from '../viewmodels/filters';
import type { BrowserNotificationPermission } from '../services/devicePermissions';
import { NsangizaLogo } from './components/NsangizaLogo';
import { CloudinaryImageUploader } from './components/CloudinaryImageUploader';
import { CategorySplitChart, MoodTrendChart } from './components/dashboard/WellbeingCharts';
import { BreathingPacer } from './components/dashboard/BreathingPacer';
import { CommandPalette, type CommandItem } from './components/dashboard/CommandPalette';
import { AppointmentThreadModal } from './components/dashboard/AppointmentThreadModal';
import { LiveCallRoom } from './components/dashboard/LiveCallRoom';
import { AdminVerificationReviewModal } from './components/dashboard/AdminVerificationReviewModal';
import { AdminProfessionalEditorModal } from './components/dashboard/AdminProfessionalEditorModal';
import { AdminUsersPanel } from './components/dashboard/AdminUsersPanel';
import { AdminSiteContentPanel } from './components/dashboard/AdminSiteContentPanel';
import { DualPaymentPanel } from './components/dashboard/DualPaymentPanel';
import { ProfessionalOnboardingWizard } from './components/dashboard/ProfessionalOnboardingWizard';
import { PermissionsCenterPanel } from './components/dashboard/PermissionsCenterPanel';
import { MyProfilePanel } from './components/dashboard/MyProfilePanel';
import { GuidedCheckInPanel } from './components/dashboard/GuidedCheckInPanel';

interface WorkspacesViewProps {
  session: UserSession;
  professionals: ProfessionalProfile[];
  appointments: AppointmentItem[];
  checkIns: CheckInEntry[];
  checkInQuestions: CheckInQuestion[];
  resources: EducationalResource[];
  books: BookItem[];
  seminars: SeminarItem[];
  seminarRegistrations: string[];
  savedResourceIds: string[];
  payments: PaymentRecord[];
  staffProfiles: PublicStaffProfile[];
  managedUsers: ManagedUserRecord[];
  siteContent: SiteContentConfig;
  auditLogs: AuditLogEntry[];
  messages: ConsultationMessage[];
  paymentNotice: string;
  onNavigatePublic: (
    page: PageId,
    options?: {
      category?: 'ALL' | ServiceCategory;
      resourceTab?: 'articles' | 'seminars' | 'books';
    }
  ) => void;
  onOpenEmergency: () => void;
  onSelectResource: (res: EducationalResource) => void;
  onSignOut: () => void;
  onUpdateAppointmentStatus: (
    id: string,
    nextStatus: AppointmentStatus,
    followUpNote?: string
  ) => void;
  onAddCheckIn: (entry: {
    mood: number;
    stress: number;
    reflection: string;
    tags?: string[];
    scorePercent?: number;
    tierLabel?: string;
    domainScores?: CheckInDomainScore[];
    recommendations?: string[];
    questionCount?: number;
  }) => void;
  onDeleteCheckIn: (id: string) => void;
  onSaveCheckInQuestion: (question: CheckInQuestion) => void;
  onDeleteCheckInQuestion: (id: string) => void;
  onSendMessage: (appointmentId: string, body: string) => ConsultationMessage | null;
  onReceiveRemoteMessage: (msg: ConsultationMessage) => void;
  onToggleAvailableNow: (profId: string) => void;
  onSetCallLive: (appointmentId: string, live: boolean) => void;
  onToggleSavedResource: (resourceId: string) => void;
  onConfirmPaymentSide: (
    paymentId: string,
    payload: {
      actor: 'USER' | 'PROFESSIONAL' | 'ADMIN';
      action: 'CONFIRM' | 'DISPUTE' | 'REFUND' | 'FAIL';
      method?: PaymentMethod;
      transactionRef?: string;
      note?: string;
    }
  ) => void;
  onUpdateVerification: (
    profId: string,
    category: ServiceCategory,
    status: VerificationStatus,
    reviewNote?: string,
    checkedDocIds?: string[],
    detailsReviewed?: boolean
  ) => Promise<void>;
  onSubmitOnboarding: (profId: string, patch: Partial<ProfessionalProfile>) => void;
  onAddStaffProfile: (input: {
    fullName: string;
    roleTitle: string;
    department: string;
    bio: string;
    imageUrl?: string;
    contactEmail?: string;
    socialLinks?: SocialLinks;
    published: boolean;
  }) => void;
  onUpdateStaffProfile: (id: string, patch: Partial<Omit<PublicStaffProfile, 'id'>>) => void;
  onToggleStaffPublished: (id: string) => void;
  onDeleteStaffProfile: (id: string) => void;
  onSaveProfessionalAdmin: (
    data: ProfessionalAdminInput,
    existingId?: string
  ) => Promise<ProfessionalAdminSaveResult>;
  onAddManagedUser: (input: Omit<ManagedUserRecord, 'id' | 'createdAt'>) => void;
  onUpdateManagedUser: (id: string, patch: Partial<ManagedUserRecord>) => void;
  onDeleteManagedUser: (id: string) => void;
  superAdminRegistrationOpen: boolean;
  onUpdateSuperAdminRegistration: (open: boolean) => void;
  onSaveSiteContent: (next: SiteContentConfig, sectionLabel?: string) => void;
  onSaveResource: (item: EducationalResource) => void;
  onDeleteResource: (id: string) => void;
  onSaveBook: (item: BookItem) => void;
  onDeleteBook: (id: string) => void;
  emergencyContacts: EmergencyContact[];
  privacySections: LegalSection[];
  termsSections: LegalSection[];
  onDeleteProfessionalAdmin: (profId: string) => void;
  onSaveEmergencyContact: (item: EmergencyContact) => void;
  onDeleteEmergencyContact: (id: string) => void;
  onSaveLegalSection: (docType: 'privacy' | 'terms', section: LegalSection) => void;
  onDeleteLegalSection: (docType: 'privacy' | 'terms', id: string) => void;
  onSavePaymentAdmin: (item: PaymentRecord) => void;
  onDeletePaymentAdmin: (id: string) => void;
  onDeleteAuditLog: (id: string) => void;
  onClearAuditLogs: () => void;
  onUpdateProfessionalSettings: (
    profId: string,
    patch: {
      availabilitySlots?: string[];
      consultationTypes?: ConsultationType[];
      priceRwf?: number;
    }
  ) => void;
  onCreateSeminar: (input: {
    title: string;
    category: ServiceCategory;
    format: 'ONLINE' | 'IN_PERSON';
    location: string;
    date: string;
    time: string;
    priceRwf: number;
    capacity?: number;
    hostName: string;
    description: string;
  }) => void;
  onUpdateSeminar: (item: SeminarItem) => void;
  onDeleteSeminar: (id: string) => void;
  notificationPermission: BrowserNotificationPermission;
  locationRecord: UserLocationRecord | null;
  gpsWatching: boolean;
  gpsError: string | null;
  onEnableNotifications: () => Promise<void>;
  onSendTestNotification: () => Promise<void>;
  onEnableGpsOnce: () => Promise<void>;
  onToggleLiveGpsWatch: () => void;
  onRevokeGps: () => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  onUpdateUserProfile: (patch: {
    name: string;
    phone: string;
    city: string;
    bio: string;
    avatarUrl: string;
    socialLinks: SocialLinks;
  }) => void;
}

type NavTab = {
  id: string;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: number;
};

function formatRwfMoney(amount: number): string {
  return `${Math.max(0, Math.round(amount)).toLocaleString('en-US')} RWF`;
}

function downloadIcsFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function initialsOf(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function statusPillClass(status: AppointmentStatus): string {
  if (status === 'CONFIRMED') return 'bg-[#e8f8e8] text-[#173812]';
  if (status === 'REQUESTED') return 'bg-amber-50 text-amber-800 border border-amber-200';
  if (status === 'RESCHEDULED') return 'bg-sky-50 text-sky-800 border border-sky-200';
  if (status === 'COMPLETED') return 'bg-[#f1f5f0] text-[#3a4f38]';
  return 'bg-rose-50 text-rose-800';
}

export function WorkspacesView({
  session,
  professionals,
  appointments,
  checkIns,
  checkInQuestions,
  resources,
  books,
  seminars,
  seminarRegistrations,
  savedResourceIds,
  payments,
  staffProfiles,
  managedUsers,
  siteContent,
  auditLogs,
  messages,
  paymentNotice,
  onNavigatePublic,
  onOpenEmergency,
  onSelectResource,
  onSignOut,
  onUpdateAppointmentStatus,
  onAddCheckIn,
  onDeleteCheckIn,
  onSaveCheckInQuestion,
  onDeleteCheckInQuestion,
  onSendMessage,
  onReceiveRemoteMessage,
  onToggleAvailableNow,
  onSetCallLive,
  onToggleSavedResource,
  onConfirmPaymentSide,
  onUpdateVerification,
  onSubmitOnboarding,
  onAddStaffProfile,
  onUpdateStaffProfile,
  onToggleStaffPublished,
  onDeleteStaffProfile,
  onSaveProfessionalAdmin,
  onAddManagedUser,
  onUpdateManagedUser,
  onDeleteManagedUser,
  superAdminRegistrationOpen,
  onUpdateSuperAdminRegistration,
  onSaveSiteContent,
  onSaveResource,
  onDeleteResource,
  onSaveBook,
  onDeleteBook,
  emergencyContacts,
  privacySections,
  termsSections,
  onDeleteProfessionalAdmin,
  onSaveEmergencyContact,
  onDeleteEmergencyContact,
  onSaveLegalSection,
  onDeleteLegalSection,
  onSavePaymentAdmin,
  onDeletePaymentAdmin,
  onDeleteAuditLog,
  onClearAuditLogs,
  onUpdateProfessionalSettings,
  onCreateSeminar,
  onUpdateSeminar,
  onDeleteSeminar,
  notificationPermission,
  locationRecord,
  gpsWatching,
  gpsError,
  onEnableNotifications,
  onSendTestNotification,
  onEnableGpsOnce,
  onToggleLiveGpsWatch,
  onRevokeGps,
  language,
  onChangeLanguage,
  onUpdateUserProfile,
}: WorkspacesViewProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [activeCallAptId, setActiveCallAptId] = useState<string | null>(null);
  const [activeCallMode, setActiveCallMode] = useState<'VIDEO' | 'AUDIO'>('VIDEO');
  const [reviewingProfId, setReviewingProfId] = useState<string | null>(null);
  const [editingProfId, setEditingProfId] = useState<string | null>(null);
  const [creatingProf, setCreatingProf] = useState(false);
  const [confirmDeleteProfId, setConfirmDeleteProfId] = useState<string | null>(null);
  const [confirmClearAudit, setConfirmClearAudit] = useState(false);

  // User Check-in state
  const [summaryCopied, setSummaryCopied] = useState(false);
  const [showCheckInBreathing, setShowCheckInBreathing] = useState(false);

  // Filters
  const [aptFilter, setAptFilter] = useState<'ALL' | AppointmentStatus>('ALL');
  const [verFilter, setVerFilter] = useState<'ALL' | 'PENDING' | 'VERIFIED'>('ALL');
  const [auditSearch, setAuditSearch] = useState('');
  const [clientSearch, setClientSearch] = useState('');

  // Professional follow-up & settings state
  const [followUpDrafts, setFollowUpDrafts] = useState<Record<string, string>>({});
  const linkedPro = professionals.find(
    (p) => p.id === (session.linkedProfessionalId ?? 'prof-1')
  );
  const [newSlot, setNewSlot] = useState('17:30');
  const [feeInput, setFeeInput] = useState(String(linkedPro?.priceRwf ?? 25000));

  // Admin forms
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState('');
  const [staffDept, setStaffDept] = useState('Mental Health Operations');
  const [staffBio, setStaffBio] = useState('');
  const [staffImageUrl, setStaffImageUrl] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffLinkedIn, setStaffLinkedIn] = useState('');
  const [staffTwitter, setStaffTwitter] = useState('');
  const [staffPublished, setStaffPublished] = useState(true);

  const [editingSemId, setEditingSemId] = useState<string | null>(null);
  const [semTitle, setSemTitle] = useState('');
  const [semCat, setSemCat] = useState<ServiceCategory>('MENTAL_HEALTH');
  const [semFormat, setSemFormat] = useState<'ONLINE' | 'IN_PERSON'>('ONLINE');
  const [semDate, setSemDate] = useState('2027-02-04');
  const [semTime, setSemTime] = useState('17:30 CAT');
  const [semLocation, setSemLocation] = useState('Online Video Room');
  const [semHost, setSemHost] = useState('Nsangiza Hub Team');
  const [semCapacity, setSemCapacity] = useState('120');
  const [semPrice, setSemPrice] = useState('0');
  const [semDesc, setSemDesc] = useState('');
  const [confirmDeleteSemId, setConfirmDeleteSemId] = useState<string | null>(null);

  const proEligibility = useMemo(
    () =>
      session.role === 'PROFESSIONAL'
        ? evaluateProfessionalEligibility(linkedPro)
        : null,
    [session.role, linkedPro]
  );

  // Reset active tab when switching roles; guide incomplete professionals straight to Onboarding
  useEffect(() => {
    if (session.role === 'PROFESSIONAL' && proEligibility && !proEligibility.isComplete) {
      setActiveTab('onboarding');
      return;
    }
    setActiveTab('overview');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.role, session.id]);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const visibleAppointments = useMemo(
    () => filterAppointmentsForSession(session, appointments),
    [session, appointments]
  );
  const averages = calculateCheckInAverages(checkIns);
  const verCounts = calculateVerificationCounts(professionals);
  const pendingAptCount = visibleAppointments.filter((a) => a.status === 'REQUESTED').length;
  const upcomingAppointments = visibleAppointments.filter(
    (a) => a.status === 'CONFIRMED' || a.status === 'REQUESTED' || a.status === 'RESCHEDULED'
  );
  const nextAppointment = upcomingAppointments[0] ?? null;

  const filteredAppointments = visibleAppointments.filter(
    (a) => aptFilter === 'ALL' || a.status === aptFilter
  );

  const navTabs: NavTab[] = useMemo(() => {
    if (session.role === 'SUPER_ADMIN') {
      return [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'users', label: 'Users & Roles', icon: UserCog, badge: managedUsers.length || undefined },
        {
          id: 'verification',
          label: 'Professionals',
          icon: ShieldCheck,
          badge: verCounts.mentalHealthPending + verCounts.businessPending || undefined,
        },
        { id: 'staff', label: 'Team & Staff', icon: Users },
        { id: 'content', label: 'Site Content', icon: Globe },
        { id: 'payments', label: 'Payments Review', icon: CreditCard },
        { id: 'seminars', label: 'Seminars', icon: Calendar },
        { id: 'audit', label: 'Audit Log', icon: Activity },
        { id: 'permissions', label: 'Alerts & GPS', icon: Bell },
      ];
    }
    if (session.role === 'PROFESSIONAL') {
      return [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        {
          id: 'consultations',
          label: 'Consultations',
          icon: ClipboardCheck,
          badge: pendingAptCount || undefined,
        },
        { id: 'clients', label: 'My Clients', icon: Users },
        { id: 'money', label: 'Money & Earnings', icon: Wallet },
        {
          id: 'messages',
          label: 'Messages',
          icon: MessageSquare,
          badge: messages.length || undefined,
        },
        {
          id: 'onboarding',
          label: 'Onboarding',
          icon: FileCheck2,
          badge:
            proEligibility && !proEligibility.isComplete
              ? proEligibility.missingItems.length
              : undefined,
        },
        { id: 'availability', label: 'Availability & Fees', icon: Settings2 },
        { id: 'verification', label: 'Verification', icon: ShieldCheck },
        { id: 'profile', label: 'My Profile', icon: UserCircle2 },
        { id: 'permissions', label: 'Alerts & GPS', icon: Bell },
      ];
    }
    return [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      {
        id: 'appointments',
        label: 'Appointments',
        icon: Calendar,
        badge: upcomingAppointments.length || undefined,
      },
      { id: 'checkins', label: 'Check-Ins & Mood', icon: HeartPulse },
      { id: 'learning', label: 'Learning & Seminars', icon: BookOpen },
      { id: 'payments', label: 'Payments', icon: CreditCard },
      { id: 'profile', label: 'My Profile', icon: UserCircle2 },
      { id: 'permissions', label: 'Alerts & GPS', icon: Bell },
    ];
  }, [
    session.role,
    verCounts.mentalHealthPending,
    verCounts.businessPending,
    pendingAptCount,
    messages.length,
    upcomingAppointments.length,
    proEligibility,
  ]);

  const mobileBottomTabs: (NavTab & { shortLabel: string; isMore?: boolean })[] =
    useMemo(() => {
      if (session.role === 'SUPER_ADMIN') {
        return [
          { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
          { id: 'users', label: 'Users & Roles', shortLabel: 'Users', icon: UserCog },
          {
            id: 'verification',
            label: 'Professionals',
            shortLabel: 'Pros',
            icon: ShieldCheck,
            badge:
              verCounts.mentalHealthPending + verCounts.businessPending || undefined,
          },
          { id: 'content', label: 'Site Content', shortLabel: 'CMS', icon: Globe },
          { id: '__more', label: 'More', shortLabel: 'More', icon: Menu, isMore: true },
        ];
      }
      if (session.role === 'PROFESSIONAL') {
        return [
          { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
          {
            id: 'consultations',
            label: 'Consultations',
            shortLabel: 'Calls',
            icon: ClipboardCheck,
            badge: pendingAptCount || undefined,
          },
          { id: 'clients', label: 'My Clients', shortLabel: 'Clients', icon: Users },
          { id: 'money', label: 'Money & Earnings', shortLabel: 'Money', icon: Wallet },
          { id: '__more', label: 'More', shortLabel: 'More', icon: Menu, isMore: true },
        ];
      }
      return [
        { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
        {
          id: 'appointments',
          label: 'Appointments',
          shortLabel: 'Sessions',
          icon: Calendar,
          badge: upcomingAppointments.length || undefined,
        },
        { id: 'checkins', label: 'Check-Ins & Mood', shortLabel: 'Check-In', icon: HeartPulse },
        { id: 'learning', label: 'Learning & Seminars', shortLabel: 'Learn', icon: BookOpen },
        { id: '__more', label: 'More', shortLabel: 'More', icon: Menu, isMore: true },
      ];
    }, [
      session.role,
      verCounts.mentalHealthPending,
      verCounts.businessPending,
      pendingAptCount,
      upcomingAppointments.length,
    ]);

  const notifications = useMemo(() => {
    const items: { id: string; title: string; detail: string; onClick: () => void }[] = [];
    if (session.role === 'SUPER_ADMIN') {
      if (verCounts.mentalHealthPending > 0) {
        items.push({
          id: 'n-mh',
          title: `${verCounts.mentalHealthPending} Mental Health reviews pending`,
          detail: 'Separate category review awaiting decision.',
          onClick: () => {
            setActiveTab('verification');
            setAlertsOpen(false);
          },
        });
      }
      items.push({
        id: 'n-staff',
        title: `${staffProfiles.filter((s) => s.published).length} published staff profiles`,
        detail: 'Manage public Home page team section.',
        onClick: () => {
          setActiveTab('staff');
          setAlertsOpen(false);
        },
      });
    } else if (session.role === 'PROFESSIONAL') {
      if (pendingAptCount > 0) {
        items.push({
          id: 'n-req',
          title: `${pendingAptCount} consultation request(s) awaiting action`,
          detail: 'Confirm or reschedule from Consultations.',
          onClick: () => {
            setActiveTab('consultations');
            setAlertsOpen(false);
          },
        });
      }
    } else {
      if (nextAppointment) {
        items.push({
          id: 'n-next',
          title: `Next: ${nextAppointment.professionalName}`,
          detail: `${nextAppointment.scheduledDate} at ${nextAppointment.scheduledTime} CAT`,
          onClick: () => {
            setActiveTab('appointments');
            setAlertsOpen(false);
          },
        });
      }
      items.push({
        id: 'n-pay',
        title: 'Live payment verification pending',
        detail: 'No bookings are marked paid without provider confirmation.',
        onClick: () => {
          setActiveTab('payments');
          setAlertsOpen(false);
        },
      });
    }
    return items;
  }, [
    session.role,
    verCounts.mentalHealthPending,
    staffProfiles,
    pendingAptCount,
    nextAppointment,
  ]);

  const commandItems: CommandItem[] = useMemo(
    () => [
      ...navTabs.map((tab) => ({
        id: `tab-${tab.id}`,
        label: tab.label,
        group: 'Dashboard',
        action: () => setActiveTab(tab.id),
      })),
      {
        id: 'pub-dir',
        label: 'Browse Professional Directory',
        group: 'Public Site',
        action: () => onNavigatePublic('directory', { category: 'ALL' }),
      },
      {
        id: 'pub-mh',
        label: 'Mental Health Specialists',
        group: 'Public Site',
        action: () => onNavigatePublic('directory', { category: 'MENTAL_HEALTH' }),
      },
      {
        id: 'pub-sem',
        label: 'Upcoming Seminars',
        group: 'Public Site',
        action: () => onNavigatePublic('resources', { resourceTab: 'seminars' }),
      },
      {
        id: 'act-emg',
        label: 'Rwanda Emergency Support Lines (112, 912, 114)',
        group: 'Safety',
        action: onOpenEmergency,
      },
      {
        id: 'pub-home',
        label: 'Return to Public Home',
        group: 'Public Site',
        action: () => onNavigatePublic('home'),
      },
    ],
    [navTabs, onNavigatePublic, onOpenEmergency]
  );

  const handleCopySummary = async () => {
    const text = buildReflectionSummary(checkIns);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored in restricted frames
    }
    setSummaryCopied(true);
    window.setTimeout(() => setSummaryCopied(false), 2200);
  };

  const handleAddSlot = () => {
    if (!linkedPro || !newSlot.trim()) return;
    if (linkedPro.availabilitySlots.includes(newSlot.trim())) return;
    const next = [...linkedPro.availabilitySlots, newSlot.trim()].sort();
    onUpdateProfessionalSettings(linkedPro.id, { availabilitySlots: next });
  };

  const handleRemoveSlot = (slot: string) => {
    if (!linkedPro) return;
    const next = linkedPro.availabilitySlots.filter((s) => s !== slot);
    onUpdateProfessionalSettings(linkedPro.id, { availabilitySlots: next });
  };

  const handleToggleFormat = (format: ConsultationType) => {
    if (!linkedPro) return;
    const has = linkedPro.consultationTypes.includes(format);
    if (has && linkedPro.consultationTypes.length === 1) return;
    const next = has
      ? linkedPro.consultationTypes.filter((f) => f !== format)
      : [...linkedPro.consultationTypes, format];
    onUpdateProfessionalSettings(linkedPro.id, { consultationTypes: next });
  };

  const handleSaveFee = (e: FormEvent) => {
    e.preventDefault();
    if (!linkedPro) return;
    const numeric = Number(feeInput);
    if (!Number.isFinite(numeric) || numeric < 0) return;
    onUpdateProfessionalSettings(linkedPro.id, { priceRwf: numeric });
  };

  const resetStaffForm = () => {
    setEditingStaffId(null);
    setStaffName('');
    setStaffRole('');
    setStaffDept('Mental Health Operations');
    setStaffBio('');
    setStaffImageUrl('');
    setStaffEmail('');
    setStaffLinkedIn('');
    setStaffTwitter('');
    setStaffPublished(true);
  };

  const handleStaffSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!staffName.trim() || !staffRole.trim()) return;
    const socialLinks: SocialLinks | undefined =
      staffLinkedIn.trim() || staffTwitter.trim()
        ? {
            linkedin: staffLinkedIn.trim() || undefined,
            twitter: staffTwitter.trim() || undefined,
          }
        : undefined;
    if (editingStaffId) {
      onUpdateStaffProfile(editingStaffId, {
        fullName: staffName.trim(),
        roleTitle: staffRole.trim(),
        department: staffDept.trim(),
        bio: staffBio.trim() || 'Team member profile published by Nsangiza Hub administration.',
        imageUrl: staffImageUrl.trim() || undefined,
        contactEmail: staffEmail.trim() || undefined,
        socialLinks,
        published: staffPublished,
      });
      resetStaffForm();
      return;
    }
    onAddStaffProfile({
      fullName: staffName,
      roleTitle: staffRole,
      department: staffDept,
      bio: staffBio || 'Team member profile published by Nsangiza Hub administration.',
      imageUrl: staffImageUrl.trim() || undefined,
      contactEmail: staffEmail.trim() || undefined,
      socialLinks,
      published: staffPublished,
    });
    resetStaffForm();
  };

  const resetSeminarForm = () => {
    setEditingSemId(null);
    setSemTitle('');
    setSemCat('MENTAL_HEALTH');
    setSemFormat('ONLINE');
    setSemDate('2027-02-04');
    setSemTime('17:30 CAT');
    setSemLocation('Online Video Room');
    setSemHost('Nsangiza Hub Team');
    setSemCapacity('120');
    setSemPrice('0');
    setSemDesc('');
  };

  const handleSeminarSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!semTitle.trim()) return;
    const capacityNum = Math.max(1, Number(semCapacity) || 100);
    const priceNum = Math.max(0, Number(semPrice) || 0);
    if (editingSemId) {
      const existing = seminars.find((s) => s.id === editingSemId);
      if (existing) {
        onUpdateSeminar({
          ...existing,
          title: semTitle.trim(),
          category: semCat,
          format: semFormat,
          location: semLocation.trim() || 'Online',
          date: semDate,
          time: semTime.trim() || '17:30 CAT',
          priceRwf: priceNum,
          capacity: capacityNum,
          hostName: semHost.trim() || 'Nsangiza Hub Team',
          description:
            semDesc.trim() || 'Structured learning session published via Admin Portal.',
        });
      }
    } else {
      onCreateSeminar({
        title: semTitle.trim(),
        category: semCat,
        format: semFormat,
        location: semLocation.trim() || 'Online',
        date: semDate,
        time: semTime.trim() || '17:30 CAT',
        priceRwf: priceNum,
        capacity: capacityNum,
        hostName: semHost.trim() || 'Nsangiza Hub Team',
        description:
          semDesc.trim() || 'Structured learning session published via Admin Portal.',
      });
    }
    resetSeminarForm();
  };

  const downloadAuditJson = () => {
    const blob = new Blob([JSON.stringify(auditLogs, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nsangiza-audit-log-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const activeThreadApt = activeThreadId
    ? visibleAppointments.find((a) => a.id === activeThreadId) ?? null
    : null;
  const activeCallApt = activeCallAptId
    ? visibleAppointments.find((a) => a.id === activeCallAptId) ?? null
    : null;
  const reviewingProf = reviewingProfId
    ? professionals.find((p) => p.id === reviewingProfId) ?? null
    : null;

  const activeProfId = session.linkedProfessionalId ?? 'prof-1';
  const counsellorClients = useMemo(
    () => buildCounsellorClients(visibleAppointments, messages, payments, activeProfId),
    [visibleAppointments, messages, payments, activeProfId]
  );
  const counsellorEarnings = useMemo(
    () => buildCounsellorEarnings(visibleAppointments, payments, activeProfId),
    [visibleAppointments, payments, activeProfId]
  );

  const currentTabTitle =
    navTabs.find((tab) => tab.id === activeTab)?.label ?? 'Overview';

  const roleHeading =
    session.role === 'SUPER_ADMIN'
      ? 'Administrator Console'
      : session.role === 'PROFESSIONAL'
        ? 'Professional Workspace'
        : 'Member Workspace';

  const sidebarContent = (isMobileDrawer = false) => (
    <div className="flex h-full flex-col bg-[#173812] text-white">
      {/* Brand header */}
      <div
        className={`flex h-[74px] items-center border-b border-white/10 px-4 ${
          sidebarCollapsed && !isMobileDrawer ? 'justify-center' : 'justify-between'
        }`}
      >
        <button
          type="button"
          onClick={() => onNavigatePublic('home')}
          aria-label="Go to Nsangiza Hub public home"
          className="cursor-pointer transition-opacity hover:opacity-90"
        >
          <NsangizaLogo
            tone="light"
            markOnly={sidebarCollapsed && !isMobileDrawer}
            size={36}
          />
        </button>

        {isMobileDrawer ? (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close sidebar"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-white/80 hover:bg-white/10"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : (
          !sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              className="hidden h-7 w-7 cursor-pointer items-center justify-center rounded-md text-white/70 hover:bg-white/10 hover:text-white lg:inline-flex"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )
        )}
      </div>

      {/* Expand rail button when collapsed */}
      {sidebarCollapsed && !isMobileDrawer && (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            onClick={() => setSidebarCollapsed(false)}
            aria-label="Expand sidebar"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-white/75 hover:bg-white/10 hover:text-white"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Role label */}
      {(!sidebarCollapsed || isMobileDrawer) && (
        <div className="px-4 pt-5 pb-2">
          <p className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#a7d9a1]">
            {roleHeading}
          </p>
        </div>
      )}

      {/* Primary Sidebar Navigation */}
      <nav aria-label="Workspace" className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              title={sidebarCollapsed && !isMobileDrawer ? tab.label : undefined}
              onClick={() => {
                setActiveTab(tab.id);
                setMobileMenuOpen(false);
              }}
              className={`group flex w-full cursor-pointer items-center gap-3 rounded-[9px] px-3 py-2.5 text-[13.5px] font-medium transition-colors ${
                isActive
                  ? 'bg-[#5db14d] text-white shadow-[0_6px_16px_rgba(0,0,0,0.16)]'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              } ${sidebarCollapsed && !isMobileDrawer ? 'justify-center px-2' : ''}`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              {(!sidebarCollapsed || isMobileDrawer) && (
                <>
                  <span className="truncate flex-1 text-left">{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span
                      className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        isActive
                          ? 'bg-[#173812]/35 text-white'
                          : 'bg-white/15 text-[#e8f8e8]'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </nav>

      {/* Secondary Actions */}
      <div className="space-y-1 border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onNavigatePublic('home');
          }}
          title={sidebarCollapsed && !isMobileDrawer ? 'Public Site' : undefined}
          className={`flex w-full cursor-pointer items-center gap-3 rounded-[8px] px-3 py-2 text-[13px] text-white/75 hover:bg-white/10 hover:text-white ${
            sidebarCollapsed && !isMobileDrawer ? 'justify-center px-2' : ''
          }`}
        >
          <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          {(!sidebarCollapsed || isMobileDrawer) && <span>Public Site</span>}
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onOpenEmergency();
          }}
          title={sidebarCollapsed && !isMobileDrawer ? 'Emergency Support' : undefined}
          className={`flex w-full cursor-pointer items-center gap-3 rounded-[8px] px-3 py-2 text-[13px] text-[#c8efc3] hover:bg-white/10 hover:text-white ${
            sidebarCollapsed && !isMobileDrawer ? 'justify-center px-2' : ''
          }`}
        >
          <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
          {(!sidebarCollapsed || isMobileDrawer) && <span>Emergency Lines</span>}
        </button>

        <button
          type="button"
          onClick={onSignOut}
          title={sidebarCollapsed && !isMobileDrawer ? 'Sign Out' : undefined}
          className={`flex w-full cursor-pointer items-center gap-3 rounded-[8px] px-3 py-2 text-[13px] text-white/75 hover:bg-rose-500/20 hover:text-rose-100 ${
            sidebarCollapsed && !isMobileDrawer ? 'justify-center px-2' : ''
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {(!sidebarCollapsed || isMobileDrawer) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-[#f4f9f3] text-[#0d210b]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden shrink-0 transition-[width] duration-200 lg:sticky lg:top-0 lg:block lg:h-screen ${
          sidebarCollapsed ? 'lg:w-[78px]' : 'lg:w-[258px]'
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-50 bg-[#0d210b]/50 backdrop-blur-[1px] lg:hidden"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="h-full w-[264px] max-w-[82vw] shadow-2xl"
          >
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Contextual Header / Mobile App Bar */}
        <header className="sticky top-0 z-30 flex h-[64px] items-center justify-between gap-3 border-b border-[#dfeee0] bg-white/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-md sm:px-7 lg:h-[74px]">
          <div className="flex min-w-0 items-center gap-3">
            <div className="shrink-0 lg:hidden">
              <NsangizaLogo markOnly size={34} />
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#458f38] lg:text-[11px]">
                {roleHeading}
              </p>
              <h1 className="truncate text-[17px] font-semibold text-[#0d210b] lg:text-[19px]">
                {currentTabTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden cursor-pointer items-center gap-2 rounded-[8px] border border-[#d6e6d5] bg-[#f7fcf6] px-3.5 py-2 text-[13px] text-[#4a5e48] transition-colors hover:border-[#5db14d] hover:bg-white sm:inline-flex"
            >
              <Search className="h-3.5 w-3.5 text-[#5db14d]" aria-hidden="true" />
              <span>Quick jump...</span>
              <kbd className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#5b7059] border border-[#dcebdd]">
                ⌘K
              </kbd>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setAlertsOpen((o) => !o)}
                aria-label="Notifications"
                className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[8px] border border-[#dcebdd] bg-white text-[#173812] hover:bg-[#e8f8e8]"
              >
                <Bell className="h-4.5 w-4.5" aria-hidden="true" />
                {notifications.length > 0 && (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#5db14d]" />
                )}
              </button>
              {alertsOpen && (
                <div className="absolute right-0 mt-2 w-[300px] overflow-hidden rounded-[12px] border border-[#dcebdd] bg-white shadow-xl z-40">
                  <div className="flex items-center justify-between border-b border-[#e9f2e8] px-4 py-3">
                    <span className="text-[13px] font-semibold text-[#0d210b]">
                      Actionable Updates
                    </span>
                    <button
                      type="button"
                      onClick={() => setAlertsOpen(false)}
                      className="cursor-pointer text-[11px] text-[#458f38]"
                    >
                      Close
                    </button>
                  </div>
                  <div className="divide-y divide-[#f0f6ef]">
                    {notifications.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={item.onClick}
                        className="block w-full cursor-pointer px-4 py-3 text-left hover:bg-[#f4fbf3]"
                      >
                        <p className="text-[13px] font-medium text-[#0d210b]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-[#4a5e48]">
                          {item.detail}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5 rounded-[10px] bg-[#f4fbf3] px-2.5 py-1.5 border border-[#e1efe0]">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#173812] text-[12px] font-semibold text-white">
                {initialsOf(session.name)}
              </span>
              <span className="hidden text-[12.5px] font-medium text-[#0d210b] md:block">
                {session.name}
              </span>
            </div>
          </div>
        </header>

        {/* Scrollable Dashboard Content */}
        <div className="mx-auto w-full max-w-[1320px] flex-1 space-y-6 p-4 pb-24 sm:p-7 sm:pb-24 lg:pb-8">
          {session.role === 'PROFESSIONAL' &&
            proEligibility &&
            !proEligibility.isComplete &&
            activeTab !== 'onboarding' && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-950"
              >
                <div>
                  <p className="font-semibold">
                    Profile onboarding is {proEligibility.percent}% complete — action required
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-amber-900">
                    Missing: {proEligibility.missingItems.join(', ')}. Complete these items so administrators can review and approve your credentials.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('onboarding')}
                  className="shrink-0 cursor-pointer rounded-[8px] bg-[#173812] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#102a0c]"
                >
                  Complete Onboarding
                </button>
              </div>
            )}

          {/* ======================= USER WORKSPACE ======================= */}
          {session.role === 'USER' && activeTab === 'overview' && (
            <>
              {/* Hero Welcome Card */}
              <div className="flex flex-col justify-between gap-5 rounded-bl-[36px] rounded-tr-[14px] rounded-tl-[14px] rounded-br-[14px] bg-[#173812] p-6 text-white sm:flex-row sm:items-center sm:p-7">
                <div>
                  <p className="text-[12px] font-medium text-[#b5e4af]">
                    Safe Space · Member Overview
                  </p>
                  <h2 className="mt-1 text-[24px] font-semibold tracking-[-0.015em]">
                    Welcome back, {session.name}
                  </h2>
                  <p className="mt-1.5 max-w-[540px] text-[13.5px] text-white/80">
                    Track your private wellbeing check-ins, manage upcoming
                    consultations, and download calendar invites from one calm
                    workspace.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigatePublic('directory', { category: 'MENTAL_HEALTH' })}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] bg-[#5db14d] px-4 py-2.5 text-[13px] font-medium text-white hover:bg-[#4ea03f]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Book Consultation
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('checkins')}
                    className="cursor-pointer rounded-[8px] border border-white/25 bg-white/10 px-4 py-2.5 text-[13px] font-medium text-white hover:bg-white/20"
                  >
                    Log Check-In
                  </button>
                </div>
              </div>

              {/* KPI Strip */}
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <div className="rounded-[12px] border border-[#dfeee0] bg-white p-5">
                  <p className="text-[12px] text-[#4a5e48]">Upcoming Sessions</p>
                  <p className="mt-1.5 text-[30px] font-semibold tabular-nums text-[#0d210b]">
                    {upcomingAppointments.length}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[#dfeee0] bg-white p-5">
                  <p className="text-[12px] text-[#4a5e48]">Avg Mood (1–5)</p>
                  <p className="mt-1.5 text-[30px] font-semibold tabular-nums text-[#5db14d]">
                    {averages.avgMood}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[#dfeee0] bg-white p-5">
                  <p className="text-[12px] text-[#4a5e48]">Avg Stress (1–5)</p>
                  <p className="mt-1.5 text-[30px] font-semibold tabular-nums text-[#173812]">
                    {averages.avgStress}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[#dfeee0] bg-white p-5">
                  <p className="text-[12px] text-[#4a5e48]">Seminars Joined</p>
                  <p className="mt-1.5 text-[30px] font-semibold tabular-nums text-[#0d210b]">
                    {seminarRegistrations.length}
                  </p>
                </div>
              </div>

              {/* Main 2-column Analytical & Actionable Row */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6 xl:col-span-7">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h3 className="text-[16px] font-semibold text-[#0d210b]">
                      Mood &amp; Stress Trend
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('checkins')}
                      className="cursor-pointer text-[12.5px] font-medium text-[#458f38] hover:underline"
                    >
                      Open Check-Ins
                    </button>
                  </div>
                  <MoodTrendChart entries={checkIns} />
                </div>

                <div className="space-y-6 xl:col-span-5">
                  {nextAppointment && (
                    <div className="rounded-[14px] border border-[#dfeee0] bg-white p-5">
                      <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-[#458f38]">
                        Next Scheduled Session
                      </p>
                      <h3 className="mt-1 text-[17px] font-semibold text-[#0d210b]">
                        {nextAppointment.professionalName}
                      </h3>
                      <p className="mt-0.5 text-[13px] text-[#4a5e48]">
                        {nextAppointment.scheduledDate} · {nextAppointment.scheduledTime} CAT ·{' '}
                        {CONSULTATION_LABELS[nextAppointment.consultationType]}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveThreadId(nextAppointment.id)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#173812] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#102a0c]"
                        >
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          Message Thread
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadIcsFile(
                              `nsangiza-${nextAppointment.id}.ics`,
                              buildIcsContent({
                                title: `Nsangiza Hub — ${nextAppointment.professionalName}`,
                                description: nextAppointment.notes || 'Private consultation',
                                location: CONSULTATION_LABELS[nextAppointment.consultationType],
                                date: nextAppointment.scheduledDate,
                                startTime: nextAppointment.scheduledTime,
                              })
                            )
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#cfe2ce] px-3.5 py-2 text-[12.5px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                        >
                          <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                          Add to Calendar
                        </button>
                      </div>
                    </div>
                  )}

                  <BreathingPacer />
                </div>
              </div>
            </>
          )}

          {session.role === 'USER' && activeTab === 'appointments' && (
            <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ebf3ea] pb-4">
                <div>
                  <h2 className="text-[18px] font-semibold text-[#0d210b]">
                    My Appointments
                  </h2>
                  <p className="text-[13px] text-[#4a5e48]">
                    Message your practitioner, export `.ics` invites, or update
                    consultation statuses.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(['ALL', 'CONFIRMED', 'REQUESTED', 'CANCELLED'] as const).map(
                    (f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setAptFilter(f)}
                        className={`cursor-pointer rounded-[6px] px-3 py-1.5 text-[12px] font-medium ${
                          aptFilter === f
                            ? 'bg-[#173812] text-white'
                            : 'bg-[#f4fbf3] text-[#283e26] hover:bg-[#e8f8e8]'
                        }`}
                      >
                        {f === 'ALL' ? 'All' : f}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="divide-y divide-[#ebf3ea]">
                {filteredAppointments.map((apt) => {
                  const allowed = getAllowedNextStatuses(apt.status);
                  const msgCount = messages.filter((m) => m.appointmentId === apt.id).length;
                  return (
                    <div
                      key={apt.id}
                      className="flex flex-col justify-between gap-4 py-5 lg:flex-row lg:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <p className="text-[16px] font-semibold text-[#0d210b]">
                            {apt.professionalName}
                          </p>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusPillClass(
                              apt.status
                            )}`}
                          >
                            {apt.status}
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] text-[#4a5e48]">
                          {apt.scheduledDate} · {apt.scheduledTime} CAT ·{' '}
                          {CONSULTATION_LABELS[apt.consultationType]} ·{' '}
                          <span className="tabular-nums font-medium text-[#173812]">
                            {formatRwf(apt.priceRwf)}
                          </span>
                        </p>
                        <p className="mt-1 text-[12px] text-[#5c725a]">
                          Payment: <strong>Pending Provider Verification</strong>
                        </p>
                        {apt.followUpNote && (
                          <p className="mt-2 rounded-[6px] bg-[#f4fbf3] px-3 py-1.5 text-[12.5px] text-[#173812]">
                            Follow-up note: {apt.followUpNote}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {(() => {
                          const assignedPro = professionals.find(
                            (p) => p.id === apt.professionalId
                          );
                          const canJoin = canLaunchCallSession(
                            session,
                            apt,
                            Boolean(assignedPro?.availableNow)
                          );
                          if (!canJoin) return null;
                          return (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  onSetCallLive(apt.id, true);
                                  setActiveCallMode('AUDIO');
                                  setActiveCallAptId(apt.id);
                                }}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#173812] bg-white px-3 py-2 text-[12.5px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                              >
                                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                                Audio
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onSetCallLive(apt.id, true);
                                  setActiveCallMode('VIDEO');
                                  setActiveCallAptId(apt.id);
                                }}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#173812] px-3 py-2 text-[12.5px] font-medium text-white hover:bg-[#102a0c]"
                              >
                                <Video className="h-3.5 w-3.5" aria-hidden="true" />
                                {apt.callLive || assignedPro?.availableNow
                                  ? 'Join Video Now'
                                  : 'Video Call'}
                              </button>
                            </>
                          );
                        })()}
                        <button
                          type="button"
                          onClick={() => setActiveThreadId(apt.id)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#e8f8e8] px-3 py-2 text-[12.5px] font-medium text-[#173812] hover:bg-[#5db14d] hover:text-white"
                        >
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          Messages ({msgCount})
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadIcsFile(
                              `nsangiza-${apt.id}.ics`,
                              buildIcsContent({
                                title: `Nsangiza Hub — ${apt.professionalName}`,
                                description: apt.notes || 'Consultation',
                                location: CONSULTATION_LABELS[apt.consultationType],
                                date: apt.scheduledDate,
                                startTime: apt.scheduledTime,
                              })
                            )
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#cfe2ce] px-3 py-2 text-[12.5px] font-medium text-[#173812] hover:bg-[#f4fbf3]"
                        >
                          <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                          .ics
                        </button>
                        {allowed
                          .filter((s) => s !== 'COMPLETED')
                          .map((next) => (
                            <button
                              key={next}
                              type="button"
                              onClick={() => onUpdateAppointmentStatus(apt.id, next)}
                              className="cursor-pointer rounded-[6px] border border-[#cfe2ce] px-3 py-2 text-[12px] font-medium text-[#324630] hover:bg-[#f4fbf3]"
                            >
                              {next}
                            </button>
                          ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {session.role === 'USER' && activeTab === 'checkins' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-6">
                <GuidedCheckInPanel
                  userSeed={session.id}
                  questionBank={checkInQuestions}
                  onComplete={(entry) => onAddCheckIn(entry)}
                  onOpenEmergency={onOpenEmergency}
                  onBrowseSupport={() =>
                    onNavigatePublic('directory', { category: 'MENTAL_HEALTH' })
                  }
                  onOpenBreathing={() => setShowCheckInBreathing((v) => !v)}
                />

                {showCheckInBreathing && (
                  <div className="rounded-[14px] border border-[#dfeee0] bg-white p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-[15px] font-semibold text-[#0d210b]">
                        Grounding Breathing Pacer
                      </h3>
                      <button
                        type="button"
                        onClick={() => setShowCheckInBreathing(false)}
                        className="cursor-pointer rounded-full p-1 text-[#4a5e48] hover:bg-[#e8f8e8]"
                        aria-label="Hide breathing pacer"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <BreathingPacer />
                  </div>
                )}
              </div>

              <div className="space-y-6 lg:col-span-6">
                <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-[16px] font-semibold text-[#0d210b]">
                      Emotional Trend
                    </h3>
                    <button
                      type="button"
                      onClick={handleCopySummary}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#cfe2ce] px-3 py-1.5 text-[12px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                    >
                      {summaryCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#5db14d]" aria-hidden="true" />
                          Copied summary
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Copy Summary for Counsellor
                        </>
                      )}
                    </button>
                  </div>
                  <MoodTrendChart entries={checkIns} />
                </div>

                <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6">
                  <h3 className="text-[16px] font-semibold text-[#0d210b]">
                    Recent Reflections ({checkIns.length})
                  </h3>
                  <div className="mt-4 divide-y divide-[#ebf3ea]">
                    {checkIns.map((entry) => (
                      <div key={entry.id} className="flex items-start justify-between gap-4 py-3.5">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[13px] font-medium text-[#0d210b] tabular-nums">
                              {entry.date} · Mood {entry.mood}/5 · Stress {entry.stress}/5
                            </p>
                            {entry.scorePercent !== undefined && (
                              <span className="rounded-[5px] bg-[#e8f8e8] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#173812]">
                                {entry.scorePercent}/100
                              </span>
                            )}
                            {entry.tierLabel && (
                              <span className="rounded-[5px] border border-[#d6e8d5] bg-[#f9fdf8] px-2 py-0.5 text-[11px] font-medium text-[#458f38]">
                                {entry.tierLabel}
                              </span>
                            )}
                          </div>
                          {entry.tags && entry.tags.length > 0 && (
                            <p className="mt-1 text-[11.5px] font-medium text-[#458f38]">
                              {entry.tags.join(' · ')}
                            </p>
                          )}
                          {entry.reflection && (
                            <p className="mt-1 text-[13px] text-[#3a4f38]">
                              {entry.reflection}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteCheckIn(entry.id)}
                          aria-label={`Delete check-in from ${entry.date}`}
                          className="cursor-pointer rounded-md p-1.5 text-[#7a8f78] hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {session.role === 'USER' && activeTab === 'learning' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[18px] font-semibold text-[#0d210b]">
                      My Registered Seminars
                    </h2>
                    <button
                      type="button"
                      onClick={() => onNavigatePublic('resources', { resourceTab: 'seminars' })}
                      className="cursor-pointer text-[12.5px] font-medium text-[#458f38] hover:underline"
                    >
                      Browse all
                    </button>
                  </div>
                  <div className="mt-4 space-y-3">
                    {seminars.filter((s) => seminarRegistrations.includes(s.id)).length ===
                    0 ? (
                      <p className="rounded-[8px] border border-dashed border-[#cde1cc] bg-[#f7fcf6] p-6 text-center text-[13px] text-[#4a5e48]">
                        You have not registered for any seminars yet.
                      </p>
                    ) : (
                      seminars
                        .filter((s) => seminarRegistrations.includes(s.id))
                        .map((sem) => (
                          <div
                            key={sem.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#e3efe2] bg-[#f7fcf6] p-4"
                          >
                            <div>
                              <p className="font-semibold text-[#0d210b]">{sem.title}</p>
                              <p className="text-[12.5px] text-[#4a5e48]">
                                {sem.date} · {sem.time} · {sem.location}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                downloadIcsFile(
                                  `nsangiza-${sem.id}.ics`,
                                  buildIcsContent({
                                    title: sem.title,
                                    description: sem.description,
                                    location: sem.location,
                                    date: sem.date,
                                    startTime: sem.time,
                                  })
                                )
                              }
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#173812] px-3 py-1.5 text-[12px] font-medium text-white"
                            >
                              <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                              Export .ics
                            </button>
                          </div>
                        ))
                    )}
                  </div>
                </div>

                <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6">
                  <h2 className="text-[18px] font-semibold text-[#0d210b]">
                    Educational Library (Bookmark to Save)
                  </h2>
                  <div className="mt-4 divide-y divide-[#ebf3ea]">
                    {resources.map((res) => {
                      const saved = savedResourceIds.includes(res.id);
                      return (
                        <div
                          key={res.id}
                          className="flex items-start justify-between gap-4 py-3.5"
                        >
                          <button
                            type="button"
                            onClick={() => onSelectResource(res)}
                            className="cursor-pointer text-left"
                          >
                            <p className="text-[11.5px] font-medium text-[#458f38]">
                              {res.topic} · {res.readTime}
                            </p>
                            <p className="mt-0.5 font-semibold text-[#0d210b] hover:text-[#5db14d]">
                              {res.title}
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleSavedResource(res.id)}
                            aria-label={saved ? 'Remove bookmark' : 'Bookmark article'}
                            className={`cursor-pointer rounded-md p-2 ${
                              saved
                                ? 'bg-[#e8f8e8] text-[#173812]'
                                : 'text-[#6c826a] hover:bg-[#f4fbf3]'
                            }`}
                          >
                            <Bookmark
                              className={`h-4 w-4 ${saved ? 'fill-[#5db14d] text-[#5db14d]' : ''}`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6 lg:col-span-5">
                <h2 className="text-[18px] font-semibold text-[#0d210b]">
                  Recommended Reading
                </h2>
                <div className="mt-4 space-y-4">
                  {books.map((book) => (
                    <div
                      key={book.id}
                      className="rounded-[10px] border border-[#e3efe2] bg-[#f7fcf6] p-4"
                    >
                      <p className="text-[11px] font-medium text-[#458f38]">
                        {book.category === 'MENTAL_HEALTH' ? 'Wellbeing' : 'Business'} ·{' '}
                        {book.pages} pages
                      </p>
                      <p className="mt-0.5 font-semibold text-[#0d210b]">{book.title}</p>
                      <p className="mt-1 text-[12.5px] text-[#4a5e48]">{book.summary}</p>
                      <p className="mt-2 text-[12.5px] font-semibold tabular-nums text-[#173812]">
                        {formatRwf(book.priceRwf)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {session.role === 'USER' && activeTab === 'payments' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-[20px] font-semibold text-[#0d210b]">
                  Payment Records &amp; Dual Confirmation
                </h2>
                <p className="mt-1 text-[13px] text-[#4a5e48]">{paymentNotice}</p>
              </div>
              <DualPaymentPanel
                payments={payments}
                viewerRole={session.role}
                appointments={visibleAppointments}
                professionals={professionals}
                clientSession={session}
                onConfirmPaymentSide={onConfirmPaymentSide}
              />
            </div>
          )}

          {/* ======================= PROFESSIONAL WORKSPACE ======================= */}
          {session.role === 'PROFESSIONAL' && activeTab === 'overview' && (
            <>
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <div className="rounded-[12px] border border-[#dfeee0] bg-white p-5">
                  <p className="text-[12px] text-[#4a5e48]">Pending Requests</p>
                  <p className="mt-1.5 text-[30px] font-semibold tabular-nums text-amber-700">
                    {pendingAptCount}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[#dfeee0] bg-white p-5">
                  <p className="text-[12px] text-[#4a5e48]">Total Appointments</p>
                  <p className="mt-1.5 text-[30px] font-semibold tabular-nums text-[#0d210b]">
                    {visibleAppointments.length}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[#dfeee0] bg-white p-5">
                  <p className="text-[12px] text-[#4a5e48]">Open Time Slots</p>
                  <p className="mt-1.5 text-[30px] font-semibold tabular-nums text-[#5db14d]">
                    {linkedPro?.availabilitySlots.length ?? 0}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[#dfeee0] bg-white p-5">
                  <p className="text-[12px] text-[#4a5e48]">Session Fee</p>
                  <p className="mt-1.5 text-[22px] font-semibold tabular-nums text-[#173812]">
                    {formatRwf(linkedPro?.priceRwf ?? 0)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6 xl:col-span-7">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[17px] font-semibold text-[#0d210b]">
                      Incoming Client Queue
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('consultations')}
                      className="cursor-pointer text-[12.5px] font-medium text-[#458f38] hover:underline"
                    >
                      Manage all
                    </button>
                  </div>
                  <div className="mt-4 divide-y divide-[#ebf3ea]">
                    {visibleAppointments.slice(0, 4).map((apt) => (
                      <div key={apt.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                        <div>
                          <p className="font-semibold text-[#0d210b]">{apt.userName}</p>
                          <p className="text-[12.5px] text-[#4a5e48]">
                            {apt.scheduledDate} · {apt.scheduledTime} CAT ·{' '}
                            {CONSULTATION_LABELS[apt.consultationType]}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveThreadId(apt.id)}
                          className="cursor-pointer rounded-[6px] bg-[#e8f8e8] px-3 py-1.5 text-[12px] font-medium text-[#173812]"
                        >
                          Open Thread
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6 xl:col-span-5">
                  <h2 className="text-[17px] font-semibold text-[#0d210b]">
                    Category Verification Status
                  </h2>
                  {linkedPro && (
                    <div className="mt-4 space-y-3 text-[13.5px]">
                      <div className="rounded-[10px] bg-[#f4fbf3] p-4">
                        <p className="flex items-center gap-2 font-medium text-[#173812]">
                          <ShieldCheck className="h-4 w-4 text-[#5db14d]" aria-hidden="true" />
                          {verificationLabel('MENTAL_HEALTH', linkedPro.mentalHealthVerification)}
                        </p>
                      </div>
                      <div className="rounded-[10px] bg-[#f4fbf3] p-4">
                        <p className="flex items-center gap-2 font-medium text-[#173812]">
                          <ShieldCheck className="h-4 w-4 text-[#5db14d]" aria-hidden="true" />
                          {verificationLabel('BUSINESS_ADVISORY', linkedPro.businessAssessmentStatus)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {session.role === 'PROFESSIONAL' && activeTab === 'consultations' && (
            <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[18px] font-semibold text-[#0d210b]">
                    Manage Consultations &amp; Follow-Ups
                  </h2>
                  <p className="mt-0.5 text-[12.5px] text-[#4a5e48]">
                    You can start a live audio/video call before, during, or after any
                    active session time when you are available.
                  </p>
                </div>
                {linkedPro && (
                  <button
                    type="button"
                    onClick={() => onToggleAvailableNow(linkedPro.id)}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-[12.5px] font-medium transition-colors ${
                      linkedPro.availableNow
                        ? 'bg-[#e8f8e8] text-[#173812] ring-1 ring-[#5db14d]/50'
                        : 'bg-[#f3f6f2] text-[#4a5e48]'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        linkedPro.availableNow ? 'bg-[#5db14d]' : 'bg-[#8ea18c]'
                      }`}
                    />
                    {linkedPro.availableNow ? 'Available Now' : 'Set Available Now'}
                  </button>
                )}
              </div>
              <div className="mt-4 divide-y divide-[#ebf3ea]">
                {visibleAppointments.map((apt) => {
                  const allowed = getAllowedNextStatuses(apt.status);
                  const draftNote = followUpDrafts[apt.id] ?? apt.followUpNote ?? '';
                  return (
                    <div key={apt.id} className="py-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-[#0d210b]">
                              {apt.userName}
                            </p>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusPillClass(
                                apt.status
                              )}`}
                            >
                              {apt.status}
                            </span>
                            {apt.callLive && (
                              <span className="rounded-full bg-[#e8f8e8] px-2.5 py-0.5 text-[11px] font-semibold text-[#2d7a22]">
                                Call Live
                              </span>
                            )}
                          </div>
                          <p className="text-[13px] text-[#4a5e48]">
                            {apt.scheduledDate} · {apt.scheduledTime} CAT ·{' '}
                            {CONSULTATION_LABELS[apt.consultationType]}
                          </p>
                        </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {apt.status !== 'CANCELLED' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onSetCallLive(apt.id, true);
                                setActiveCallMode('AUDIO');
                                setActiveCallAptId(apt.id);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#5db14d] bg-white px-3 py-2 text-[12.5px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                            >
                              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                              Audio Call
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onSetCallLive(apt.id, true);
                                setActiveCallMode('VIDEO');
                                setActiveCallAptId(apt.id);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#5db14d] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#4ea03f]"
                            >
                              <Video className="h-3.5 w-3.5" aria-hidden="true" />
                              Start Video Call
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setActiveThreadId(apt.id)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#173812] px-3.5 py-2 text-[12.5px] font-medium text-white"
                        >
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          Message Client
                        </button>
                      </div>
                      </div>

                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={draftNote}
                          onChange={(e) =>
                            setFollowUpDrafts((prev) => ({
                              ...prev,
                              [apt.id]: e.target.value,
                            }))
                          }
                          placeholder="Add confidential follow-up summary..."
                          className="h-[38px] flex-1 rounded-[6px] border border-[#cde1cc] px-3 text-[13px]"
                        />
                        {allowed.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {allowed.map((next) => (
                              <button
                                key={next}
                                type="button"
                                onClick={() =>
                                  onUpdateAppointmentStatus(apt.id, next, draftNote)
                                }
                                className="cursor-pointer rounded-[6px] bg-[#e8f8e8] px-3 py-1.5 text-[12px] font-medium text-[#173812] hover:bg-[#5db14d] hover:text-white"
                              >
                                {next}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {session.role === 'PROFESSIONAL' && activeTab === 'availability' && linkedPro && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6">
                <h2 className="text-[18px] font-semibold text-[#0d210b]">
                  CAT Availability Slots
                </h2>
                <p className="mt-1 text-[13px] text-[#4a5e48]">
                  Updates apply immediately in the public Directory booking modal.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {linkedPro.availabilitySlots.map((slot) => (
                    <span
                      key={slot}
                      className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#e8f8e8] px-3 py-1.5 text-[13px] font-medium tabular-nums text-[#173812]"
                    >
                      <Clock className="h-3.5 w-3.5 text-[#5db14d]" aria-hidden="true" />
                      {slot}
                      <button
                        type="button"
                        onClick={() => handleRemoveSlot(slot)}
                        aria-label={`Remove slot ${slot}`}
                        className="ml-1 cursor-pointer text-[#4a5e48] hover:text-rose-700"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="mt-5 flex gap-2">
                  <input
                    type="time"
                    value={newSlot}
                    onChange={(e) => setNewSlot(e.target.value)}
                    className="h-[40px] rounded-[6px] border border-[#cde1cc] px-3 text-[13px]"
                  />
                  <button
                    type="button"
                    onClick={handleAddSlot}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#5db14d] px-4 text-[13px] font-medium text-white hover:bg-[#4ea03f]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add Slot
                  </button>
                </div>
              </div>

              <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6 space-y-6">
                <div>
                  <h2 className="text-[18px] font-semibold text-[#0d210b]">
                    Consultation Formats &amp; Fee
                  </h2>
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    {(['CHAT', 'AUDIO', 'VIDEO', 'IN_PERSON'] as ConsultationType[]).map(
                      (ct) => {
                        const enabled = linkedPro.consultationTypes.includes(ct);
                        return (
                          <button
                            key={ct}
                            type="button"
                            onClick={() => handleToggleFormat(ct)}
                            className={`cursor-pointer rounded-[8px] border px-3 py-2.5 text-left text-[13px] font-medium transition-colors ${
                              enabled
                                ? 'border-[#5db14d] bg-[#e8f8e8] text-[#173812]'
                                : 'border-[#e0ece0] bg-white text-[#5b7059]'
                            }`}
                          >
                            {CONSULTATION_LABELS[ct]}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                <form onSubmit={handleSaveFee} className="space-y-2 border-t border-[#ebf3ea] pt-4">
                  <label htmlFor="pro-fee" className="block text-[13px] font-medium text-[#173812]">
                    Standard Consultation Fee (RWF)
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="pro-fee"
                      type="number"
                      min={0}
                      step={500}
                      value={feeInput}
                      onChange={(e) => setFeeInput(e.target.value)}
                      className="h-[40px] flex-1 rounded-[6px] border border-[#cde1cc] px-3 text-[13.5px] tabular-nums"
                    />
                    <button
                      type="submit"
                      className="cursor-pointer rounded-[6px] bg-[#173812] px-5 text-[13px] font-medium text-white"
                    >
                      Save Fee
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {session.role === 'PROFESSIONAL' && activeTab === 'verification' && linkedPro && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6">
                <h2 className="text-[17px] font-semibold text-[#0d210b]">
                  Mental Health Credential Review
                </h2>
                <p className="mt-1 text-[13px] text-[#4a5e48]">
                  Reviewed independently from business advisory assessment.
                </p>
                <p className="mt-4 inline-flex items-center gap-2 rounded-[8px] bg-[#f4fbf3] px-4 py-2.5 text-[13.5px] font-medium text-[#173812]">
                  <ShieldCheck className="h-4 w-4 text-[#5db14d]" aria-hidden="true" />
                  {verificationLabel('MENTAL_HEALTH', linkedPro.mentalHealthVerification)}
                </p>
              </div>
              <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6">
                <h2 className="text-[17px] font-semibold text-[#0d210b]">
                  Business Advisor Assessment
                </h2>
                <p className="mt-1 text-[13px] text-[#4a5e48]">
                  Separate review track for entrepreneurship and management guidance.
                </p>
                <p className="mt-4 inline-flex items-center gap-2 rounded-[8px] bg-[#f4fbf3] px-4 py-2.5 text-[13.5px] font-medium text-[#173812]">
                  <ShieldCheck className="h-4 w-4 text-[#5db14d]" aria-hidden="true" />
                  {verificationLabel('BUSINESS_ADVISORY', linkedPro.businessAssessmentStatus)}
                </p>
              </div>
            </div>
          )}

          {session.role === 'PROFESSIONAL' && activeTab === 'clients' && (() => {
            const q = clientSearch.trim().toLowerCase();
            const filteredClients = q
              ? counsellorClients.filter(
                  (c) =>
                    c.userName.toLowerCase().includes(q) ||
                    c.latestStatus.toLowerCase().includes(q) ||
                    c.latestDate.toLowerCase().includes(q)
                )
              : counsellorClients;
            const totalSessions = counsellorClients.reduce((s, c) => s + c.sessionCount, 0);
            const totalPaid = counsellorClients.reduce((s, c) => s + c.confirmedPaidRwf, 0);
            const totalPending = counsellorClients.reduce((s, c) => s + c.pendingRwf, 0);

            return (
              <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[18px] font-semibold text-[#0d210b]">
                      Client Roster &amp; Session Tracking
                    </h2>
                    <p className="mt-1 text-[13px] text-[#4a5e48]">
                      Track sessions, messages, and verified payments — export PDF reports anytime.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6b8069]"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        value={clientSearch}
                        onChange={(e) => setClientSearch(e.target.value)}
                        placeholder="Search client..."
                        className="h-[38px] w-[190px] rounded-[6px] border border-[#cde1cc] pl-8 pr-3 text-[12.5px] focus:border-[#5db14d] focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        downloadProfessionalClientsPdf({
                          professional: linkedPro,
                          professionalName: linkedPro?.name ?? session.name,
                          clients: filteredClients,
                          appointments: visibleAppointments,
                        })
                      }
                      className="inline-flex h-[38px] cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#173812] px-3.5 text-[12.5px] font-medium text-white hover:bg-[#102a0c]"
                    >
                      <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                      Export Clients PDF
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-[10px] border border-[#e3efe2] bg-[#f7fcf6] p-3">
                    <p className="text-[11.5px] text-[#4a5e48]">Tracked Clients</p>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums text-[#0d210b]">
                      {counsellorClients.length}
                    </p>
                  </div>
                  <div className="rounded-[10px] border border-[#e3efe2] bg-[#f7fcf6] p-3">
                    <p className="text-[11.5px] text-[#4a5e48]">Total Sessions</p>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums text-[#0d210b]">
                      {totalSessions}
                    </p>
                  </div>
                  <div className="rounded-[10px] border border-[#e3efe2] bg-[#f7fcf6] p-3">
                    <p className="text-[11.5px] text-[#4a5e48]">Confirmed Paid</p>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums text-[#173812]">
                      {formatRwfMoney(totalPaid)}
                    </p>
                  </div>
                  <div className="rounded-[10px] border border-amber-200 bg-amber-50/70 p-3">
                    <p className="text-[11.5px] text-amber-900">Pending</p>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums text-amber-900">
                      {formatRwfMoney(totalPending)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 overflow-x-auto">
                  {filteredClients.length === 0 ? (
                    <p className="py-6 text-[13.5px] text-[#4a5e48]">
                      {counsellorClients.length === 0
                        ? 'No clients linked to your profile yet.'
                        : 'No clients match your search filter.'}
                    </p>
                  ) : (
                    <table className="w-full min-w-[720px] text-left text-[13.5px]">
                      <thead>
                        <tr className="border-b border-[#e3efe2] text-[#4a5e48]">
                          <th className="py-2.5 font-medium">Client</th>
                          <th className="py-2.5 font-medium">Sessions</th>
                          <th className="py-2.5 font-medium">Messages</th>
                          <th className="py-2.5 font-medium">Paid (Verified)</th>
                          <th className="py-2.5 font-medium">Pending</th>
                          <th className="py-2.5 font-medium text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0f6ef]">
                        {filteredClients.map((client) => (
                          <tr key={client.userId}>
                            <td className="py-3.5">
                              <p className="font-semibold text-[#0d210b]">
                                {client.userName}
                              </p>
                              <p className="text-[12px] text-[#5c725a]">
                                Last: {client.latestDate} · {client.latestStatus}
                              </p>
                            </td>
                            <td className="py-3.5 tabular-nums">{client.sessionCount}</td>
                            <td className="py-3.5 tabular-nums">{client.messageCount}</td>
                            <td className="py-3.5 tabular-nums font-medium text-[#173812]">
                              {formatRwfMoney(client.confirmedPaidRwf)}
                            </td>
                            <td className="py-3.5 tabular-nums text-amber-800">
                              {formatRwfMoney(client.pendingRwf)}
                            </td>
                            <td className="py-3.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    downloadSingleClientPdf({
                                      professionalName: linkedPro?.name ?? session.name,
                                      client,
                                      clientAppointments: visibleAppointments.filter(
                                        (a) => a.userId === client.userId
                                      ),
                                    })
                                  }
                                  aria-label={`Export PDF report for ${client.userName}`}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border border-[#cfe2ce] bg-white px-2 py-1.5 text-[12px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                                >
                                  <FileDown className="h-3 w-3" aria-hidden="true" />
                                  PDF
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSetCallLive(client.latestAppointmentId, true);
                                    setActiveCallMode('AUDIO');
                                    setActiveCallAptId(client.latestAppointmentId);
                                  }}
                                  aria-label={`Start audio call with ${client.userName}`}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border border-[#173812] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                                >
                                  <Phone className="h-3 w-3" aria-hidden="true" />
                                  Audio
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSetCallLive(client.latestAppointmentId, true);
                                    setActiveCallMode('VIDEO');
                                    setActiveCallAptId(client.latestAppointmentId);
                                  }}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] bg-[#173812] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#102a0c]"
                                >
                                  <Video className="h-3 w-3" aria-hidden="true" />
                                  Video
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setActiveThreadId(client.latestAppointmentId)}
                                  className="cursor-pointer rounded-[6px] bg-[#e8f8e8] px-3 py-1.5 text-[12px] font-medium text-[#173812] hover:bg-[#5db14d] hover:text-white"
                                >
                                  Open Thread
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            );
          })()}

          {session.role === 'PROFESSIONAL' && activeTab === 'money' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-[12px] border border-[#dcebdd] bg-white p-5">
                  <p className="text-[12.5px] font-medium text-[#4a5e48]">
                    Confirmed Paid (Both Sides Verified)
                  </p>
                  <p className="mt-2 text-[26px] font-semibold tabular-nums text-[#173812]">
                    {formatRwfMoney(counsellorEarnings.confirmedPaidRwf)}
                  </p>
                </div>
                <div className="rounded-[12px] border border-amber-200 bg-amber-50/70 p-5">
                  <p className="text-[12.5px] font-medium text-amber-900">
                    Awaiting Dual Confirmation
                  </p>
                  <p className="mt-2 text-[26px] font-semibold tabular-nums text-amber-900">
                    {formatRwfMoney(counsellorEarnings.awaitingConfirmationRwf)}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[#dcebdd] bg-white p-5">
                  <p className="text-[12.5px] font-medium text-[#4a5e48]">
                    Refunded / Disputed
                  </p>
                  <p className="mt-2 text-[26px] font-semibold tabular-nums text-[#324630]">
                    {formatRwfMoney(counsellorEarnings.refundedRwf)}
                    {counsellorEarnings.disputedCount > 0 && (
                      <span className="ml-2 text-[13px] text-rose-700">
                        ({counsellorEarnings.disputedCount} disputed)
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <DualPaymentPanel
                payments={payments.filter(
                  (p) =>
                    !p.professionalId || p.professionalId === activeProfId
                )}
                viewerRole={session.role}
                appointments={visibleAppointments}
                professionals={professionals}
                clientSession={session}
                onConfirmPaymentSide={onConfirmPaymentSide}
              />
            </div>
          )}

          {session.role === 'PROFESSIONAL' && activeTab === 'onboarding' && (
            <ProfessionalOnboardingWizard
              profile={linkedPro}
              onSubmitOnboarding={(patch) =>
                onSubmitOnboarding(activeProfId, patch)
              }
            />
          )}

          {session.role === 'PROFESSIONAL' && activeTab === 'messages' && (
            <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6">
              <h2 className="text-[18px] font-semibold text-[#0d210b]">
                Client Message Threads
              </h2>
              <div className="mt-4 divide-y divide-[#ebf3ea]">
                {visibleAppointments.map((apt) => {
                  const count = messages.filter((m) => m.appointmentId === apt.id).length;
                  return (
                    <div
                      key={apt.id}
                      className="flex items-center justify-between gap-4 py-4"
                    >
                      <div>
                        <p className="font-semibold text-[#0d210b]">{apt.userName}</p>
                        <p className="text-[12.5px] text-[#4a5e48]">
                          {apt.scheduledDate} · {count} message(s)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveThreadId(apt.id)}
                        className="cursor-pointer rounded-[6px] bg-[#5db14d] px-4 py-2 text-[12.5px] font-medium text-white"
                      >
                        Open Conversation
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ======================= ADMIN WORKSPACE ======================= */}
          {session.role === 'SUPER_ADMIN' && activeTab === 'overview' && (
            <>
              <div className="rounded-[12px] border border-[#d6e8d5] bg-[#f4fbf3] px-5 py-3.5 text-[13px] leading-[1.5] text-[#173812]">
                <p className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#5db14d]" aria-hidden="true" />
                  <span>
                    <strong>Platform Operations Scope:</strong> Administrators manage
                    professional verifications, payment transaction references, public
                    staff profiles, seminars, and audit logs. Private user check-ins,
                    1-to-1 chat threads, and live call rooms remain strictly private to
                    the requester and their chosen professional.
                  </span>
                </p>
              </div>
              <div className="rounded-[12px] border border-[#dfeee0] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[15.5px] font-semibold text-[#0d210b]">
                      Export Platform PDF Reports
                    </h2>
                    <p className="text-[12.5px] text-[#4a5e48]">
                      Download branded PDF summaries of system information, professionals, and all users.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        downloadAdminSystemReportPdf({
                          siteContent,
                          users: managedUsers,
                          professionals,
                          staffProfiles,
                          seminars,
                          resources,
                          books,
                          emergencyContacts,
                          payments,
                          auditLogs,
                        })
                      }
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#173812] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#102a0c]"
                    >
                      <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                      System Report PDF
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadAdminProfessionalsPdf(professionals, siteContent)
                      }
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#cfe2ce] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                    >
                      <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                      Professionals PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadAdminUsersPdf(managedUsers, siteContent)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#cfe2ce] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                    >
                      <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                      All Users PDF
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <div className="rounded-[12px] border border-[#dfeee0] bg-white p-5">
                  <p className="text-[12px] text-[#4a5e48]">Professionals</p>
                  <p className="mt-1.5 text-[30px] font-semibold tabular-nums text-[#0d210b]">
                    {professionals.length}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[#dfeee0] bg-white p-5">
                  <p className="text-[12px] text-[#4a5e48]">Published Staff</p>
                  <p className="mt-1.5 text-[30px] font-semibold tabular-nums text-[#5db14d]">
                    {staffProfiles.filter((s) => s.published).length}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[#dfeee0] bg-white p-5">
                  <p className="text-[12px] text-[#4a5e48]">Seminars</p>
                  <p className="mt-1.5 text-[30px] font-semibold tabular-nums text-[#0d210b]">
                    {seminars.length}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[#dfeee0] bg-white p-5">
                  <p className="text-[12px] text-[#4a5e48]">Pending Verifications</p>
                  <p className="mt-1.5 text-[30px] font-semibold tabular-nums text-amber-700">
                    {verCounts.mentalHealthPending + verCounts.businessPending}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6 xl:col-span-6">
                  <h2 className="text-[17px] font-semibold text-[#0d210b]">
                    Verified Category Split
                  </h2>
                  <p className="mt-1 mb-5 text-[12.5px] text-[#4a5e48]">
                    Separate Mental Health verification vs Business Assessment approvals.
                  </p>
                  <CategorySplitChart
                    mentalHealthCount={verCounts.mentalHealthVerified}
                    businessCount={verCounts.businessVerified}
                  />
                </div>

                <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6 xl:col-span-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[17px] font-semibold text-[#0d210b]">
                      Recent Audit Activity
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('audit')}
                      className="cursor-pointer text-[12.5px] font-medium text-[#458f38] hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="mt-4 divide-y divide-[#f0f6ef] text-[12.5px]">
                    {auditLogs.slice(0, 4).map((log) => (
                      <div key={log.id} className="py-2.5">
                        <p className="font-medium text-[#0d210b]">
                          {log.action}{' '}
                          <span className="font-normal text-[#4a5e48]">· {log.target}</span>
                        </p>
                        <p className="text-[11px] text-[#698067]">
                          {log.actor} · {log.timestamp}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {session.role === 'SUPER_ADMIN' && activeTab === 'users' && (
            <AdminUsersPanel
              users={managedUsers}
              currentAdminId={session.id}
              onAddUser={onAddManagedUser}
              onUpdateUser={onUpdateManagedUser}
              onDeleteUser={onDeleteManagedUser}
              superAdminRegistrationOpen={superAdminRegistrationOpen}
              onUpdateSuperAdminRegistration={onUpdateSuperAdminRegistration}
              onExportUsersPdf={() => downloadAdminUsersPdf(managedUsers, siteContent)}
            />
          )}

          {session.role === 'SUPER_ADMIN' && activeTab === 'content' && (
            <AdminSiteContentPanel
              siteContent={siteContent}
              resources={resources}
              books={books}
              emergencyContacts={emergencyContacts}
              privacySections={privacySections}
              termsSections={termsSections}
              checkInQuestions={checkInQuestions}
              onSaveSiteContent={onSaveSiteContent}
              onSaveResource={onSaveResource}
              onDeleteResource={onDeleteResource}
              onSaveBook={onSaveBook}
              onDeleteBook={onDeleteBook}
              onSaveEmergencyContact={onSaveEmergencyContact}
              onDeleteEmergencyContact={onDeleteEmergencyContact}
              onSaveLegalSection={onSaveLegalSection}
              onDeleteLegalSection={onDeleteLegalSection}
              onSaveCheckInQuestion={onSaveCheckInQuestion}
              onDeleteCheckInQuestion={onDeleteCheckInQuestion}
              onOpenStaffDirectory={() => setActiveTab('staff')}
            />
          )}

          {session.role === 'SUPER_ADMIN' && activeTab === 'verification' && (
            <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebf3ea] pb-4">
                <div>
                  <h2 className="text-[18px] font-semibold text-[#0d210b]">
                    Professionals &amp; Verification Queue
                  </h2>
                  <p className="text-[13px] text-[#4a5e48]">
                    Add/edit profiles and photos via Cloudinary, or review Mental Health
                    and Business Advisory credentials independently.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadAdminProfessionalsPdf(professionals, siteContent)
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#cfe2ce] bg-white px-3 py-1.5 text-[12px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                  >
                    <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                    Export PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreatingProf(true)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#5db14d] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#4ea03f]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Professional
                  </button>
                  {(['ALL', 'PENDING', 'VERIFIED'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setVerFilter(f)}
                      className={`cursor-pointer rounded-[6px] px-3 py-1.5 text-[12px] font-medium ${
                        verFilter === f
                          ? 'bg-[#173812] text-white'
                          : 'bg-[#f4fbf3] text-[#283e26]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-[#ebf3ea]">
                {professionals
                  .filter((prof) => {
                    const hasPending =
                      (prof.categories.includes('MENTAL_HEALTH') &&
                        prof.mentalHealthVerification !== 'VERIFIED') ||
                      (prof.categories.includes('BUSINESS_ADVISORY') &&
                        prof.businessAssessmentStatus !== 'VERIFIED');
                    if (verFilter === 'PENDING') return hasPending;
                    if (verFilter === 'VERIFIED') return !hasPending;
                    return true;
                  })
                  .map((prof) => (
                    <div
                      key={prof.id}
                      className="flex flex-col justify-between gap-4 py-4 lg:flex-row lg:items-center"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={optimizeCloudinaryUrl(prof.imageUrl, 160)}
                          alt={prof.name}
                          loading="lazy"
                          decoding="async"
                          className="h-12 w-12 shrink-0 rounded-full border border-[#d6e8d5] object-cover object-top bg-[#e8f8e8]"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-[#0d210b]">{prof.name}</p>
                            {prof.active === false && (
                              <span className="rounded-[5px] border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10.5px] font-semibold text-rose-700">
                                Suspended
                              </span>
                            )}
                          </div>
                          <p className="text-[13px] text-[#4a5e48]">
                            {prof.city} · {prof.providerType} · {formatRwf(prof.priceRwf)}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        {prof.categories.includes('MENTAL_HEALTH') && (
                          <span
                            className={`rounded-[6px] px-3 py-1.5 text-[12px] font-medium ${
                              prof.mentalHealthVerification === 'VERIFIED'
                                ? 'bg-[#e8f8e8] text-[#173812]'
                                : 'border border-amber-200 bg-amber-50 text-amber-800'
                            }`}
                          >
                            {verificationLabel('MENTAL_HEALTH', prof.mentalHealthVerification)}
                          </span>
                        )}
                        {prof.categories.includes('BUSINESS_ADVISORY') && (
                          <span
                            className={`rounded-[6px] px-3 py-1.5 text-[12px] font-medium ${
                              prof.businessAssessmentStatus === 'VERIFIED'
                                ? 'bg-[#e8f8e8] text-[#173812]'
                                : 'border border-amber-200 bg-amber-50 text-amber-800'
                            }`}
                          >
                            {verificationLabel('BUSINESS_ADVISORY', prof.businessAssessmentStatus)}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingProfId(prof.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border border-[#cfe2ce] bg-white px-3 py-2 text-[12.5px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit &amp; Photo
                        </button>
                        <button
                          type="button"
                          onClick={() => setReviewingProfId(prof.id)}
                          className="cursor-pointer rounded-[6px] bg-[#173812] px-4 py-2 text-[12.5px] font-medium text-white hover:bg-[#102a0c]"
                        >
                          Review Full Dossier
                        </button>
                        {confirmDeleteProfId === prof.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteProfessionalAdmin(prof.id);
                                setConfirmDeleteProfId(null);
                              }}
                              className="cursor-pointer rounded-[6px] bg-rose-600 px-3 py-2 text-[12px] font-semibold text-white hover:bg-rose-700"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteProfId(null)}
                              className="cursor-pointer rounded-[6px] border border-[#cfe2ce] bg-white px-2.5 py-2 text-[12px] text-[#4a5e48]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteProfId(prof.id)}
                            aria-label={`Delete ${prof.name}`}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border border-rose-200 bg-white px-2.5 py-2 text-[12px] font-medium text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {session.role === 'SUPER_ADMIN' && activeTab === 'payments' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-[20px] font-semibold text-[#0d210b]">
                  Platform Payments Verification Ledger
                </h2>
                <p className="mt-1 text-[13px] text-[#4a5e48]">
                  Verify recorded transaction references, flag disputes, or process refunds.
                </p>
              </div>
              <DualPaymentPanel
                payments={payments}
                viewerRole={session.role}
                appointments={visibleAppointments}
                professionals={professionals}
                clientSession={session}
                onConfirmPaymentSide={onConfirmPaymentSide}
                onSavePaymentAdmin={onSavePaymentAdmin}
                onDeletePaymentAdmin={onDeletePaymentAdmin}
              />
            </div>
          )}

          {session.role === 'SUPER_ADMIN' && activeTab === 'staff' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6 lg:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[18px] font-semibold text-[#0d210b]">
                    {editingStaffId ? 'Edit Staff Profile' : 'Add Staff Profile'}
                  </h2>
                  {editingStaffId && (
                    <button
                      type="button"
                      onClick={resetStaffForm}
                      className="inline-flex cursor-pointer items-center gap-1 text-[12px] font-medium text-[#4a5e48]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Cancel
                    </button>
                  )}
                </div>
                <p className="mt-1 text-[13px] text-[#4a5e48]">
                  Only published profiles appear on the public Home page.
                </p>
                <form onSubmit={handleStaffSubmit} className="mt-4 space-y-3">
                  <CloudinaryImageUploader
                    label="Team portrait photo"
                    value={staffImageUrl}
                    onChange={setStaffImageUrl}
                    folder="nsangiza-hub/team"
                    maxWidth={640}
                    compact
                  />
                  <input
                    type="text"
                    value={staffName}
                    onChange={(e) => setStaffName(e.target.value)}
                    placeholder="Full name"
                    className="h-[40px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                  />
                  <input
                    type="text"
                    value={staffRole}
                    onChange={(e) => setStaffRole(e.target.value)}
                    placeholder="Role title"
                    className="h-[40px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                  />
                  <input
                    type="text"
                    value={staffDept}
                    onChange={(e) => setStaffDept(e.target.value)}
                    placeholder="Department"
                    className="h-[40px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                  />
                  <textarea
                    rows={3}
                    value={staffBio}
                    onChange={(e) => setStaffBio(e.target.value)}
                    placeholder="Short public biography"
                    className="w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px]"
                  />
                  <input
                    type="email"
                    value={staffEmail}
                    onChange={(e) => setStaffEmail(e.target.value)}
                    placeholder="Contact email (optional)"
                    className="h-[40px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                  />
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="url"
                      value={staffLinkedIn}
                      onChange={(e) => setStaffLinkedIn(e.target.value)}
                      placeholder="LinkedIn URL (optional)"
                      className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[12.5px]"
                    />
                    <input
                      type="url"
                      value={staffTwitter}
                      onChange={(e) => setStaffTwitter(e.target.value)}
                      placeholder="X / Twitter URL (optional)"
                      className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[12.5px]"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-[13px] text-[#173812]">
                    <input
                      type="checkbox"
                      checked={staffPublished}
                      onChange={(e) => setStaffPublished(e.target.checked)}
                      className="h-4 w-4 accent-[#5db14d]"
                    />
                    Publish immediately to home page
                  </label>
                  <button
                    type="submit"
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[6px] bg-[#5db14d] py-2.5 text-[13.5px] font-medium text-white hover:bg-[#4ea03f]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    {editingStaffId ? 'Update Staff Profile' : 'Save Staff Profile'}
                  </button>
                </form>
              </div>

              <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6 lg:col-span-7">
                <h2 className="text-[18px] font-semibold text-[#0d210b]">
                  Managed Staff Directory ({staffProfiles.length})
                </h2>
                {staffProfiles.length === 0 ? (
                  <p className="mt-5 rounded-[8px] border border-dashed border-[#cde1cc] bg-[#f7fcf6] p-8 text-center text-[13px] text-[#4a5e48]">
                    No staff profiles yet. Create one on the left to publish on
                    the public landing page.
                  </p>
                ) : (
                  <div className="mt-4 divide-y divide-[#ebf3ea]">
                    {staffProfiles.map((s) => (
                      <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                        <div className="flex items-center gap-3">
                          {s.imageUrl ? (
                            <img
                              src={optimizeCloudinaryUrl(s.imageUrl, 160)}
                              alt={s.fullName}
                              loading="lazy"
                              decoding="async"
                              className="h-11 w-11 shrink-0 rounded-full border border-[#d6e8d5] object-cover object-top"
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e8f8e8] text-[13px] font-semibold text-[#173812]">
                              {initialsOf(s.fullName)}
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-[#0d210b]">{s.fullName}</p>
                            <p className="text-[12.5px] text-[#4a5e48]">
                              {s.roleTitle} · {s.department} ·{' '}
                              <strong className={s.published ? 'text-[#458f38]' : 'text-amber-700'}>
                                {s.published ? 'Published' : 'Draft'}
                              </strong>
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingStaffId(s.id);
                              setStaffName(s.fullName);
                              setStaffRole(s.roleTitle);
                              setStaffDept(s.department);
                              setStaffBio(s.bio);
                              setStaffImageUrl(s.imageUrl ?? '');
                              setStaffEmail(s.contactEmail ?? '');
                              setStaffLinkedIn(s.socialLinks?.linkedin ?? '');
                              setStaffTwitter(s.socialLinks?.twitter ?? '');
                              setStaffPublished(s.published);
                            }}
                            aria-label={`Edit ${s.fullName}`}
                            className="cursor-pointer rounded-[6px] border border-[#cfe2ce] p-1.5 text-[#173812] hover:bg-[#e8f8e8]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleStaffPublished(s.id)}
                            className="cursor-pointer rounded-[6px] border border-[#cfe2ce] px-3 py-1.5 text-[12px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                          >
                            {s.published ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteStaffProfile(s.id)}
                            aria-label={`Remove ${s.fullName}`}
                            className="cursor-pointer rounded-[6px] p-1.5 text-[#7a8f78] hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {session.role === 'SUPER_ADMIN' && activeTab === 'seminars' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6 lg:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[18px] font-semibold text-[#0d210b]">
                    {editingSemId ? 'Edit Seminar' : 'Publish New Seminar'}
                  </h2>
                  {editingSemId && (
                    <button
                      type="button"
                      onClick={resetSeminarForm}
                      className="inline-flex cursor-pointer items-center gap-1 text-[12px] font-medium text-[#4a5e48]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Cancel
                    </button>
                  )}
                </div>
                <form onSubmit={handleSeminarSubmit} className="mt-4 space-y-3">
                  <input
                    type="text"
                    required
                    value={semTitle}
                    onChange={(e) => setSemTitle(e.target.value)}
                    placeholder="Seminar title"
                    className="h-[40px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <select
                      value={semCat}
                      onChange={(e) => setSemCat(e.target.value as ServiceCategory)}
                      className="h-[40px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-3 text-[13px]"
                    >
                      <option value="MENTAL_HEALTH">Mental Health</option>
                      <option value="BUSINESS_ADVISORY">Business Advisory</option>
                    </select>
                    <select
                      value={semFormat}
                      onChange={(e) =>
                        setSemFormat(e.target.value as 'ONLINE' | 'IN_PERSON')
                      }
                      className="h-[40px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-3 text-[13px]"
                    >
                      <option value="ONLINE">Online</option>
                      <option value="IN_PERSON">In Person</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="date"
                      value={semDate}
                      onChange={(e) => setSemDate(e.target.value)}
                      className="h-[40px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                    />
                    <input
                      type="text"
                      value={semTime}
                      onChange={(e) => setSemTime(e.target.value)}
                      placeholder="17:30 CAT"
                      className="h-[40px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                    />
                  </div>
                  <input
                    type="text"
                    value={semLocation}
                    onChange={(e) => setSemLocation(e.target.value)}
                    placeholder="Location or Online Video Room"
                    className="h-[40px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                  />
                  <input
                    type="text"
                    value={semHost}
                    onChange={(e) => setSemHost(e.target.value)}
                    placeholder="Host name"
                    className="h-[40px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#4a5e48]">
                        Capacity
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={semCapacity}
                        onChange={(e) => setSemCapacity(e.target.value)}
                        className="h-[40px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#4a5e48]">
                        Price (RWF)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={semPrice}
                        onChange={(e) => setSemPrice(e.target.value)}
                        className="h-[40px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                      />
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    value={semDesc}
                    onChange={(e) => setSemDesc(e.target.value)}
                    placeholder="Seminar overview and key takeaways"
                    className="w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px]"
                  />
                  <button
                    type="submit"
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[6px] bg-[#173812] py-2.5 text-[13.5px] font-medium text-white hover:bg-[#102a0c]"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    {editingSemId ? 'Update Seminar' : 'Add Seminar'}
                  </button>
                </form>
              </div>

              <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6 lg:col-span-7">
                <h2 className="text-[18px] font-semibold text-[#0d210b]">
                  Capacity &amp; Registrations ({seminars.length})
                </h2>
                <div className="mt-4 space-y-4">
                  {seminars.length === 0 ? (
                    <p className="rounded-[8px] border border-dashed border-[#cde1cc] bg-[#f7fcf6] p-8 text-center text-[13px] text-[#4a5e48]">
                      No seminars published yet. Add one on the left.
                    </p>
                  ) : (
                    seminars.map((sem) => {
                      const pct = Math.min(
                        100,
                        Math.round((sem.registeredCount / Math.max(1, sem.capacity)) * 100)
                      );
                      return (
                        <div
                          key={sem.id}
                          className="rounded-[10px] border border-[#e3efe2] bg-[#f7fcf6] p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-[#0d210b]">{sem.title}</p>
                              <p className="mt-0.5 text-[12px] text-[#4a5e48]">
                                {sem.date} · {sem.time} · {sem.format === 'ONLINE' ? 'Online' : 'In Person'} · {sem.location}
                              </p>
                              <p className="mt-0.5 text-[12px] text-[#5e735c]">
                                Host: {sem.hostName} · {formatRwf(sem.priceRwf)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="tabular-nums text-[12px] font-medium text-[#173812]">
                                {sem.registeredCount} / {sem.capacity} ({pct}%)
                              </span>
                              <button
                                type="button"
                                aria-label={`Edit ${sem.title}`}
                                onClick={() => {
                                  setEditingSemId(sem.id);
                                  setSemTitle(sem.title);
                                  setSemCat(sem.category);
                                  setSemFormat(sem.format);
                                  setSemDate(sem.date);
                                  setSemTime(sem.time);
                                  setSemLocation(sem.location);
                                  setSemHost(sem.hostName);
                                  setSemCapacity(String(sem.capacity));
                                  setSemPrice(String(sem.priceRwf));
                                  setSemDesc(sem.description);
                                }}
                                className="cursor-pointer rounded-[6px] border border-[#cfe2ce] bg-white p-1.5 text-[#173812] hover:bg-[#e8f8e8]"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              {confirmDeleteSemId === sem.id ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteSeminar(sem.id);
                                    setConfirmDeleteSemId(null);
                                    if (editingSemId === sem.id) resetSeminarForm();
                                  }}
                                  className="cursor-pointer rounded-[6px] bg-rose-600 px-2.5 py-1 text-[11.5px] font-semibold text-white"
                                >
                                  Confirm
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  aria-label={`Delete ${sem.title}`}
                                  onClick={() => setConfirmDeleteSemId(sem.id)}
                                  className="cursor-pointer rounded-[6px] border border-rose-200 bg-white p-1.5 text-rose-700 hover:bg-rose-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#dff1dd]">
                            <div
                              className="h-full bg-[#5db14d] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {session.role === 'SUPER_ADMIN' && activeTab === 'audit' && (
            <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebf3ea] pb-4">
                <div>
                  <h2 className="text-[18px] font-semibold text-[#0d210b]">
                    Platform Audit Log ({auditLogs.length})
                  </h2>
                  <p className="text-[12.5px] text-[#4a5e48]">
                    Review, export, remove entries, or clear history.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    placeholder="Filter actions or actor..."
                    className="h-[38px] w-full max-w-[240px] rounded-[6px] border border-[#cde1cc] px-3 text-[13px]"
                  />
                  <button
                    type="button"
                    onClick={downloadAuditJson}
                    disabled={auditLogs.length === 0}
                    className="inline-flex h-[38px] cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#cfe2ce] bg-white px-3 text-[12.5px] font-medium text-[#173812] hover:bg-[#e8f8e8] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Export JSON
                  </button>
                  {confirmClearAudit ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onClearAuditLogs();
                          setConfirmClearAudit(false);
                        }}
                        className="h-[38px] cursor-pointer rounded-[6px] bg-rose-600 px-3 text-[12.5px] font-semibold text-white"
                      >
                        Confirm Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearAudit(false)}
                        className="h-[38px] cursor-pointer rounded-[6px] border border-[#cfe2ce] px-2.5 text-[12px] text-[#4a5e48]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={auditLogs.length === 0}
                      onClick={() => setConfirmClearAudit(true)}
                      className="inline-flex h-[38px] cursor-pointer items-center gap-1.5 rounded-[6px] border border-rose-200 bg-white px-3 text-[12.5px] font-medium text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Clear Logs
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-4 divide-y divide-[#f0f6ef] text-[13px]">
                {auditLogs.length === 0 ? (
                  <p className="py-8 text-center text-[13px] text-[#5e735c]">
                    No audit log entries recorded.
                  </p>
                ) : (
                  auditLogs
                    .filter((log) => {
                      const q = auditSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        log.action.toLowerCase().includes(q) ||
                        log.target.toLowerCase().includes(q) ||
                        log.actor.toLowerCase().includes(q)
                      );
                    })
                    .map((log) => (
                      <div key={log.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-[#0d210b]">{log.action}</p>
                          <p className="text-[#4a5e48]">{log.target}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <p className="text-[12px] text-[#698067] tabular-nums">
                            {log.actor} · {log.timestamp}
                          </p>
                          <button
                            type="button"
                            aria-label={`Delete log ${log.action}`}
                            onClick={() => onDeleteAuditLog(log.id)}
                            className="cursor-pointer rounded-[6px] p-1.5 text-[#7a8f78] hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
          )}
          {activeTab === 'profile' && (
            <MyProfilePanel
              session={session}
              linkedProfessional={
                session.role === 'PROFESSIONAL' ? linkedPro : undefined
              }
              language={language}
              onChangeLanguage={onChangeLanguage}
              onSaveProfile={onUpdateUserProfile}
            />
          )}
          {activeTab === 'permissions' && (
            <PermissionsCenterPanel
              notificationPermission={notificationPermission}
              locationRecord={locationRecord}
              gpsWatching={gpsWatching}
              gpsError={gpsError}
              onEnableNotifications={onEnableNotifications}
              onSendTestNotification={onSendTestNotification}
              onEnableGpsOnce={onEnableGpsOnce}
              onToggleLiveGpsWatch={onToggleLiveGpsWatch}
              onRevokeGps={onRevokeGps}
            />
          )}
        </div>

        {/* Native Mobile App Bottom Navigation Bar (< lg) */}
        <nav
          aria-label="Mobile app navigation"
          className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#d6e8d5] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgba(13,33,11,0.08)] backdrop-blur-md lg:hidden"
        >
          <div className="grid h-[64px] grid-cols-5 items-center">
            {mobileBottomTabs.map((tab) => {
              const Icon = tab.icon;
              const isMoreActive =
                tab.isMore &&
                !mobileBottomTabs.some(
                  (item) => !item.isMore && item.id === activeTab
                );
              const isActive = tab.isMore
                ? isMoreActive || mobileMenuOpen
                : activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={isActive && !tab.isMore ? 'page' : undefined}
                  onClick={() => {
                    if (tab.isMore) {
                      setMobileMenuOpen(true);
                    } else {
                      setActiveTab(tab.id);
                    }
                  }}
                  className={`relative flex h-full cursor-pointer flex-col items-center justify-center gap-1 px-1 text-[10.5px] font-medium transition-colors ${
                    isActive ? 'text-[#173812]' : 'text-[#627960]'
                  }`}
                >
                  <span
                    className={`relative inline-flex h-8 w-12 items-center justify-center rounded-full transition-colors ${
                      isActive ? 'bg-[#e8f8e8] text-[#173812]' : ''
                    }`}
                  >
                    <Icon
                      className={`h-[19px] w-[19px] ${
                        isActive ? 'text-[#3f8f32]' : ''
                      }`}
                      aria-hidden="true"
                    />
                    {tab.badge !== undefined && tab.badge > 0 && (
                      <span className="absolute right-1.5 top-0.5 inline-flex min-w-[16px] items-center justify-center rounded-full bg-[#5db14d] px-1 text-[9.5px] font-bold leading-[16px] text-white">
                        {tab.badge > 9 ? '9+' : tab.badge}
                      </span>
                    )}
                  </span>
                  <span className="truncate leading-none">{tab.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Modals & Drawers */}
      <CommandPalette
        open={paletteOpen}
        items={commandItems}
        onClose={() => setPaletteOpen(false)}
      />

      {activeThreadApt && (
        <AppointmentThreadModal
          appointment={activeThreadApt}
          messages={messages}
          viewerId={session.id}
          viewerRole={session.role}
          linkedProfessionalId={session.linkedProfessionalId}
          onSend={onSendMessage}
          onIncomingRemoteMessage={onReceiveRemoteMessage}
          onStartCall={
            activeThreadApt.status !== 'CANCELLED' &&
            (session.role === 'USER' || session.role === 'PROFESSIONAL')
              ? (mode) => {
                  onSetCallLive(activeThreadApt.id, true);
                  setActiveThreadId(null);
                  setActiveCallMode(mode);
                  setActiveCallAptId(activeThreadApt.id);
                }
              : undefined
          }
          onClose={() => setActiveThreadId(null)}
        />
      )}

      {activeCallApt &&
        (session.role === 'USER' || session.role === 'PROFESSIONAL') && (
          <LiveCallRoom
            appointment={activeCallApt}
            viewerRole={session.role}
            initialCallMode={activeCallMode}
            messages={messages}
            onSendMessage={onSendMessage}
            onEndCall={() => {
              if (session.role === 'PROFESSIONAL') {
                onSetCallLive(activeCallApt.id, false);
              }
              setActiveCallAptId(null);
            }}
          />
        )}

      {reviewingProf && (
        <AdminVerificationReviewModal
          professional={reviewingProf}
          linkedAccount={
            managedUsers.find(
              (u) =>
                u.linkedProfessionalId === reviewingProf.id ||
                u.id === reviewingProf.ownerUserId
            ) ?? null
          }
          onClose={() => setReviewingProfId(null)}
          onDecision={async (
            profId,
            category,
            status,
            reviewNote,
            checkedDocIds,
            detailsReviewed
          ) => {
            await onUpdateVerification(
              profId,
              category,
              status,
              reviewNote,
              checkedDocIds,
              detailsReviewed
            );
            setReviewingProfId(null);
          }}
        />
      )}

      {(creatingProf || editingProfId) && (
        <AdminProfessionalEditorModal
          professional={
            editingProfId
              ? professionals.find((p) => p.id === editingProfId) ?? null
              : null
          }
          linkedAccount={
            editingProfId
              ? (() => {
                  const prof = professionals.find((p) => p.id === editingProfId);
                  if (!prof) return null;
                  return (
                    managedUsers.find(
                      (u) =>
                        u.linkedProfessionalId === prof.id || u.id === prof.ownerUserId
                    ) ?? null
                  );
                })()
              : null
          }
          onClose={() => {
            setCreatingProf(false);
            setEditingProfId(null);
          }}
          onSave={onSaveProfessionalAdmin}
        />
      )}
    </div>
  );
}
