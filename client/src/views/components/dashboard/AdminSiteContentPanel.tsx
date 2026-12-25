import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardList,
  FileText,
  Globe,
  Mail,
  Pencil,
  PhoneCall,
  Plus,
  RotateCcw,
  Scale,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  DEFAULT_SITE_CONTENT,
  type BookItem,
  type CheckInQuestion,
  type EducationalResource,
  type EmergencyContact,
  type LanguageCode,
  type LegalSection,
  type ServiceCategory,
  type SiteContentConfig,
} from '../../../models/nsangizaModels';
import { optimizeCloudinaryUrl } from '../../../services/cloudinary';
import { CloudinaryImageUploader } from '../CloudinaryImageUploader';
import { AdminCheckInQuestionsPanel } from './AdminCheckInQuestionsPanel';

interface AdminSiteContentPanelProps {
  siteContent: SiteContentConfig;
  resources: EducationalResource[];
  books: BookItem[];
  emergencyContacts: EmergencyContact[];
  privacySections: LegalSection[];
  termsSections: LegalSection[];
  checkInQuestions: CheckInQuestion[];
  onSaveSiteContent: (next: SiteContentConfig, sectionLabel?: string) => void;
  onResetSiteContent: () => void;
  onSaveResource: (item: EducationalResource) => void;
  onDeleteResource: (id: string) => void;
  onSaveBook: (item: BookItem) => void;
  onDeleteBook: (id: string) => void;
  onSaveEmergencyContact: (item: EmergencyContact) => void;
  onDeleteEmergencyContact: (id: string) => void;
  onSaveLegalSection: (docType: 'privacy' | 'terms', section: LegalSection) => void;
  onDeleteLegalSection: (docType: 'privacy' | 'terms', id: string) => void;
  onSaveCheckInQuestion: (question: CheckInQuestion) => void;
  onDeleteCheckInQuestion: (id: string) => void;
  onResetCheckInQuestions: () => void;
  onOpenStaffDirectory?: () => void;
}

type CmsTab =
  | 'sections'
  | 'team'
  | 'checkins'
  | 'pages'
  | 'contact'
  | 'emergency'
  | 'legal'
  | 'articles'
  | 'books';

export function AdminSiteContentPanel({
  siteContent,
  resources,
  books,
  emergencyContacts,
  privacySections,
  termsSections,
  checkInQuestions,
  onSaveSiteContent,
  onResetSiteContent,
  onSaveResource,
  onDeleteResource,
  onSaveBook,
  onDeleteBook,
  onSaveEmergencyContact,
  onDeleteEmergencyContact,
  onSaveLegalSection,
  onDeleteLegalSection,
  onSaveCheckInQuestion,
  onDeleteCheckInQuestion,
  onResetCheckInQuestions,
  onOpenStaffDirectory,
}: AdminSiteContentPanelProps) {
  const [cmsTab, setCmsTab] = useState<CmsTab>('sections');
  const [draft, setDraft] = useState<SiteContentConfig>(siteContent);
  const [confirmReset, setConfirmReset] = useState(false);
  const [savedSectionKey, setSavedSectionKey] = useState<string | null>(null);

  // About highlights helper
  const [aboutHighlightsText, setAboutHighlightsText] = useState(
    (siteContent.aboutHighlights ?? []).join('\n')
  );

  // Emergency Contact CRUD state
  const [editingEmergencyId, setEditingEmergencyId] = useState<string | null>(null);
  const [emLabel, setEmLabel] = useState('');
  const [emNumber, setEmNumber] = useState('');
  const [emDetail, setEmDetail] = useState('');

  // Legal Policy Sections CRUD state
  const [legalDocType, setLegalDocType] = useState<'privacy' | 'terms'>('privacy');
  const [editingLegalId, setEditingLegalId] = useState<string | null>(null);
  const [legalTitle, setLegalTitle] = useState('');
  const [legalParagraphs, setLegalParagraphs] = useState('');
  const [legalItems, setLegalItems] = useState('');

  // Article editor state
  const [editingResId, setEditingResId] = useState<string | null>(null);
  const [resTitle, setResTitle] = useState('');
  const [resCategory, setResCategory] = useState<ServiceCategory>('MENTAL_HEALTH');
  const [resTopic, setResTopic] = useState('Psycholiteracy');
  const [resLang, setResLang] = useState<LanguageCode>('en');
  const [resReadTime, setResReadTime] = useState('5 min read');
  const [resExcerpt, setResExcerpt] = useState('');
  const [resContent, setResContent] = useState('');
  const [resImageUrl, setResImageUrl] = useState('');

  // Book editor state
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('Nsangiza Hub Editorial Series');
  const [bookCategory, setBookCategory] = useState<ServiceCategory>('MENTAL_HEALTH');
  const [bookLang, setBookLang] = useState<LanguageCode>('en');
  const [bookPages, setBookPages] = useState('120');
  const [bookPrice, setBookPrice] = useState('8000');
  const [bookSummary, setBookSummary] = useState('');
  const [bookImageUrl, setBookImageUrl] = useState('');

  useEffect(() => {
    setDraft(siteContent);
    setAboutHighlightsText((siteContent.aboutHighlights ?? []).join('\n'));
  }, [siteContent]);

  const updateField = <K extends keyof SiteContentConfig>(
    key: K,
    value: SiteContentConfig[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const markSectionSaved = (key: string) => {
    setSavedSectionKey(key);
    window.setTimeout(() => {
      setSavedSectionKey((prev) => (prev === key ? null : prev));
    }, 2400);
  };

  /**
   * Saves ONLY the requested subset of fields onto the currently live
   * siteContent so editing one section never overwrites unsaved drafts in another.
   */
  const savePartialSection = (
    key: string,
    label: string,
    patch: Partial<SiteContentConfig>
  ) => {
    onSaveSiteContent({ ...siteContent, ...patch }, label);
    markSectionSaved(key);
  };

  const renderSectionSaveButton = (key: string, label: string, onClick: () => void) => {
    const isSaved = savedSectionKey === key;
    return (
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] px-4 py-2 text-[12.5px] font-medium transition-colors ${
          isSaved
            ? 'bg-[#173812] text-white'
            : 'bg-[#5db14d] text-white hover:bg-[#4ea03f]'
        }`}
      >
        {isSaved ? (
          <>
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Saved
          </>
        ) : (
          <>
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Save {label}
          </>
        )}
      </button>
    );
  };

  const resetEmergencyForm = () => {
    setEditingEmergencyId(null);
    setEmLabel('');
    setEmNumber('');
    setEmDetail('');
  };

  const handleEmergencySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!emLabel.trim() || !emNumber.trim()) return;
    onSaveEmergencyContact({
      id: editingEmergencyId ?? `em-${Date.now()}`,
      label: emLabel.trim(),
      number: emNumber.trim(),
      detail: emDetail.trim(),
    });
    resetEmergencyForm();
  };

  const resetLegalForm = () => {
    setEditingLegalId(null);
    setLegalTitle('');
    setLegalParagraphs('');
    setLegalItems('');
  };

  const handleLegalSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!legalTitle.trim()) return;
    const paragraphs = legalParagraphs
      .split('\n')
      .map((p) => p.trim())
      .filter(Boolean);
    const items = legalItems
      .split('\n')
      .map((p) => p.trim())
      .filter(Boolean);
    onSaveLegalSection(legalDocType, {
      id:
        editingLegalId ??
        `${legalDocType}-${legalTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || Date.now()}`,
      title: legalTitle.trim(),
      paragraphs: paragraphs.length > 0 ? paragraphs : undefined,
      items: items.length > 0 ? items : undefined,
    });
    resetLegalForm();
  };

  const resetArticleForm = () => {
    setEditingResId(null);
    setResTitle('');
    setResCategory('MENTAL_HEALTH');
    setResTopic('Psycholiteracy');
    setResLang('en');
    setResReadTime('5 min read');
    setResExcerpt('');
    setResContent('');
    setResImageUrl('');
  };

  const handleArticleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!resTitle.trim()) return;
    onSaveResource({
      id: editingResId ?? `res-${Date.now()}`,
      title: resTitle.trim(),
      category: resCategory,
      topic: resTopic.trim() || 'Education',
      language: resLang,
      readTime: resReadTime.trim() || '4 min read',
      publishedDate: new Date().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
      excerpt: resExcerpt.trim() || resContent.trim().slice(0, 120),
      content: resContent.trim() || resExcerpt.trim(),
      imageUrl: resImageUrl.trim() || DEFAULT_SITE_CONTENT.heroImageUrl,
      imageAlt: resTitle.trim(),
    });
    resetArticleForm();
  };

  const editArticle = (item: EducationalResource) => {
    setEditingResId(item.id);
    setResTitle(item.title);
    setResCategory(item.category);
    setResTopic(item.topic);
    setResLang(item.language);
    setResReadTime(item.readTime);
    setResExcerpt(item.excerpt);
    setResContent(item.content);
    setResImageUrl(item.imageUrl);
  };

  const resetBookForm = () => {
    setEditingBookId(null);
    setBookTitle('');
    setBookAuthor('Nsangiza Hub Editorial Series');
    setBookCategory('MENTAL_HEALTH');
    setBookLang('en');
    setBookPages('120');
    setBookPrice('8000');
    setBookSummary('');
    setBookImageUrl('');
  };

  const handleBookSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!bookTitle.trim()) return;
    onSaveBook({
      id: editingBookId ?? `book-${Date.now()}`,
      title: bookTitle.trim(),
      author: bookAuthor.trim() || 'Nsangiza Hub Editorial Series',
      category: bookCategory,
      language: bookLang,
      pages: Math.max(1, Number(bookPages) || 100),
      priceRwf: Math.max(0, Number(bookPrice) || 0),
      summary: bookSummary.trim(),
      imageUrl: bookImageUrl.trim() || DEFAULT_SITE_CONTENT.ctaImageUrl,
      imageAlt: bookTitle.trim(),
    });
    resetBookForm();
  };

  const editBook = (item: BookItem) => {
    setEditingBookId(item.id);
    setBookTitle(item.title);
    setBookAuthor(item.author);
    setBookCategory(item.category);
    setBookLang(item.language);
    setBookPages(String(item.pages));
    setBookPrice(String(item.priceRwf));
    setBookSummary(item.summary);
    setBookImageUrl(item.imageUrl);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold text-[#0d210b]">
            Website Content Manager
          </h2>
          <p className="text-[13px] text-[#4a5e48]">
            Update Home page headlines, images, disclaimers, articles, and books live.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 rounded-[10px] border border-[#dcebdd] bg-white p-1">
          {(
            [
              { id: 'sections', label: 'Home', icon: Globe },
              { id: 'team', label: 'Team Section', icon: Users },
              { id: 'checkins', label: `Check-In Q&A (${checkInQuestions.length})`, icon: ClipboardList },
              { id: 'pages', label: 'About & Services', icon: FileText },
              { id: 'contact', label: 'Contact & Social', icon: Mail },
              { id: 'emergency', label: `Emergency (${emergencyContacts.length})`, icon: PhoneCall },
              { id: 'legal', label: 'Legal Policies', icon: Scale },
              { id: 'articles', label: `Articles (${resources.length})`, icon: FileText },
              { id: 'books', label: `Books (${books.length})`, icon: BookOpen },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCmsTab(tab.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                  cmsTab === tab.id
                    ? 'bg-[#173812] text-white'
                    : 'text-[#324630] hover:bg-[#f4fbf3]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {cmsTab === 'sections' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Hero Section (Independent Save) */}
            <section className="flex flex-col space-y-3 rounded-[14px] border border-[#dfeee0] bg-white p-6">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[16px] font-semibold text-[#0d210b]">Hero Section</h3>
                <span className="text-[11px] font-medium text-[#4a5e48]">Saves independently</span>
              </div>
              <input
                type="text"
                value={draft.heroEyebrow}
                onChange={(e) => updateField('heroEyebrow', e.target.value)}
                placeholder="Eyebrow text"
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
              <input
                type="text"
                value={draft.heroTitle}
                onChange={(e) => updateField('heroTitle', e.target.value)}
                placeholder="Main hero headline"
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
              <textarea
                rows={3}
                value={draft.heroSubtitle}
                onChange={(e) => updateField('heroSubtitle', e.target.value)}
                placeholder="Hero subtitle"
                className="w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px] leading-[1.5]"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={draft.heroPrimaryCta}
                  onChange={(e) => updateField('heroPrimaryCta', e.target.value)}
                  placeholder="Primary button label"
                  className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                />
                <input
                  type="text"
                  value={draft.heroSecondaryCta}
                  onChange={(e) => updateField('heroSecondaryCta', e.target.value)}
                  placeholder="Secondary button label"
                  className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                />
              </div>
              <CloudinaryImageUploader
                label="Hero image"
                value={draft.heroImageUrl}
                onChange={(url) => updateField('heroImageUrl', url)}
                folder="nsangiza-hub/site"
              />
              <div className="mt-auto flex justify-end border-t border-[#ebf3ea] pt-3">
                {renderSectionSaveButton('hero', 'Hero Section', () =>
                  savePartialSection('hero', 'Hero Section', {
                    heroEyebrow: draft.heroEyebrow,
                    heroTitle: draft.heroTitle,
                    heroSubtitle: draft.heroSubtitle,
                    heroPrimaryCta: draft.heroPrimaryCta,
                    heroSecondaryCta: draft.heroSecondaryCta,
                    heroImageUrl: draft.heroImageUrl,
                  })
                )}
              </div>
            </section>

            {/* Two Pillars Section (Independent Save) */}
            <section className="flex flex-col space-y-3 rounded-[14px] border border-[#dfeee0] bg-white p-6">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[16px] font-semibold text-[#0d210b]">
                  Service Pillars Section
                </h3>
                <span className="text-[11px] font-medium text-[#4a5e48]">Saves independently</span>
              </div>
              <input
                type="text"
                value={draft.pillarTitle}
                onChange={(e) => updateField('pillarTitle', e.target.value)}
                placeholder="Section heading"
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
              <textarea
                rows={2}
                value={draft.pillarSubtitle}
                onChange={(e) => updateField('pillarSubtitle', e.target.value)}
                placeholder="Section subtitle"
                className="w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px] leading-[1.5]"
              />
              <input
                type="text"
                value={draft.mentalHealthTitle}
                onChange={(e) => updateField('mentalHealthTitle', e.target.value)}
                placeholder="Mental health pillar title"
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
              <textarea
                rows={3}
                value={draft.mentalHealthDescription}
                onChange={(e) => updateField('mentalHealthDescription', e.target.value)}
                placeholder="Mental health pillar description"
                className="w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px] leading-[1.5]"
              />
              <input
                type="text"
                value={draft.businessTitle}
                onChange={(e) => updateField('businessTitle', e.target.value)}
                placeholder="Business pillar title"
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
              <textarea
                rows={2}
                value={draft.businessDescription}
                onChange={(e) => updateField('businessDescription', e.target.value)}
                placeholder="Business pillar description"
                className="w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px] leading-[1.5]"
              />
              <div className="mt-auto flex justify-end border-t border-[#ebf3ea] pt-3">
                {renderSectionSaveButton('pillars', 'Service Pillars', () =>
                  savePartialSection('pillars', 'Service Pillars Section', {
                    pillarTitle: draft.pillarTitle,
                    pillarSubtitle: draft.pillarSubtitle,
                    mentalHealthTitle: draft.mentalHealthTitle,
                    mentalHealthDescription: draft.mentalHealthDescription,
                    businessTitle: draft.businessTitle,
                    businessDescription: draft.businessDescription,
                  })
                )}
              </div>
            </section>

            {/* Seminars Banner (Independent Save) */}
            <section className="flex flex-col space-y-3 rounded-[14px] border border-[#dfeee0] bg-white p-6">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[16px] font-semibold text-[#0d210b]">
                  Seminars Feature Banner
                </h3>
                <span className="text-[11px] font-medium text-[#4a5e48]">Saves independently</span>
              </div>
              <input
                type="text"
                value={draft.seminarsEyebrow}
                onChange={(e) => updateField('seminarsEyebrow', e.target.value)}
                placeholder="Banner eyebrow"
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
              <input
                type="text"
                value={draft.seminarsTitle}
                onChange={(e) => updateField('seminarsTitle', e.target.value)}
                placeholder="Banner headline"
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
              <CloudinaryImageUploader
                label="Seminars banner image"
                value={draft.seminarsImageUrl}
                onChange={(url) => updateField('seminarsImageUrl', url)}
                folder="nsangiza-hub/site"
              />
              <div className="mt-auto flex justify-end border-t border-[#ebf3ea] pt-3">
                {renderSectionSaveButton('seminars-banner', 'Seminars Banner', () =>
                  savePartialSection('seminars-banner', 'Seminars Feature Banner', {
                    seminarsEyebrow: draft.seminarsEyebrow,
                    seminarsTitle: draft.seminarsTitle,
                    seminarsImageUrl: draft.seminarsImageUrl,
                  })
                )}
              </div>
            </section>

            {/* Bottom CTA Section (Independent Save) */}
            <section className="flex flex-col space-y-3 rounded-[14px] border border-[#dfeee0] bg-white p-6">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[16px] font-semibold text-[#0d210b]">
                  Bottom Call-to-Action
                </h3>
                <span className="text-[11px] font-medium text-[#4a5e48]">Saves independently</span>
              </div>
              <input
                type="text"
                value={draft.ctaTitle}
                onChange={(e) => updateField('ctaTitle', e.target.value)}
                placeholder="Bottom CTA title"
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
              <textarea
                rows={2}
                value={draft.ctaSubtitle}
                onChange={(e) => updateField('ctaSubtitle', e.target.value)}
                placeholder="Bottom CTA description"
                className="w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px]"
              />
              <CloudinaryImageUploader
                label="Bottom CTA image"
                value={draft.ctaImageUrl}
                onChange={(url) => updateField('ctaImageUrl', url)}
                folder="nsangiza-hub/site"
              />
              <div className="mt-auto flex justify-end border-t border-[#ebf3ea] pt-3">
                {renderSectionSaveButton('cta', 'Bottom CTA', () =>
                  savePartialSection('cta', 'Bottom CTA Section', {
                    ctaTitle: draft.ctaTitle,
                    ctaSubtitle: draft.ctaSubtitle,
                    ctaImageUrl: draft.ctaImageUrl,
                  })
                )}
              </div>
            </section>

            {/* Educational Disclaimer (Independent Save) */}
            <section className="flex flex-col space-y-3 rounded-[14px] border border-[#dfeee0] bg-white p-6 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[16px] font-semibold text-[#0d210b]">
                  Educational Disclaimer
                </h3>
                <span className="text-[11px] font-medium text-[#4a5e48]">
                  Displayed beneath educational articles &amp; guides
                </span>
              </div>
              <textarea
                rows={2}
                value={draft.educationalDisclaimer}
                onChange={(e) => updateField('educationalDisclaimer', e.target.value)}
                placeholder="Educational disclaimer"
                className="w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px]"
              />
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ebf3ea] pt-3">
                <div className="flex items-center gap-2">
                  {onOpenStaffDirectory && (
                    <button
                      type="button"
                      onClick={() => setCmsTab('team')}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#cfe2ce] px-3 py-1.5 text-[12px] font-medium text-[#173812] hover:bg-[#f4fbf3]"
                    >
                      <Users className="h-3.5 w-3.5 text-[#5db14d]" aria-hidden="true" />
                      Edit Team Section separately
                    </button>
                  )}
                </div>
                {renderSectionSaveButton('disclaimer', 'Disclaimer', () =>
                  savePartialSection('disclaimer', 'Educational Disclaimer', {
                    educationalDisclaimer: draft.educationalDisclaimer,
                  })
                )}
              </div>
            </section>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#dfeee0] bg-white px-5 py-3.5">
            <p className="text-[12.5px] text-[#4a5e48]">
              Each section above saves on its own so you never have to overwrite unrelated edits.
            </p>
            <div className="flex items-center gap-2">
              {confirmReset ? (
                <>
                  <span className="text-[12.5px] font-medium text-[#173812]">
                    Restore default website copy?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetSiteContent();
                      setConfirmReset(false);
                    }}
                    className="cursor-pointer rounded-[6px] bg-rose-600 px-3 py-1.5 text-[12px] font-medium text-white"
                  >
                    Yes, Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="cursor-pointer rounded-[6px] border border-[#cfe2ce] px-3 py-1.5 text-[12px] text-[#4a5e48]"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#cfe2ce] px-3.5 py-2 text-[12.5px] font-medium text-[#324630] hover:bg-[#f4fbf3]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset All Defaults
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {cmsTab === 'team' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="flex flex-col space-y-4 rounded-[14px] border border-[#dfeee0] bg-white p-6 lg:col-span-6">
            <div>
              <h3 className="text-[17px] font-semibold text-[#0d210b]">
                Team Section Heading &amp; Copy
              </h3>
              <p className="mt-1 text-[12.5px] text-[#4a5e48]">
                Manage the public Team section headline independently from other Home page blocks.
              </p>
            </div>
            <label className="block">
              <span className="text-[12px] font-medium text-[#173812]">Team Section Heading</span>
              <input
                type="text"
                value={draft.teamHeading}
                onChange={(e) => updateField('teamHeading', e.target.value)}
                placeholder="e.g. Nsangiza Hub Team"
                className="mt-1 h-[40px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13.5px]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-medium text-[#173812]">Team Section Subtitle</span>
              <textarea
                rows={3}
                value={draft.teamSubtitle}
                onChange={(e) => updateField('teamSubtitle', e.target.value)}
                placeholder="Short introduction above the professional team cards"
                className="mt-1 w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px] leading-[1.5]"
              />
            </label>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[#ebf3ea] pt-4">
              {onOpenStaffDirectory ? (
                <button
                  type="button"
                  onClick={onOpenStaffDirectory}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#cfe2ce] px-3.5 py-2 text-[12.5px] font-medium text-[#173812] hover:bg-[#f4fbf3]"
                >
                  Manage Team Member Profiles
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : (
                <span />
              )}
              {renderSectionSaveButton('team', 'Team Section', () =>
                savePartialSection('team', 'Team Section', {
                  teamHeading: draft.teamHeading,
                  teamSubtitle: draft.teamSubtitle,
                })
              )}
            </div>
          </section>

          {/* Live Editorial Team Card Preview */}
          <section className="space-y-4 rounded-[14px] border border-[#dfeee0] bg-[#f9fdf8] p-6 lg:col-span-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#458f38]">
                Live Public Preview
              </p>
              <h4 className="mt-1 text-[22px] font-normal text-[#0d210b]">
                {draft.teamHeading || 'Nsangiza Hub Team'}
              </h4>
              <p className="mt-0.5 text-[13px] text-[#4a5e48]">
                {draft.teamSubtitle || 'Meet the dedicated professionals behind Nsangiza Hub.'}
              </p>
            </div>

            <article className="mx-auto max-w-[320px] overflow-hidden rounded-bl-[40px] border border-[#dfeee0] bg-white shadow-[0_12px_28px_rgba(13,33,11,0.08)]">
              <div className="relative aspect-[4/3] bg-gradient-to-br from-[#e8f8e8] via-[#d3efd0] to-[#bfe7bb]">
                <div className="flex h-full w-full items-center justify-center text-[32px] font-semibold tracking-tight text-[#173812]/80">
                  NH
                </div>
                <span className="absolute left-3.5 top-3.5 rounded-[5px] bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#173812] shadow-sm">
                  Operations &amp; Care
                </span>
              </div>
              <div className="p-5">
                <h5 className="text-[17px] font-semibold text-[#0d210b]">
                  Sample Team Member
                </h5>
                <p className="text-[13px] font-medium text-[#458f38]">
                  Lead Clinical Coordinator
                </p>
                <p className="mt-2.5 line-clamp-2 text-[12.5px] leading-[1.6] text-[#3a4f38]">
                  Guides verified onboarding, member care standards, and community workshops across Rwanda.
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#ebf3ea] pt-3">
                  <span className="rounded-[5px] bg-[#f4fbf3] px-2.5 py-1 text-[11px] font-medium text-[#173812]">
                    Email
                  </span>
                  <span className="rounded-[5px] bg-[#f4fbf3] px-2.5 py-1 text-[11px] font-medium text-[#173812]">
                    LinkedIn
                  </span>
                </div>
              </div>
            </article>
          </section>
        </div>
      )}

      {cmsTab === 'checkins' && (
        <AdminCheckInQuestionsPanel
          questions={checkInQuestions}
          onSaveQuestion={onSaveCheckInQuestion}
          onDeleteQuestion={onDeleteCheckInQuestion}
          onResetQuestions={onResetCheckInQuestions}
        />
      )}

      {cmsTab === 'contact' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="flex flex-col space-y-3 rounded-[14px] border border-[#dfeee0] bg-white p-6">
            <h3 className="text-[16px] font-semibold text-[#0d210b]">
              Official Contact &amp; Work Address
            </h3>
            <p className="text-[12.5px] text-[#4a5e48]">
              Shown across the website Footer, Privacy Policy, and Terms &amp; Conditions pages.
            </p>
            <label className="block">
              <span className="text-[12px] font-medium text-[#173812]">Official Email</span>
              <input
                type="email"
                value={draft.contactEmail}
                onChange={(e) => updateField('contactEmail', e.target.value)}
                placeholder="info@nsangizahub.rw"
                className="mt-1 h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-medium text-[#173812]">Phone Number</span>
              <input
                type="text"
                value={draft.contactPhone}
                onChange={(e) => updateField('contactPhone', e.target.value)}
                placeholder="+250 788 000 000"
                className="mt-1 h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-medium text-[#173812]">Work / Office Address</span>
              <textarea
                rows={2}
                value={draft.workAddress}
                onChange={(e) => updateField('workAddress', e.target.value)}
                placeholder="KG 7 Ave, Kacyiru, Gasabo District, Kigali, Rwanda"
                className="mt-1 w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-medium text-[#173812]">Working Hours</span>
              <input
                type="text"
                value={draft.workingHours}
                onChange={(e) => updateField('workingHours', e.target.value)}
                placeholder="Mon – Fri, 08:00 – 18:00 CAT"
                className="mt-1 h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
            </label>
            <div className="mt-auto flex justify-end border-t border-[#ebf3ea] pt-3">
              {renderSectionSaveButton('contact-info', 'Contact Info', () =>
                savePartialSection('contact-info', 'Official Contact Info', {
                  contactEmail: draft.contactEmail,
                  contactPhone: draft.contactPhone,
                  workAddress: draft.workAddress,
                  workingHours: draft.workingHours,
                })
              )}
            </div>
          </section>

          <section className="flex flex-col space-y-3 rounded-[14px] border border-[#dfeee0] bg-white p-6">
            <h3 className="text-[16px] font-semibold text-[#0d210b]">
              Social Media Profiles
            </h3>
            <p className="text-[12.5px] text-[#4a5e48]">
              Leave any field blank to hide that social icon from the public footer.
            </p>
            {(
              [
                ['socialLinkedin', 'LinkedIn URL', 'https://linkedin.com/company/nsangizahub'],
                ['socialX', 'X / Twitter URL', 'https://x.com/nsangizahub'],
                ['socialInstagram', 'Instagram URL', 'https://instagram.com/nsangizahub'],
                ['socialFacebook', 'Facebook URL', 'https://facebook.com/nsangizahub'],
                ['socialYoutube', 'YouTube URL', 'https://youtube.com/@nsangizahub'],
                ['socialTiktok', 'TikTok URL', 'https://tiktok.com/@nsangizahub'],
              ] as const
            ).map(([field, label, placeholder]) => (
              <label key={field} className="block">
                <span className="text-[12px] font-medium text-[#173812]">{label}</span>
                <input
                  type="url"
                  value={draft[field]}
                  onChange={(e) => updateField(field, e.target.value)}
                  placeholder={placeholder}
                  className="mt-1 h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                />
              </label>
            ))}
            <div className="mt-auto flex justify-end border-t border-[#ebf3ea] pt-3">
              {renderSectionSaveButton('social-links', 'Social Links', () =>
                savePartialSection('social-links', 'Social Media Links', {
                  socialLinkedin: draft.socialLinkedin,
                  socialX: draft.socialX,
                  socialInstagram: draft.socialInstagram,
                  socialFacebook: draft.socialFacebook,
                  socialYoutube: draft.socialYoutube,
                  socialTiktok: draft.socialTiktok,
                })
              )}
            </div>
          </section>

          <section className="space-y-3 rounded-[14px] border border-[#dfeee0] bg-white p-6 lg:col-span-2">
            <h3 className="text-[16px] font-semibold text-[#0d210b]">
              Legal Pages Summary &amp; Effective Date
            </h3>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <label className="block">
                <span className="text-[12px] font-medium text-[#173812]">Last Updated Date</span>
                <input
                  type="text"
                  value={draft.legalLastUpdated}
                  onChange={(e) => updateField('legalLastUpdated', e.target.value)}
                  placeholder="December 23, 2026"
                  className="mt-1 h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                />
              </label>
              <label className="block lg:col-span-2">
                <span className="text-[12px] font-medium text-[#173812]">
                  Privacy Policy Introduction
                </span>
                <textarea
                  rows={3}
                  value={draft.privacyIntro}
                  onChange={(e) => updateField('privacyIntro', e.target.value)}
                  className="mt-1 w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px] leading-[1.5]"
                />
              </label>
            </div>
            <label className="block">
              <span className="text-[12px] font-medium text-[#173812]">
                Terms &amp; Conditions Introduction
              </span>
              <textarea
                rows={3}
                value={draft.termsIntro}
                onChange={(e) => updateField('termsIntro', e.target.value)}
                className="mt-1 w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px] leading-[1.5]"
              />
            </label>
            <div className="flex justify-end border-t border-[#ebf3ea] pt-3">
              {renderSectionSaveButton('legal-summary', 'Legal Summary', () =>
                savePartialSection('legal-summary', 'Legal Pages Summary', {
                  legalLastUpdated: draft.legalLastUpdated,
                  privacyIntro: draft.privacyIntro,
                  termsIntro: draft.termsIntro,
                })
              )}
            </div>
          </section>
        </div>
      )}

      {cmsTab === 'pages' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="flex flex-col space-y-3 rounded-[14px] border border-[#dfeee0] bg-white p-6">
            <h3 className="text-[16px] font-semibold text-[#0d210b]">
              About Page Content
            </h3>
            <label className="block">
              <span className="text-[12px] font-medium text-[#173812]">Hero Title</span>
              <input
                type="text"
                value={draft.aboutTitle}
                onChange={(e) => updateField('aboutTitle', e.target.value)}
                className="mt-1 h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-medium text-[#173812]">Hero Subtitle</span>
              <textarea
                rows={2}
                value={draft.aboutSubtitle}
                onChange={(e) => updateField('aboutSubtitle', e.target.value)}
                className="mt-1 w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-medium text-[#173812]">Section Heading</span>
              <input
                type="text"
                value={draft.aboutHeading}
                onChange={(e) => updateField('aboutHeading', e.target.value)}
                className="mt-1 h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-medium text-[#173812]">Main Body</span>
              <textarea
                rows={4}
                value={draft.aboutBody}
                onChange={(e) => updateField('aboutBody', e.target.value)}
                className="mt-1 w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-medium text-[#173812]">
                Key Commitments (one per line)
              </span>
              <textarea
                rows={4}
                value={aboutHighlightsText}
                onChange={(e) => setAboutHighlightsText(e.target.value)}
                className="mt-1 w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px]"
              />
            </label>
            <div className="mt-auto flex justify-end border-t border-[#ebf3ea] pt-3">
              {renderSectionSaveButton('about-page', 'About Page', () => {
                const highlights = aboutHighlightsText
                  .split('\n')
                  .map((l) => l.trim())
                  .filter(Boolean);
                savePartialSection('about-page', 'About Page', {
                  aboutTitle: draft.aboutTitle,
                  aboutSubtitle: draft.aboutSubtitle,
                  aboutHeading: draft.aboutHeading,
                  aboutBody: draft.aboutBody,
                  aboutHighlights: highlights,
                });
              })}
            </div>
          </section>

          <section className="flex flex-col space-y-3 rounded-[14px] border border-[#dfeee0] bg-white p-6">
            <h3 className="text-[16px] font-semibold text-[#0d210b]">
              Services Page Header
            </h3>
            <label className="block">
              <span className="text-[12px] font-medium text-[#173812]">Services Hero Title</span>
              <input
                type="text"
                value={draft.servicesTitle}
                onChange={(e) => updateField('servicesTitle', e.target.value)}
                className="mt-1 h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-medium text-[#173812]">Services Subtitle</span>
              <textarea
                rows={3}
                value={draft.servicesSubtitle}
                onChange={(e) => updateField('servicesSubtitle', e.target.value)}
                className="mt-1 w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px]"
              />
            </label>
            <div className="rounded-[10px] border border-[#dcebdd] bg-[#f4fbf3] p-4 text-[12.5px] leading-[1.55] text-[#3a4f38]">
              Service pillars and descriptions are managed independently under the <strong>Home</strong> tab and sync across both Home and Services pages automatically.
            </div>
            <div className="mt-auto flex justify-end border-t border-[#ebf3ea] pt-3">
              {renderSectionSaveButton('services-page', 'Services Header', () =>
                savePartialSection('services-page', 'Services Page Header', {
                  servicesTitle: draft.servicesTitle,
                  servicesSubtitle: draft.servicesSubtitle,
                })
              )}
            </div>
          </section>
        </div>
      )}

      {cmsTab === 'emergency' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <form
            onSubmit={handleEmergencySubmit}
            className="space-y-3 rounded-[14px] border border-[#dfeee0] bg-white p-6 xl:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-semibold text-[#0d210b]">
                {editingEmergencyId ? 'Edit Helpline' : 'Add Emergency Line'}
              </h3>
              {editingEmergencyId && (
                <button
                  type="button"
                  onClick={resetEmergencyForm}
                  className="inline-flex cursor-pointer items-center gap-1 text-[12px] text-[#4a5e48]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Cancel
                </button>
              )}
            </div>
            <input
              type="text"
              value={emLabel}
              onChange={(e) => setEmLabel(e.target.value)}
              placeholder="Service name (e.g. RBC Mental Health Hotline)"
              className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
            />
            <input
              type="text"
              value={emNumber}
              onChange={(e) => setEmNumber(e.target.value)}
              placeholder="Phone / short code (e.g. 114)"
              className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
            />
            <textarea
              rows={3}
              value={emDetail}
              onChange={(e) => setEmDetail(e.target.value)}
              placeholder="When to call this line"
              className="w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px]"
            />
            <button
              type="submit"
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[6px] bg-[#173812] py-2.5 text-[13px] font-medium text-white hover:bg-[#102a0c]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {editingEmergencyId ? 'Update Helpline' : 'Add Helpline'}
            </button>
          </form>

          <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6 xl:col-span-7">
            <h3 className="text-[16px] font-semibold text-[#0d210b]">
              Emergency &amp; Crisis Lines ({emergencyContacts.length})
            </h3>
            <p className="mt-1 text-[12.5px] text-[#4a5e48]">
              Updates live in the Emergency modal, About page, and Legal pages.
            </p>
            <div className="mt-4 divide-y divide-[#ebf3ea]">
              {emergencyContacts.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold text-[#0d210b]">
                      {c.label}{' '}
                      <span className="ml-1.5 rounded-[5px] bg-[#e8f8e8] px-2 py-0.5 text-[12px] font-bold tabular-nums text-[#173812]">
                        {c.number}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[#4a5e48]">{c.detail}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEmergencyId(c.id);
                        setEmLabel(c.label);
                        setEmNumber(c.number);
                        setEmDetail(c.detail);
                      }}
                      aria-label={`Edit ${c.label}`}
                      className="cursor-pointer rounded-[6px] border border-[#cfe2ce] p-1.5 text-[#173812] hover:bg-[#e8f8e8]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEmergencyContact(c.id)}
                      aria-label={`Delete ${c.label}`}
                      className="cursor-pointer rounded-[6px] p-1.5 text-[#7a8f78] hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {cmsTab === 'legal' && (
        <div className="space-y-4">
          <div className="inline-flex rounded-[8px] border border-[#dcebdd] bg-white p-1">
            <button
              type="button"
              onClick={() => {
                setLegalDocType('privacy');
                resetLegalForm();
              }}
              className={`cursor-pointer rounded-[6px] px-4 py-1.5 text-[12.5px] font-semibold ${
                legalDocType === 'privacy'
                  ? 'bg-[#173812] text-white'
                  : 'text-[#324630] hover:bg-[#f4fbf3]'
              }`}
            >
              Privacy Policy ({privacySections.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setLegalDocType('terms');
                resetLegalForm();
              }}
              className={`cursor-pointer rounded-[6px] px-4 py-1.5 text-[12.5px] font-semibold ${
                legalDocType === 'terms'
                  ? 'bg-[#173812] text-white'
                  : 'text-[#324630] hover:bg-[#f4fbf3]'
              }`}
            >
              Terms &amp; Conditions ({termsSections.length})
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <form
              onSubmit={handleLegalSubmit}
              className="space-y-3 rounded-[14px] border border-[#dfeee0] bg-white p-6 xl:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-semibold text-[#0d210b]">
                  {editingLegalId ? 'Edit Policy Section' : 'Add Policy Section'}
                </h3>
                {editingLegalId && (
                  <button
                    type="button"
                    onClick={resetLegalForm}
                    className="inline-flex cursor-pointer items-center gap-1 text-[12px] text-[#4a5e48]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Cancel
                  </button>
                )}
              </div>
              <input
                type="text"
                value={legalTitle}
                onChange={(e) => setLegalTitle(e.target.value)}
                placeholder="Section title (e.g. 9. Additional Safeguards)"
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
              <label className="block">
                <span className="text-[12px] font-medium text-[#173812]">
                  Paragraphs (one per line)
                </span>
                <textarea
                  rows={4}
                  value={legalParagraphs}
                  onChange={(e) => setLegalParagraphs(e.target.value)}
                  className="mt-1 w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px]"
                />
              </label>
              <label className="block">
                <span className="text-[12px] font-medium text-[#173812]">
                  Bullet items (optional, one per line)
                </span>
                <textarea
                  rows={4}
                  value={legalItems}
                  onChange={(e) => setLegalItems(e.target.value)}
                  className="mt-1 w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px]"
                />
              </label>
              <button
                type="submit"
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[6px] bg-[#173812] py-2.5 text-[13px] font-medium text-white hover:bg-[#102a0c]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {editingLegalId ? 'Update Section' : 'Add Section'}
              </button>
            </form>

            <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6 xl:col-span-7">
              <h3 className="text-[16px] font-semibold text-[#0d210b]">
                {legalDocType === 'privacy' ? 'Privacy Policy Sections' : 'Terms & Conditions Sections'}
              </h3>
              <div className="mt-4 divide-y divide-[#ebf3ea]">
                {(legalDocType === 'privacy' ? privacySections : termsSections).map((sec) => (
                  <div key={sec.id} className="flex items-start justify-between gap-3 py-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-semibold text-[#0d210b]">{sec.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-[12px] text-[#4a5e48]">
                        {sec.paragraphs?.[0] ?? sec.items?.[0] ?? 'No content'}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingLegalId(sec.id);
                          setLegalTitle(sec.title);
                          setLegalParagraphs((sec.paragraphs ?? []).join('\n'));
                          setLegalItems((sec.items ?? []).join('\n'));
                        }}
                        aria-label={`Edit ${sec.title}`}
                        className="cursor-pointer rounded-[6px] border border-[#cfe2ce] p-1.5 text-[#173812] hover:bg-[#e8f8e8]"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteLegalSection(legalDocType, sec.id)}
                        aria-label={`Delete ${sec.title}`}
                        className="cursor-pointer rounded-[6px] p-1.5 text-[#7a8f78] hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {cmsTab === 'articles' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <form
            onSubmit={handleArticleSubmit}
            className="space-y-3 rounded-[14px] border border-[#dfeee0] bg-white p-6 xl:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-semibold text-[#0d210b]">
                {editingResId ? 'Edit Article' : 'Publish New Article'}
              </h3>
              {editingResId && (
                <button
                  type="button"
                  onClick={resetArticleForm}
                  className="inline-flex cursor-pointer items-center gap-1 text-[12px] text-[#4a5e48]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Cancel
                </button>
              )}
            </div>
            <input
              type="text"
              value={resTitle}
              onChange={(e) => setResTitle(e.target.value)}
              placeholder="Article title"
              className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={resCategory}
                onChange={(e) => setResCategory(e.target.value as ServiceCategory)}
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-2.5 text-[13px]"
              >
                <option value="MENTAL_HEALTH">Mental Health</option>
                <option value="BUSINESS_ADVISORY">Business Advisory</option>
              </select>
              <select
                value={resLang}
                onChange={(e) => setResLang(e.target.value as LanguageCode)}
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-2.5 text-[13px]"
              >
                <option value="en">English</option>
                <option value="rw">Kinyarwanda</option>
                <option value="fr">Français</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={resTopic}
                onChange={(e) => setResTopic(e.target.value)}
                placeholder="Topic"
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
              <input
                type="text"
                value={resReadTime}
                onChange={(e) => setResReadTime(e.target.value)}
                placeholder="5 min read"
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
            </div>
            <textarea
              rows={2}
              value={resExcerpt}
              onChange={(e) => setResExcerpt(e.target.value)}
              placeholder="Short summary shown on cards"
              className="w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px]"
            />
            <textarea
              rows={4}
              value={resContent}
              onChange={(e) => setResContent(e.target.value)}
              placeholder="Full educational article body"
              className="w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px]"
            />
            <CloudinaryImageUploader
              label="Cover image"
              value={resImageUrl}
              onChange={setResImageUrl}
              folder="nsangiza-hub/articles"
            />
            <button
              type="submit"
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[6px] bg-[#173812] py-2.5 text-[13px] font-medium text-white hover:bg-[#102a0c]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {editingResId ? 'Update Article' : 'Publish Article'}
            </button>
          </form>

          <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6 xl:col-span-7">
            <h3 className="text-[16px] font-semibold text-[#0d210b]">
              Published Articles ({resources.length})
            </h3>
            <div className="mt-4 divide-y divide-[#ebf3ea]">
              {resources.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={optimizeCloudinaryUrl(item.imageUrl, 240)}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="h-12 w-16 shrink-0 rounded-[6px] object-cover bg-[#e8f8e8]"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-[#0d210b]">
                        {item.title}
                      </p>
                      <p className="text-[12px] text-[#4a5e48]">
                        {item.topic} · {item.language.toUpperCase()} · {item.readTime}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => editArticle(item)}
                      aria-label={`Edit ${item.title}`}
                      className="cursor-pointer rounded-[6px] border border-[#cfe2ce] p-1.5 text-[#173812] hover:bg-[#e8f8e8]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteResource(item.id)}
                      aria-label={`Delete ${item.title}`}
                      className="cursor-pointer rounded-[6px] p-1.5 text-[#7a8f78] hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {cmsTab === 'books' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <form
            onSubmit={handleBookSubmit}
            className="space-y-3 rounded-[14px] border border-[#dfeee0] bg-white p-6 xl:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-semibold text-[#0d210b]">
                {editingBookId ? 'Edit Book' : 'Add New Book'}
              </h3>
              {editingBookId && (
                <button
                  type="button"
                  onClick={resetBookForm}
                  className="inline-flex cursor-pointer items-center gap-1 text-[12px] text-[#4a5e48]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Cancel
                </button>
              )}
            </div>
            <input
              type="text"
              value={bookTitle}
              onChange={(e) => setBookTitle(e.target.value)}
              placeholder="Book title"
              className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
            />
            <input
              type="text"
              value={bookAuthor}
              onChange={(e) => setBookAuthor(e.target.value)}
              placeholder="Author / Series"
              className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={bookCategory}
                onChange={(e) => setBookCategory(e.target.value as ServiceCategory)}
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-2.5 text-[13px]"
              >
                <option value="MENTAL_HEALTH">Mental Health</option>
                <option value="BUSINESS_ADVISORY">Business Advisory</option>
              </select>
              <select
                value={bookLang}
                onChange={(e) => setBookLang(e.target.value as LanguageCode)}
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-2.5 text-[13px]"
              >
                <option value="en">English</option>
                <option value="rw">Kinyarwanda</option>
                <option value="fr">Français</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min={1}
                value={bookPages}
                onChange={(e) => setBookPages(e.target.value)}
                placeholder="Pages"
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
              <input
                type="number"
                min={0}
                value={bookPrice}
                onChange={(e) => setBookPrice(e.target.value)}
                placeholder="Price (RWF)"
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
            </div>
            <textarea
              rows={3}
              value={bookSummary}
              onChange={(e) => setBookSummary(e.target.value)}
              placeholder="Book summary"
              className="w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px]"
            />
            <CloudinaryImageUploader
              label="Book cover image"
              value={bookImageUrl}
              onChange={setBookImageUrl}
              folder="nsangiza-hub/books"
            />
            <button
              type="submit"
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[6px] bg-[#173812] py-2.5 text-[13px] font-medium text-white hover:bg-[#102a0c]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {editingBookId ? 'Update Book' : 'Add Book'}
            </button>
          </form>

          <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6 xl:col-span-7">
            <h3 className="text-[16px] font-semibold text-[#0d210b]">
              Books Catalog ({books.length})
            </h3>
            <div className="mt-4 divide-y divide-[#ebf3ea]">
              {books.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={optimizeCloudinaryUrl(item.imageUrl, 240)}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="h-14 w-12 shrink-0 rounded-[6px] object-cover bg-[#e8f8e8]"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-[#0d210b]">
                        {item.title}
                      </p>
                      <p className="text-[12px] text-[#4a5e48]">
                        {item.author} · {item.pages}p · {item.priceRwf.toLocaleString()} RWF
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => editBook(item)}
                      aria-label={`Edit ${item.title}`}
                      className="cursor-pointer rounded-[6px] border border-[#cfe2ce] p-1.5 text-[#173812] hover:bg-[#e8f8e8]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBook(item.id)}
                      aria-label={`Delete ${item.title}`}
                      className="cursor-pointer rounded-[6px] p-1.5 text-[#7a8f78] hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
