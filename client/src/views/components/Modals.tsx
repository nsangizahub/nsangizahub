import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowUp,
  Bookmark,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  MessageSquare,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import {
  CONSULTATION_LABELS,
  LANGUAGE_LABELS,
  type ConsultationType,
  type EducationalResource,
  type EmergencyContact,
  type ProfessionalProfile,
  type ServiceCategory,
} from '../../models/nsangizaModels';
import { formatRwf, verificationLabel } from '../../viewmodels/filters';
import { SafeImage } from './SafeImage';
import { ShareButton } from './ShareButton';

function ModalShell({
  title,
  onClose,
  children,
  maxWidthClass = 'max-w-[600px]',
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0d210b]/55 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`animate-modal-panel relative max-h-[90vh] w-full overflow-y-auto rounded-[12px] bg-white shadow-2xl ${maxWidthClass}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${title}`}
          className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#e8f8e8] text-[#173812] transition-colors hover:bg-[#5db14d] hover:text-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        {children}
      </div>
    </div>
  );
}

export function ProfessionalDetailModal({
  professional,
  onClose,
  onBook,
}: {
  professional: ProfessionalProfile;
  onClose: () => void;
  onBook: (prof: ProfessionalProfile) => void;
}) {
  return (
    <ModalShell title={professional.name} onClose={onClose} maxWidthClass="max-w-[660px]">
      <div className="grid grid-cols-1 sm:grid-cols-12">
        <div className="bg-[#e8f8e8] sm:col-span-5">
          <SafeImage
            src={professional.imageUrl}
            alt={professional.name}
            className="h-[260px] w-full object-cover object-top sm:h-full"
            fallbackLabel={professional.name}
          />
        </div>
        <div className="p-6 sm:col-span-7 sm:p-7">
          <p className="text-[13px] font-medium text-[#5db14d]">
            {professional.providerType}
          </p>
          <h2 className="mt-1 pr-8 text-[24px] font-semibold text-[#0d210b]">
            {professional.name}
          </h2>
          <p className="mt-1 flex items-center gap-1.5 text-[14px] text-[#4a5e48]">
            <MapPin className="h-4 w-4 text-[#5db14d]" aria-hidden="true" />
            {professional.city} · {professional.yearsExperience} years experience
          </p>

          {/* Separate category-specific verification statuses */}
          <div className="mt-4 space-y-1.5 border-y border-[#e6f1e5] py-3 text-[13px]">
            {professional.categories.includes('MENTAL_HEALTH') && (
              <p className="flex items-center gap-2 font-medium text-[#173812]">
                <ShieldCheck
                  className={`h-4 w-4 ${
                    professional.mentalHealthVerification === 'VERIFIED'
                      ? 'text-[#5db14d]'
                      : 'text-amber-600'
                  }`}
                  aria-hidden="true"
                />
                {verificationLabel(
                  'MENTAL_HEALTH',
                  professional.mentalHealthVerification
                )}
              </p>
            )}
            {professional.categories.includes('BUSINESS_ADVISORY') && (
              <p className="flex items-center gap-2 font-medium text-[#173812]">
                <ShieldCheck
                  className={`h-4 w-4 ${
                    professional.businessAssessmentStatus === 'VERIFIED'
                      ? 'text-[#5db14d]'
                      : 'text-amber-600'
                  }`}
                  aria-hidden="true"
                />
                {verificationLabel(
                  'BUSINESS_ADVISORY',
                  professional.businessAssessmentStatus
                )}
              </p>
            )}
          </div>

          <p className="mt-4 text-[14px] leading-[1.7] text-[#324630]">
            {professional.biography}
          </p>
          <p className="mt-3 text-[13px] text-[#4a5e48]">
            <strong className="text-[#0d210b]">Qualifications:</strong>{' '}
            {professional.qualifications}
          </p>
          <p className="mt-2 text-[13px] text-[#4a5e48]">
            <strong className="text-[#0d210b]">Languages:</strong>{' '}
            {professional.languages.map((l) => LANGUAGE_LABELS[l]).join(' · ')}
          </p>
          <p className="mt-2 text-[13px] text-[#4a5e48]">
            <strong className="text-[#0d210b]">Specialisations:</strong>{' '}
            {professional.specialisations.join(' · ')}
          </p>
          <p className="mt-2 text-[13px] text-[#4a5e48]">
            <strong className="text-[#0d210b]">Consultation fee:</strong>{' '}
            <span className="tabular-nums font-medium text-[#173812]">
              {formatRwf(professional.priceRwf)}
            </span>
          </p>

          {(professional.contactPhone || professional.contactEmail) && (
            <p className="mt-2 text-[13px] text-[#4a5e48]">
              <strong className="text-[#0d210b]">Contact:</strong>{' '}
              {[professional.contactPhone, professional.contactEmail]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
          {professional.socialLinks &&
            Object.values(professional.socialLinks).some(Boolean) && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {Object.entries(professional.socialLinks)
                  .filter(([, url]) => Boolean(url))
                  .map(([network, url]) => (
                    <a
                      key={network}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-[5px] border border-[#d6e5d5] bg-[#f6fcf5] px-2.5 py-1 text-[11.5px] font-medium capitalize text-[#173812] hover:bg-[#e8f8e8]"
                    >
                      {network}
                    </a>
                  ))}
              </div>
            )}

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onBook(professional)}
              className="cursor-pointer rounded-[4px] bg-[#5db14d] px-6 py-3 text-[14px] font-medium text-white hover:bg-[#4ea03f]"
            >
              Request Consultation
            </button>
            <ShareButton
              payload={{
                kind: 'pro',
                id: professional.id,
                title: `${professional.name} — ${professional.providerType}`,
                description: professional.biography,
                imageUrl: professional.imageUrl,
              }}
            />
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-[4px] border border-[#d6e5d5] px-5 py-3 text-[14px] font-medium text-[#173812] hover:bg-[#f2faf1]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

export function AppointmentRequestModal({
  professional,
  paymentNotice,
  onClose,
  onConfirm,
}: {
  professional: ProfessionalProfile;
  paymentNotice: string;
  onClose: () => void;
  onConfirm: (input: {
    professional: ProfessionalProfile;
    category: ServiceCategory;
    consultationType: ConsultationType;
    scheduledDate: string;
    scheduledTime: string;
    notes: string;
  }) => void;
}) {
  const [category, setCategory] = useState<ServiceCategory>(
    professional.categories[0]
  );
  const [consultationType, setConsultationType] = useState<ConsultationType>(
    professional.consultationTypes[0]
  );
  const [scheduledDate, setScheduledDate] = useState('2027-01-08');
  const [scheduledTime, setScheduledTime] = useState(
    professional.availabilitySlots[0] ?? '10:00'
  );
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!scheduledDate) {
      setError('Please pick a preferred date.');
      return;
    }
    onConfirm({
      professional,
      category,
      consultationType,
      scheduledDate,
      scheduledTime,
      notes,
    });
  };

  return (
    <ModalShell title="Request Consultation" onClose={onClose} maxWidthClass="max-w-[540px]">
      <div className="px-7 pb-7 pt-8">
        <h2 className="pr-8 text-[24px] font-semibold text-[#0d210b]">
          Request Consultation
        </h2>
        <p className="mt-1 text-[14px] text-[#4a5e48]">
          {professional.name} ·{' '}
          <span className="tabular-nums font-medium text-[#173812]">
            {formatRwf(professional.priceRwf)}
          </span>
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {professional.categories.length > 1 && (
            <div>
              <label htmlFor="req-category" className="block text-[13px] font-medium text-[#173812]">
                Service Category
              </label>
              <select
                id="req-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                className="mt-1.5 h-[44px] w-full rounded-[4px] border border-[#cfe2ce] bg-white px-3.5 text-[14px]"
              >
                {professional.categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'MENTAL_HEALTH'
                      ? 'Psychological Support & Mental Health'
                      : 'Business Counselling & Development'}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <span className="block text-[13px] font-medium text-[#173812]">
              Consultation Type
            </span>
            <div
              role="radiogroup"
              aria-label="Consultation Type"
              className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2"
            >
              {professional.consultationTypes.map((ct) => {
                const selected = consultationType === ct;
                const meta =
                  ct === 'VIDEO'
                    ? { Icon: Video, desc: 'Face-to-face HD private room' }
                    : ct === 'AUDIO'
                      ? { Icon: PhoneCall, desc: 'Clear voice-only private room' }
                      : ct === 'CHAT'
                        ? { Icon: MessageSquare, desc: 'Private 1-to-1 text thread' }
                        : { Icon: MapPin, desc: `Meet in person · ${professional.city}` };
                const Icon = meta.Icon;
                return (
                  <button
                    key={ct}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setConsultationType(ct)}
                    className={`flex cursor-pointer items-start gap-3 rounded-[10px] border p-3 text-left transition-all ${
                      selected
                        ? 'border-[#5db14d] bg-[#e8f8e8] text-[#0d210b] ring-1 ring-[#5db14d]'
                        : 'border-[#d6e5d5] bg-white text-[#283e26] hover:border-[#9ed195] hover:bg-[#f6fcf5]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] transition-colors ${
                        selected
                          ? 'bg-[#173812] text-white'
                          : 'bg-[#eef7ed] text-[#173812]'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-1 text-[13.5px] font-semibold">
                        <span>{CONSULTATION_LABELS[ct]}</span>
                        {selected && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#458f38]" aria-hidden="true" />
                        )}
                      </span>
                      <span className="mt-0.5 block text-[11.5px] leading-[1.35] text-[#4a5e48]">
                        {meta.desc}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="req-date" className="block text-[13px] font-medium text-[#173812]">
                Preferred Date
              </label>
              <input
                id="req-date"
                type="date"
                value={scheduledDate}
                onChange={(e) => {
                  setScheduledDate(e.target.value);
                  setError(null);
                }}
                className="mt-1.5 h-[44px] w-full rounded-[4px] border border-[#cfe2ce] px-3.5 text-[14px]"
              />
            </div>
            <div>
              <label htmlFor="req-time" className="block text-[13px] font-medium text-[#173812]">
                Available Slot (CAT)
              </label>
              <select
                id="req-time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="mt-1.5 h-[44px] w-full rounded-[4px] border border-[#cfe2ce] bg-white px-3.5 text-[14px]"
              >
                {professional.availabilitySlots.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="req-notes" className="block text-[13px] font-medium text-[#173812]">
              Private Notes (optional)
            </label>
            <textarea
              id="req-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Briefly share what you would like to focus on."
              className="mt-1.5 w-full rounded-[4px] border border-[#cfe2ce] px-3.5 py-2.5 text-[14px]"
            />
          </div>

          <div className="rounded-[6px] border border-[#d6e8d5] bg-[#f4fbf3] p-3.5 text-[12px] leading-[1.6] text-[#324630]">
            <p className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#5db14d]" aria-hidden="true" />
              <span>{paymentNotice}</span>
            </p>
          </div>

          {error && (
            <p role="alert" className="text-[13px] font-medium text-[#a93226]">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-[4px] border border-[#d6e5d5] px-5 py-3 text-[14px] font-medium text-[#173812]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-2 rounded-[4px] bg-[#173812] px-6 py-3 text-[14px] font-medium text-white hover:bg-[#102a0c]"
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              Submit Request
            </button>
          </div>
        </form>
      </div>
    </ModalShell>
  );
}

export function ResourceReaderModal({
  resource,
  disclaimer,
  isSaved = false,
  onToggleSave,
  onClose,
}: {
  resource: EducationalResource;
  disclaimer: string;
  isSaved?: boolean;
  onToggleSave?: (id: string) => void;
  onClose: () => void;
}) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [readProgress, setReadProgress] = useState(0);
  const [fontScale, setFontScale] = useState<'normal' | 'large' | 'xlarge'>('normal');
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  useEffect(() => {
    setReadProgress(0);
    setShowScrollTop(false);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [resource.id]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 8) {
      setReadProgress(100);
      setShowScrollTop(false);
      return;
    }
    const pct = Math.round(Math.min(100, Math.max(0, (el.scrollTop / maxScroll) * 100)));
    setReadProgress(pct);
    setShowScrollTop(el.scrollTop > 220);
  };

  const scrollToTop = () => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cycleFontDown = () =>
    setFontScale((s) => (s === 'xlarge' ? 'large' : 'normal'));
  const cycleFontUp = () =>
    setFontScale((s) => (s === 'normal' ? 'large' : 'xlarge'));

  const bodySizeClass =
    fontScale === 'xlarge'
      ? 'text-[18.5px] leading-[1.85]'
      : fontScale === 'large'
        ? 'text-[16.5px] leading-[1.82]'
        : 'text-[15px] leading-[1.78]';

  const paragraphs = resource.content
    .split(/\n{2,}|\r\n\r\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={resource.title}
      onClick={onClose}
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-[#0d210b]/60 backdrop-blur-[3px] sm:items-center sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-panel relative flex h-[100dvh] w-full max-w-[760px] flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[90dvh] sm:rounded-[16px]"
      >
        {/* Sticky Slim Reader Top Bar + Live Reading Progress */}
        <div className="relative shrink-0 border-b border-[#e3efe2] bg-white/95 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-2 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate rounded-[5px] bg-[#e8f8e8] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#173812]">
                {resource.topic}
              </span>
              <span className="hidden items-center gap-1 text-[12px] text-[#4a5e48] sm:inline-flex">
                <Clock className="h-3.5 w-3.5 text-[#5db14d]" aria-hidden="true" />
                {resource.readTime}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {/* Font size controls */}
              <div
                className="inline-flex items-center overflow-hidden rounded-[6px] border border-[#d6e5d5] bg-[#f8fcf7]"
                aria-label="Adjust reading text size"
              >
                <button
                  type="button"
                  onClick={cycleFontDown}
                  disabled={fontScale === 'normal'}
                  aria-label="Decrease text size"
                  className="cursor-pointer px-2 py-1 text-[12px] font-semibold text-[#173812] hover:bg-[#e8f8e8] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  A-
                </button>
                <span className="h-4 w-px bg-[#d6e5d5]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={cycleFontUp}
                  disabled={fontScale === 'xlarge'}
                  aria-label="Increase text size"
                  className="cursor-pointer px-2 py-1 text-[12px] font-semibold text-[#173812] hover:bg-[#e8f8e8] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  A+
                </button>
              </div>

              {onToggleSave && (
                <button
                  type="button"
                  onClick={() => onToggleSave(resource.id)}
                  aria-label={isSaved ? 'Remove from saved guides' : 'Save article'}
                  className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                    isSaved
                      ? 'border-[#5db14d] bg-[#e8f8e8] text-[#173812]'
                      : 'border-[#d6e5d5] text-[#324630] hover:bg-[#f4fbf3]'
                  }`}
                >
                  {isSaved ? (
                    <BookmarkCheck className="h-4 w-4 text-[#458f38]" aria-hidden="true" />
                  ) : (
                    <Bookmark className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${resource.title}`}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#e8f8e8] text-[#173812] transition-colors hover:bg-[#5db14d] hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Reading progress bar */}
          <div className="h-[3px] w-full bg-[#ebf4ea]" aria-hidden="true">
            <div
              className="h-full bg-[#5db14d] transition-[width] duration-150 ease-out"
              style={{ width: `${readProgress}%` }}
            />
          </div>
        </div>

        {/* Smooth Scrolling Reading Surface */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="smooth-scroll flex-1 overflow-y-auto overscroll-contain pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        >
          <div className="aspect-[16/9] max-h-[300px] w-full overflow-hidden bg-[#e8f8e8]">
            <SafeImage
              src={resource.imageUrl}
              alt={resource.imageAlt}
              className="h-full w-full object-cover"
              fallbackLabel={resource.title}
            />
          </div>

          <article className="mx-auto max-w-[66ch] px-5 py-7 sm:px-8 sm:py-9">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] font-medium text-[#4a5e48]">
              <span>{LANGUAGE_LABELS[resource.language]}</span>
              <span aria-hidden="true">·</span>
              <span>{resource.readTime}</span>
              <span aria-hidden="true">·</span>
              <span>{resource.publishedDate}</span>
            </div>

            <h2 className="mt-2.5 text-[clamp(1.45rem,3vw,2rem)] font-semibold leading-[1.25] tracking-[-0.015em] text-[#0d210b]">
              {resource.title}
            </h2>

            {resource.excerpt && (
              <div className="mt-5 rounded-r-[10px] border-l-[3px] border-[#5db14d] bg-[#f4fbf3] px-4 py-3.5">
                <p className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#458f38]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Key Takeaway
                </p>
                <p className="mt-1 text-[13.5px] leading-[1.6] text-[#173812]">
                  {resource.excerpt}
                </p>
              </div>
            )}

            <div className={`mt-6 space-y-5 text-[#243822] ${bodySizeClass}`}>
              {paragraphs.length > 0 ? (
                paragraphs.map((para, idx) => <p key={idx}>{para}</p>)
              ) : (
                <p>{resource.content}</p>
              )}
            </div>

            <div className="mt-8 rounded-[10px] border border-[#dfeee0] bg-[#f9fdf8] p-4 text-[12.5px] leading-[1.6] text-[#3a4f38]">
              {disclaimer}
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#ebf3ea] pt-5">
              <div className="flex flex-wrap items-center gap-2">
                <ShareButton
                  payload={{
                    kind: 'resource',
                    id: resource.id,
                    title: resource.title,
                    description: resource.excerpt,
                    imageUrl: resource.imageUrl,
                  }}
                  label="Share Article"
                />
                {onToggleSave && (
                  <button
                    type="button"
                    onClick={() => onToggleSave(resource.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#d6e5d5] bg-white px-3.5 py-2 text-[13px] font-medium text-[#173812] hover:bg-[#f4fbf3]"
                  >
                    {isSaved ? (
                      <>
                        <BookmarkCheck className="h-4 w-4 text-[#458f38]" aria-hidden="true" />
                        Saved
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-4 w-4" aria-hidden="true" />
                        Save for Later
                      </>
                    )}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-[6px] bg-[#173812] px-5 py-2.5 text-[13.5px] font-medium text-white hover:bg-[#102a0c]"
              >
                Done Reading
              </button>
            </div>
          </article>
        </div>

        {/* Floating Back-to-Top Helper on Long Reads */}
        {showScrollTop && (
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Scroll back to top of article"
            className="absolute bottom-5 right-5 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#173812] text-white shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-[#102a0c]"
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

export function EmergencyModal({
  contacts = [],
  onClose,
}: {
  contacts?: EmergencyContact[];
  onClose: () => void;
}) {
  return (
    <ModalShell title="Rwanda Emergency Support" onClose={onClose} maxWidthClass="max-w-[520px]">
      <div className="p-7">
        <div className="flex items-center gap-2.5 text-[#173812]">
          <PhoneCall className="h-6 w-6 text-[#5db14d]" aria-hidden="true" />
          <h2 className="text-[22px] font-semibold">Rwanda Emergency Support</h2>
        </div>
        <p className="mt-2 text-[14px] leading-[1.6] text-[#4a5e48]">
          Nsangiza Hub is not an emergency crisis service. If you or someone
          nearby is in immediate danger, contact local emergency services right
          away.
        </p>
        <div className="mt-6 space-y-3">
          {contacts.length === 0 ? (
            <div className="rounded-[8px] border border-dashed border-[#cfe2ce] bg-[#f4fbf3] p-4 text-[13.5px] leading-[1.6] text-[#3a4f38]">
              No emergency contacts have been published yet. If you or someone
              nearby is in immediate danger, contact local emergency services right
              away.
            </div>
          ) : (
            contacts.map((contact) => (
              <div
                key={contact.id}
                className="flex items-center justify-between gap-4 rounded-[8px] border border-[#dcebdd] bg-[#f4fbf3] p-4"
              >
                <div>
                  <p className="font-semibold text-[#0d210b]">{contact.label}</p>
                  <p className="mt-0.5 text-[13px] text-[#4a5e48]">{contact.detail}</p>
                </div>
                <span className="shrink-0 text-[22px] font-semibold tabular-nums text-[#173812]">
                  {contact.number}
                </span>
              </div>
            ))
          )}
        </div>
        {contacts.length > 0 && (
          <div className="mt-6 flex items-center gap-2 text-[13px] text-[#4a5e48]">
            <CheckCircle2 className="h-4 w-4 text-[#5db14d]" aria-hidden="true" />
            Toll-free emergency support available nationwide across Rwanda.
          </div>
        )}
      </div>
    </ModalShell>
  );
}
