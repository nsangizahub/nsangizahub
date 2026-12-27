import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Loader2,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
  Trash2,
  Video,
} from 'lucide-react';
import {
  CONSULTATION_LABELS,
  LANGUAGE_LABELS,
  type ConsultationType,
  type CredentialDocument,
  type LanguageCode,
  type ProfessionalProfile,
  type ServiceCategory,
} from '../../../models/nsangizaModels';
import {
  DEFAULT_RWANDA_DISTRICT,
  RWANDA_DISTRICTS_BY_PROVINCE,
} from '../../../models/rwandaLocations';
import {
  evaluateProfessionalEligibility,
  verificationLabel,
} from '../../../viewmodels/filters';
import { apiClient, isBackendConfigured } from '../../../services/apiClient';
import { uploadCredentialDocument } from '../../../services/documentUploads';
import { CloudinaryImageUploader } from '../CloudinaryImageUploader';

interface OnboardingDraftDoc {
  id: string;
  category: ServiceCategory;
  docType: string;
  fileName: string;
  fileUrl?: string;
  fileSizeKb?: number;
  uploadedAt: string;
  notes: string;
}

const STEPS = [
  { id: 1, label: 'Identity' },
  { id: 2, label: 'Categories' },
  { id: 3, label: 'Credentials' },
  { id: 4, label: 'Formats & Fees' },
  { id: 5, label: 'Review & Submit' },
];

export function ProfessionalOnboardingWizard({
  profile,
  onSubmitOnboarding,
}: {
  profile: ProfessionalProfile | undefined;
  onSubmitOnboarding: (patch: Partial<ProfessionalProfile>) => void;
}) {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [documentUploading, setDocumentUploading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const [title, setTitle] = useState(profile?.title ?? '');
  const [providerType, setProviderType] = useState(
    profile?.providerType ?? 'Counselling Psychologist'
  );
  const [imageUrl, setImageUrl] = useState(profile?.imageUrl ?? '');
  const [city, setCity] = useState(profile?.city ?? DEFAULT_RWANDA_DISTRICT);
  const [yearsExperience, setYearsExperience] = useState(
    String(profile?.yearsExperience ?? 3)
  );
  const [biography, setBiography] = useState(profile?.biography ?? '');

  const [categories, setCategories] = useState<ServiceCategory[]>(
    profile?.categories ?? ['MENTAL_HEALTH']
  );
  const [languages, setLanguages] = useState<LanguageCode[]>(
    profile?.languages ?? ['en', 'rw']
  );
  const [specialisationsText, setSpecialisationsText] = useState(
    (profile?.specialisations ?? []).join(', ')
  );

  const [qualifications, setQualifications] = useState(profile?.qualifications ?? '');
  const [licenseNumber, setLicenseNumber] = useState(profile?.licenseNumber ?? '');
  const [docs, setDocs] = useState<OnboardingDraftDoc[]>(
    (profile?.credentialDocs ?? []).map((d) => ({
      id: d.id,
      category: d.category,
      docType: d.docType,
      fileName: d.fileName,
      fileUrl: d.fileUrl,
      fileSizeKb: d.fileSizeKb,
      uploadedAt: d.uploadedAt || new Date().toISOString(),
      notes: d.notes ?? '',
    }))
  );
  const [newDocCat, setNewDocCat] = useState<ServiceCategory>(
    profile?.categories?.[0] ?? 'MENTAL_HEALTH'
  );
  const [newDocType, setNewDocType] = useState('Degree / Qualification Certificate');
  const [newDocNote, setNewDocNote] = useState('');

  const [consultationTypes, setConsultationTypes] = useState<ConsultationType[]>(
    profile?.consultationTypes ?? ['CHAT', 'AUDIO', 'VIDEO']
  );
  const [priceRwf, setPriceRwf] = useState(String(profile?.priceRwf ?? 25000));
  const [slotsText, setSlotsText] = useState(
    (profile?.availabilitySlots ?? ['09:00', '11:00', '14:30']).join(', ')
  );

  const liveDraftEligibility = evaluateProfessionalEligibility({
    id: profile?.id ?? 'draft',
    name: profile?.name ?? 'Professional',
    title,
    providerType,
    categories,
    specialisations: specialisationsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    city,
    languages,
    consultationTypes,
    priceRwf: Math.max(0, Number(priceRwf) || 0),
    yearsExperience: Math.max(0, Number(yearsExperience) || 0),
    qualifications,
    licenseNumber,
    biography,
    availabilitySlots: slotsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    mentalHealthVerification: profile?.mentalHealthVerification ?? 'PENDING_REVIEW',
    businessAssessmentStatus: profile?.businessAssessmentStatus ?? 'NOT_SUBMITTED',
    credentialDocs: docs.map((d) => ({
      id: d.id,
      category: d.category,
      docType: d.docType,
      fileName: d.fileName,
      fileUrl: d.fileUrl,
      fileSizeKb: d.fileSizeKb,
      uploadedAt: d.uploadedAt,
      notes: d.notes || undefined,
    })),
    imageUrl,
    isDemoPreview: Boolean(profile?.isDemoPreview),
  });

  const toggleCategory = (cat: ServiceCategory) => {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const toggleLanguage = (lang: LanguageCode) => {
    setLanguages((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]
    );
  };

  const toggleType = (ct: ConsultationType) => {
    setConsultationTypes((prev) =>
      prev.includes(ct) ? prev.filter((t) => t !== ct) : [...prev, ct]
    );
  };

  const handleSelectDocFile = async (file: File) => {
    const category = newDocCat;
    const docType = newDocType;
    const notes = newDocNote.trim();
    setDocError(null);
    setError(null);
    setDocumentUploading(true);
    try {
      const uploaded = await uploadCredentialDocument(file);
      setDocs((prev) => [
        ...prev,
        {
          id: `doc-${Date.now()}`,
          category,
          docType,
          fileName: uploaded.fileName,
          fileUrl: uploaded.url,
          fileSizeKb: uploaded.sizeKb,
          uploadedAt: new Date().toISOString(),
          notes,
        },
      ]);
      setNewDocNote('');
    } catch (err) {
      setDocError(
        err instanceof Error ? err.message : 'Unable to upload this credential document.'
      );
    } finally {
      setDocumentUploading(false);
    }
  };

  const validateStep = (targetStep: number): string | null => {
    if (targetStep === 1) {
      if (title.trim().length < 2) return 'Enter your professional title.';
      if (biography.trim().length < 25)
        return 'Write a brief professional biography (at least 25 characters).';
    }
    if (targetStep === 2) {
      if (categories.length === 0)
        return 'Select at least one service category to review.';
      if (languages.length === 0) return 'Select at least one spoken language.';
    }
    if (targetStep === 3) {
      if (qualifications.trim().length < 4)
        return 'Enter your qualifications / degrees.';
      if (licenseNumber.trim().length < 3)
        return 'Enter your license or registration reference number for eligibility verification.';
      if (docs.some((d) => !d.fileUrl)) {
        return 'Re-upload or remove credential documents that do not have an uploaded file.';
      }
      for (const cat of categories) {
        if (!docs.some((d) => d.category === cat && d.fileUrl)) {
          return `Upload at least one credential document for ${
            cat === 'MENTAL_HEALTH' ? 'Mental Health' : 'Business Advisory'
          }.`;
        }
      }
    }
    if (targetStep === 4) {
      if (consultationTypes.length === 0)
        return 'Select at least one consultation format.';
      if (Number(priceRwf) < 0 || Number.isNaN(Number(priceRwf)))
        return 'Enter a valid fee in RWF.';
    }
    return null;
  };

  const goNext = () => {
    if (documentUploading) {
      setError('Wait for the credential document upload to finish.');
      return;
    }
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep((s) => Math.min(5, s + 1));
  };

  const handleSubmit = async () => {
    if (documentUploading) {
      setError('Wait for the credential document upload to finish.');
      return;
    }
    for (let s = 1; s <= 4; s += 1) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setError(err);
        return;
      }
    }

    const parsedSlots = slotsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedSpecs = specialisationsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const credentialDocs: CredentialDocument[] = docs.map((d) => ({
      id: d.id,
      category: d.category,
      docType: d.docType,
      fileName: d.fileName,
      fileUrl: d.fileUrl ?? '',
      fileSizeKb: d.fileSizeKb,
      uploadedAt: d.uploadedAt,
      notes: d.notes || undefined,
    }));

    setSubmitting(true);
    setError(null);
    try {
      if (isBackendConfigured()) {
        await apiClient.submitOnboarding({
          title: title.trim(),
          providerType: providerType.trim(),
          categories,
          specialisations: parsedSpecs,
          city: city.trim(),
          languages,
          consultationTypes,
          priceRwf: Math.max(0, Number(priceRwf)),
          yearsExperience: Math.max(0, Number(yearsExperience) || 0),
          qualifications: qualifications.trim(),
          licenseNumber: licenseNumber.trim(),
          biography: biography.trim(),
          availabilitySlots: parsedSlots,
          credentialDocs: credentialDocs.map((d) => ({
            id: d.id,
            category: d.category,
            docType: d.docType,
            fileName: d.fileName,
            fileUrl: d.fileUrl ?? '',
            fileSizeKb: d.fileSizeKb,
            uploadedAt: d.uploadedAt,
            notes: d.notes ?? '',
          })),
          imageUrl: imageUrl.trim() || undefined,
        });
      }

      onSubmitOnboarding({
        title: title.trim(),
        providerType: providerType.trim(),
        imageUrl: imageUrl.trim() || profile?.imageUrl || '',
        categories,
        specialisations: parsedSpecs,
        city: city.trim(),
        languages,
        consultationTypes,
        priceRwf: Math.max(0, Number(priceRwf)),
        yearsExperience: Math.max(0, Number(yearsExperience) || 0),
        qualifications: qualifications.trim(),
        licenseNumber: licenseNumber.trim() || undefined,
        biography: biography.trim(),
        availabilitySlots: parsedSlots,
        credentialDocs,
        onboardingSubmittedAt: new Date().toLocaleString('en-GB'),
        mentalHealthVerification: categories.includes('MENTAL_HEALTH')
          ? 'PENDING_REVIEW'
          : 'NOT_SUBMITTED',
        businessAssessmentStatus: categories.includes('BUSINESS_ADVISORY')
          ? 'PENDING_REVIEW'
          : 'NOT_SUBMITTED',
      });

      setSubmittedNotice(
        'Onboarding dossier submitted. Your profile remains pending until an administrator checks every attached document and approves each category separately.'
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to submit onboarding details.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-[12px] border border-[#dcebdd] bg-white p-6">
        <div>
          <h2 className="text-[20px] font-semibold text-[#0d210b]">
            Professional Verification Onboarding
          </h2>
          <p className="mt-1 text-[13.5px] text-[#4a5e48]">
            Mental-health credentials and business-advisor assessments are reviewed
            separately before your profile appears as verified.
          </p>
        </div>
        {profile && (
          <div className="flex flex-wrap gap-2 text-[12px] font-medium">
            {profile.categories.includes('MENTAL_HEALTH') && (
              <span className="rounded-[6px] bg-[#f4fbf3] px-3 py-1.5 text-[#173812]">
                {verificationLabel('MENTAL_HEALTH', profile.mentalHealthVerification)}
              </span>
            )}
            {profile.categories.includes('BUSINESS_ADVISORY') && (
              <span className="rounded-[6px] bg-[#f4fbf3] px-3 py-1.5 text-[#173812]">
                {verificationLabel('BUSINESS_ADVISORY', profile.businessAssessmentStatus)}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Eligibility Completeness Progress */}
      <div
        className={`rounded-[10px] border p-4 text-[13px] ${
          liveDraftEligibility.isComplete
            ? 'border-[#b9e0b5] bg-[#f4fbf3] text-[#173812]'
            : 'border-amber-200 bg-amber-50/85 text-amber-950'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 font-semibold">
            {liveDraftEligibility.isComplete ? (
              <CheckCircle2 className="h-4.5 w-4.5 text-[#458f38]" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4.5 w-4.5 text-amber-600" aria-hidden="true" />
            )}
            Eligibility Profile Completeness: {liveDraftEligibility.percent}% (
            {liveDraftEligibility.completedCount}/{liveDraftEligibility.totalCount})
          </p>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/10">
          <div
            className={`h-full transition-all duration-300 ${
              liveDraftEligibility.isComplete ? 'bg-[#5db14d]' : 'bg-amber-500'
            }`}
            style={{ width: `${liveDraftEligibility.percent}%` }}
          />
        </div>
        {!liveDraftEligibility.isComplete && (
          <p className="mt-2 text-[12px]">
            Please complete these items to qualify for administrator review:{' '}
            <strong>{liveDraftEligibility.missingItems.join(', ')}</strong>
          </p>
        )}
      </div>

      {/* Step Indicator */}
      <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-[#dcebdd] bg-white p-3">
        {STEPS.map((s) => {
          const active = s.id === step;
          const done = s.id < step;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`flex cursor-pointer items-center gap-2 rounded-[6px] px-3.5 py-2 text-[13px] font-medium transition-colors ${
                active
                  ? 'bg-[#173812] text-white'
                  : done
                    ? 'bg-[#e8f8e8] text-[#173812]'
                    : 'text-[#4a5e48] hover:bg-[#f4fbf3]'
              }`}
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[11.5px]">
                {done ? '✓' : s.id}
              </span>
              {s.label}
            </button>
          );
        })}
      </div>

      {submittedNotice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-[8px] border border-[#b9deb6] bg-[#e8f8e8] p-4 text-[13.5px] text-[#173812]"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#5db14d]" aria-hidden="true" />
          <span>{submittedNotice}</span>
        </div>
      )}

      <div className="rounded-[12px] border border-[#dcebdd] bg-white p-6">
        {step === 1 && (
          <div className="space-y-4">
            <h3 className="text-[17px] font-semibold text-[#0d210b]">
              1. Professional identity, photo &amp; biography
            </h3>
            <CloudinaryImageUploader
              label="Professional portrait photo"
              value={imageUrl}
              onChange={setImageUrl}
              folder="nsangiza-hub/professionals"
              maxWidth={720}
              compact
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[13px] font-medium text-[#173812]">
                  Professional title
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Counselling Psychologist"
                  className="mt-1.5 h-[42px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#173812]">
                  Provider role type
                </label>
                <input
                  value={providerType}
                  onChange={(e) => setProviderType(e.target.value)}
                  placeholder="e.g. Clinical Psychologist / Business Advisor"
                  className="mt-1.5 h-[42px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#173812]">
                  Primary district
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1.5 h-[42px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-3 text-[13.5px]"
                >
                  {RWANDA_DISTRICTS_BY_PROVINCE.map((group) => (
                    <optgroup key={group.province} label={group.province}>
                      {group.districts.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#173812]">
                  Years of experience
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={yearsExperience}
                  onChange={(e) => setYearsExperience(e.target.value)}
                  className="mt-1.5 h-[42px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13.5px]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[13px] font-medium text-[#173812]">
                Biography (displayed publicly after approval)
              </label>
              <textarea
                rows={4}
                value={biography}
                onChange={(e) => setBiography(e.target.value)}
                placeholder="Describe your training, approach, and who you support."
                className="mt-1.5 w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13.5px]"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h3 className="text-[17px] font-semibold text-[#0d210b]">
              2. Service categories &amp; languages
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(
                [
                  {
                    id: 'MENTAL_HEALTH' as const,
                    label: 'Psychological Support & Mental Health',
                    desc: 'Requires mental-health credential verification.',
                  },
                  {
                    id: 'BUSINESS_ADVISORY' as const,
                    label: 'Business Counselling & Development',
                    desc: 'Assessed separately for startup, finance, or growth advisory.',
                  },
                ]
              ).map((cat) => {
                const checked = categories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`cursor-pointer rounded-[8px] border p-4 text-left transition-colors ${
                      checked
                        ? 'border-[#5db14d] bg-[#e8f8e8] text-[#173812]'
                        : 'border-[#dcebdd] bg-white text-[#4a5e48]'
                    }`}
                  >
                    <p className="font-semibold">{cat.label}</p>
                    <p className="mt-1 text-[12.5px] opacity-85">{cat.desc}</p>
                  </button>
                );
              })}
            </div>

            <div>
              <span className="block text-[13px] font-medium text-[#173812]">
                Consultation languages
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {(['en', 'rw', 'fr'] as LanguageCode[]).map((lang) => {
                  const selected = languages.includes(lang);
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => toggleLanguage(lang)}
                      className={`cursor-pointer rounded-[6px] border px-4 py-2 text-[13px] font-medium ${
                        selected
                          ? 'border-[#173812] bg-[#173812] text-white'
                          : 'border-[#cfe2ce] text-[#173812]'
                      }`}
                    >
                      {LANGUAGE_LABELS[lang]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#173812]">
                Specialisations (comma separated)
              </label>
              <input
                value={specialisationsText}
                onChange={(e) => setSpecialisationsText(e.target.value)}
                placeholder="Anxiety & Stress, Trauma Recovery, Startup Feasibility"
                className="mt-1.5 h-[42px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13.5px]"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h3 className="text-[17px] font-semibold text-[#0d210b]">
              3. Qualifications &amp; verification documents
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[13px] font-medium text-[#173812]">
                  Academic qualifications
                </label>
                <input
                  value={qualifications}
                  onChange={(e) => setQualifications(e.target.value)}
                  placeholder="e.g. MSc Clinical Psychology, University of Rwanda"
                  className="mt-1.5 h-[42px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#173812]">
                  License / registration number
                </label>
                <input
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  placeholder="e.g. RW-PSY-2026-0042"
                  className="mt-1.5 h-[42px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13.5px]"
                />
              </div>
            </div>

            <div className="rounded-[8px] border border-[#dcebdd] bg-[#f8fcf7] p-4">
              <p className="text-[13px] font-semibold text-[#173812]">
                Upload credential document for administrator review
              </p>
              <p className="mt-1 text-[12px] text-[#556b53]">
                PDF, JPG, PNG, or WebP up to 10 MB. Files upload immediately when selected.
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  value={newDocCat}
                  disabled={documentUploading}
                  onChange={(e) => setNewDocCat(e.target.value as ServiceCategory)}
                  className="h-[40px] rounded-[6px] border border-[#cfe2ce] bg-white px-3 text-[13px] disabled:opacity-60"
                >
                  <option value="MENTAL_HEALTH">Mental Health review</option>
                  <option value="BUSINESS_ADVISORY">Business Advisory review</option>
                </select>
                <select
                  value={newDocType}
                  disabled={documentUploading}
                  onChange={(e) => setNewDocType(e.target.value)}
                  className="h-[40px] rounded-[6px] border border-[#cfe2ce] bg-white px-3 text-[13px] disabled:opacity-60"
                >
                  <option>Degree / Qualification Certificate</option>
                  <option>Practising License / Board ID</option>
                  <option>Employer / Clinic Reference Letter</option>
                  <option>Business Advisory Portfolio / CV</option>
                </select>
                <input
                  value={newDocNote}
                  disabled={documentUploading}
                  onChange={(e) => setNewDocNote(e.target.value)}
                  placeholder="Optional reviewer note"
                  className="h-[40px] rounded-[6px] border border-[#cfe2ce] bg-white px-3 text-[13px] disabled:opacity-60 sm:col-span-2"
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label
                  className={`inline-flex items-center gap-2 rounded-[6px] bg-[#173812] px-4 py-2 text-[13px] font-medium text-white ${
                    documentUploading
                      ? 'cursor-not-allowed opacity-60'
                      : 'cursor-pointer hover:bg-[#102a0c]'
                  }`}
                >
                  {documentUploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  )}
                  {documentUploading ? 'Uploading document…' : 'Select file & upload'}
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    disabled={documentUploading}
                    className="hidden"
                    onChange={(e) => {
                      const input = e.currentTarget;
                      const file = input.files?.[0];
                      if (!file) return;
                      void handleSelectDocFile(file);
                      input.value = '';
                    }}
                  />
                </label>
              </div>
              {docError && (
                <p role="alert" className="mt-2 text-[12px] font-medium text-[#a93226]">
                  {docError}
                </p>
              )}
              <p className="mt-2 text-[11.5px] text-[#556b53]">
                Uploaded files are stored securely and can be inspected by administrators before approval.
              </p>
            </div>

            {docs.length > 0 && (
              <ul className="space-y-2">
                {docs.map((doc) => (
                  <li
                    key={doc.id}
                    className="flex items-center justify-between gap-3 rounded-[8px] border border-[#dcebdd] px-4 py-2.5 text-[13px]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="h-4 w-4 shrink-0 text-[#5db14d]" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#0d210b]">
                          {doc.fileName}
                        </p>
                        <p className="text-[12px] text-[#4a5e48]">
                          {doc.docType} · {doc.category === 'MENTAL_HEALTH' ? 'Mental Health' : 'Business Advisory'}
                          {doc.fileSizeKb ? ` · ${doc.fileSizeKb} KB` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {doc.fileUrl && (
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-[4px] px-2 py-1 text-[12px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                        >
                          Open
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setDocs((prev) => prev.filter((d) => d.id !== doc.id))}
                        aria-label={`Remove ${doc.fileName}`}
                        className="cursor-pointer rounded-[4px] p-1.5 text-[#4a5e48] hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <h3 className="text-[17px] font-semibold text-[#0d210b]">
              4. Consultation formats, fee &amp; schedule
            </h3>
            <div>
              <span className="block text-[13px] font-medium text-[#173812]">
                Available consultation modes
              </span>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(['VIDEO', 'AUDIO', 'CHAT', 'IN_PERSON'] as ConsultationType[]).map((ct) => {
                  const selected = consultationTypes.includes(ct);
                  const Icon =
                    ct === 'VIDEO'
                      ? Video
                      : ct === 'AUDIO'
                        ? Phone
                        : ct === 'CHAT'
                          ? MessageSquare
                          : MapPin;
                  return (
                    <button
                      key={ct}
                      type="button"
                      onClick={() => toggleType(ct)}
                      className={`inline-flex cursor-pointer items-center gap-2.5 rounded-[8px] border px-3.5 py-2.5 text-[13px] font-medium transition-colors ${
                        selected
                          ? 'border-[#5db14d] bg-[#e8f8e8] text-[#173812] ring-1 ring-[#5db14d]/50'
                          : 'border-[#dcebdd] bg-white text-[#4a5e48] hover:bg-[#f6fcf5]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="flex-1 text-left">{CONSULTATION_LABELS[ct]}</span>
                      {selected && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#458f38]" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[13px] font-medium text-[#173812]">
                  Standard fee per session (RWF)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={priceRwf}
                  onChange={(e) => setPriceRwf(e.target.value)}
                  className="mt-1.5 h-[42px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#173812]">
                  Available CAT time slots (comma separated)
                </label>
                <input
                  value={slotsText}
                  onChange={(e) => setSlotsText(e.target.value)}
                  placeholder="09:00, 11:00, 14:30, 16:00"
                  className="mt-1.5 h-[42px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13.5px]"
                />
              </div>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h3 className="text-[17px] font-semibold text-[#0d210b]">
              5. Review &amp; submit for admin verification
            </h3>
            <div className="grid grid-cols-1 gap-3 rounded-[8px] border border-[#dcebdd] bg-[#f8fcf7] p-4 text-[13.5px] sm:grid-cols-2">
              <p>
                <strong className="text-[#173812]">Title:</strong> {title || '—'}
              </p>
              <p>
                <strong className="text-[#173812]">District:</strong> {city || '—'}
              </p>
              <p>
                <strong className="text-[#173812]">Categories:</strong>{' '}
                {categories.map((c) => (c === 'MENTAL_HEALTH' ? 'Mental Health' : 'Business Advisory')).join(' · ')}
              </p>
              <p>
                <strong className="text-[#173812]">License #:</strong>{' '}
                {licenseNumber || 'Not provided'}
              </p>
              <p>
                <strong className="text-[#173812]">Documents attached:</strong>{' '}
                {docs.length}
              </p>
              <p>
                <strong className="text-[#173812]">Consultation fee:</strong>{' '}
                {Number(priceRwf).toLocaleString('en-US')} RWF
              </p>
            </div>
            <p className="flex items-start gap-2 text-[12.5px] text-[#4a5e48]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#5db14d]" aria-hidden="true" />
              <span>
                By submitting, you confirm that these credentials are accurate. An
                administrator will inspect every field and document before approving
                each category separately.
              </span>
            </p>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-4 text-[13px] font-medium text-[#a93226]">
            {error}
          </p>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-[#e8f2e7] pt-5">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => {
              setError(null);
              setStep((s) => Math.max(1, s - 1));
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border border-[#dcebdd] px-4 py-2.5 text-[13.5px] font-medium text-[#173812] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={goNext}
              className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] bg-[#5db14d] px-5 py-2.5 text-[13.5px] font-medium text-white hover:bg-[#4ea03f]"
            >
              Next step
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex cursor-pointer items-center gap-2 rounded-[6px] bg-[#173812] px-5 py-2.5 text-[13.5px] font-medium text-white hover:bg-[#102a0c] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Submit for Review
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
