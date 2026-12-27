import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Loader2,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  CONSULTATION_LABELS,
  LANGUAGE_LABELS,
  type ManagedUserRecord,
  type ProfessionalProfile,
  type ServiceCategory,
  type VerificationStatus,
} from '../../../models/nsangizaModels';
import {
  canAdminApproveCategory,
  evaluateProfessionalEligibility,
  formatRwf,
  verificationLabel,
} from '../../../viewmodels/filters';
import { SafeImage } from '../SafeImage';

export function AdminVerificationReviewModal({
  professional,
  linkedAccount,
  onClose,
  onDecision,
}: {
  professional: ProfessionalProfile;
  linkedAccount?: ManagedUserRecord | null;
  onClose: () => void;
  onDecision: (
    profId: string,
    category: ServiceCategory,
    status: VerificationStatus,
    reviewNote: string,
    checkedDocIds?: string[],
    detailsReviewed?: boolean
  ) => Promise<void> | void;
}) {
  const [mhNote, setMhNote] = useState(professional.mentalHealthReviewNote ?? '');
  const [bizNote, setBizNote] = useState(professional.businessReviewNote ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [detailsReviewed, setDetailsReviewed] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const docs = professional.credentialDocs ?? [];
  const [checkedDocIds, setCheckedDocIds] = useState<string[]>(() =>
    docs.filter((d) => d.verifiedByAdmin).map((d) => d.id)
  );

  const eligibility = evaluateProfessionalEligibility(professional);
  const approvalOptions = {
    allowDirectAdminApproval: Boolean(professional.createdByAdmin),
    detailsReviewed,
  };
  const mhGate = canAdminApproveCategory(
    docs,
    'MENTAL_HEALTH',
    checkedDocIds,
    approvalOptions
  );
  const bizGate = canAdminApproveCategory(
    docs,
    'BUSINESS_ADVISORY',
    checkedDocIds,
    approvalOptions
  );

  const toggleDocChecked = (docId: string) => {
    setCheckedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
    setValidationError(null);
  };

  const checkAllForCategory = (category: ServiceCategory) => {
    const catIds = docs.filter((d) => d.category === category).map((d) => d.id);
    setCheckedDocIds((prev) => Array.from(new Set([...prev, ...catIds])));
    setValidationError(null);
  };

  const handleAction = async (
    category: ServiceCategory,
    status: VerificationStatus
  ) => {
    if (saving) return;
    const note = category === 'MENTAL_HEALTH' ? mhNote.trim() : bizNote.trim();
    if (status === 'VERIFIED') {
      const gate = category === 'MENTAL_HEALTH' ? mhGate : bizGate;
      if (!gate.allowed) {
        setValidationError(
          gate.reason ?? 'Verify every required credential document before approving.'
        );
        return;
      }
    }
    if (
      (status === 'CHANGES_REQUESTED' || status === 'REJECTED') &&
      note.length < 5
    ) {
      setValidationError(
        'Please add a clear reviewer note explaining what changes are needed or why the submission is rejected.'
      );
      return;
    }
    setValidationError(null);
    setSaving(`${category}:${status}`);
    try {
      await onDecision(
        professional.id,
        category,
        status,
        note ||
          `All submitted documents verified by administrator on ${new Date().toISOString().slice(0, 10)}.`,
        checkedDocIds,
        status === 'VERIFIED' ? detailsReviewed : undefined
      );
    } catch (err) {
      setValidationError(
        err instanceof Error
          ? err.message
          : 'Unable to update this verification decision.'
      );
    } finally {
      setSaving(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Review credentials for ${professional.name}`}
      onClick={() => {
        if (!saving) onClose();
      }}
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0d210b]/60 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92vh] w-full max-w-[800px] overflow-y-auto rounded-[14px] bg-white shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={Boolean(saving)}
          aria-label="Close review modal"
          className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#e8f8e8] text-[#173812] hover:bg-[#5db14d] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="p-6 sm:p-8">
          <div className="flex flex-col gap-5 border-b border-[#e5efe4] pb-6 sm:flex-row sm:items-center">
            <SafeImage
              src={professional.imageUrl}
              alt={professional.name}
              className="h-20 w-20 shrink-0 rounded-[12px] object-cover object-top"
              fallbackLabel={professional.name}
            />
            <div className="min-w-0 pr-8">
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#5db14d]">
                Administrator Full Review Dossier
              </p>
              <h2 className="mt-0.5 text-[22px] font-semibold text-[#0d210b]">
                {professional.name}
              </h2>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#4a5e48]">
                <span className="font-medium text-[#173812]">{professional.title}</span>
                <span>{professional.providerType}</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#5db14d]" aria-hidden="true" />
                  {professional.city}
                </span>
                <span>{professional.yearsExperience} yrs experience</span>
                {professional.createdByAdmin && (
                  <span className="rounded-full bg-[#e8f8e8] px-2.5 py-0.5 text-[11px] font-semibold text-[#173812]">
                    Admin-created profile
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Eligibility Completeness Summary */}
          <div
            className={`mt-5 rounded-[10px] border p-4 text-[13px] ${
              eligibility.isComplete
                ? 'border-[#b9e0b5] bg-[#f4fbf3] text-[#173812]'
                : 'border-amber-200 bg-amber-50/80 text-amber-950'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 font-semibold">
                {eligibility.isComplete ? (
                  <CheckCircle2 className="h-4.5 w-4.5 text-[#458f38]" aria-hidden="true" />
                ) : (
                  <AlertCircle className="h-4.5 w-4.5 text-amber-600" aria-hidden="true" />
                )}
                Profile Completeness: {eligibility.percent}% ({eligibility.completedCount}/{eligibility.totalCount} requirements)
              </p>
            </div>
            {!eligibility.isComplete && (
              <p className="mt-1.5 text-[12px]">
                Missing items: <strong>{eligibility.missingItems.join(', ')}</strong>
              </p>
            )}
          </div>

          {/* Complete Review Metadata Grid */}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-[8px] border border-[#dcebdd] bg-[#f8fcf7] p-4 text-[13px]">
              <p className="font-semibold text-[#173812]">Contact Details</p>
              <p className="mt-1 break-all text-[#324630]">
                <span className="text-[#4a5e48]">Email:</span>{' '}
                {professional.contactEmail || linkedAccount?.email || 'Not provided'}
              </p>
              <p className="mt-1 text-[#324630]">
                <span className="text-[#4a5e48]">Phone:</span>{' '}
                {professional.contactPhone || 'Not provided'}
              </p>
              <p className="mt-1 text-[#324630]">
                <span className="text-[#4a5e48]">District:</span>{' '}
                {professional.city || 'Not provided'}
              </p>
            </div>
            <div className="rounded-[8px] border border-[#dcebdd] bg-[#f8fcf7] p-4 text-[13px]">
              <p className="font-semibold text-[#173812]">Linked Login Account</p>
              {linkedAccount ? (
                <>
                  <p className="mt-1 break-all text-[#324630]">
                    <span className="text-[#4a5e48]">Name:</span> {linkedAccount.name}
                  </p>
                  <p className="mt-1 break-all text-[#324630]">
                    <span className="text-[#4a5e48]">Username:</span>{' '}
                    <span className="font-mono">
                      {linkedAccount.username || 'Not set'}
                    </span>
                  </p>
                  <p className="mt-1 break-all text-[#324630]">
                    <span className="text-[#4a5e48]">Email:</span> {linkedAccount.email}
                  </p>
                  <p className="mt-1 text-[#324630]">
                    <span className="text-[#4a5e48]">Phone:</span>{' '}
                    {linkedAccount.phone || 'Not provided'} ·{' '}
                    <span className="font-medium">{linkedAccount.status}</span>
                  </p>
                </>
              ) : (
                <p className="mt-1 text-amber-800">
                  No linked login account yet. Saving this profile again from the editor will
                  create one.
                </p>
              )}
            </div>
            <div className="rounded-[8px] border border-[#dcebdd] bg-[#f8fcf7] p-4 text-[13px]">
              <p className="font-semibold text-[#173812]">Categories &amp; Status</p>
              {professional.categories.map((category) => (
                <p key={category} className="mt-1 text-[#324630]">
                  {verificationLabel(
                    category,
                    category === 'MENTAL_HEALTH'
                      ? professional.mentalHealthVerification
                      : professional.businessAssessmentStatus
                  )}
                </p>
              ))}
              <p className="mt-2 text-[12px] text-[#4a5e48]">
                Specialisations:{' '}
                {professional.specialisations.length > 0
                  ? professional.specialisations.join(' · ')
                  : 'None listed'}
              </p>
            </div>
            <div className="rounded-[8px] border border-[#dcebdd] bg-[#f8fcf7] p-4 text-[13px]">
              <p className="font-semibold text-[#173812]">Academic Qualifications</p>
              <p className="mt-1 text-[#324630]">{professional.qualifications}</p>
              <p className="mt-2 font-semibold text-[#173812]">
                License / Registration Number
              </p>
              <p className="mt-1 font-mono text-[#173812]">
                {professional.licenseNumber || 'Not submitted yet'}
              </p>
            </div>
            <div className="rounded-[8px] border border-[#dcebdd] bg-[#f8fcf7] p-4 text-[13px]">
              <p className="font-semibold text-[#173812]">Languages &amp; Formats</p>
              <p className="mt-1 text-[#324630]">
                {professional.languages.map((l) => LANGUAGE_LABELS[l]).join(' · ')}
              </p>
              <p className="mt-1 text-[#4a5e48]">
                {professional.consultationTypes
                  .map((c) => CONSULTATION_LABELS[c])
                  .join(' · ')}
              </p>
            </div>
            <div className="rounded-[8px] border border-[#dcebdd] bg-[#f8fcf7] p-4 text-[13px]">
              <p className="font-semibold text-[#173812]">Fee &amp; Availability</p>
              <p className="mt-1 font-medium tabular-nums text-[#173812]">
                {formatRwf(professional.priceRwf)} / session
              </p>
              <p className="mt-1 text-[#4a5e48]">
                Slots (CAT): {professional.availabilitySlots.join(', ') || 'None'}
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-[8px] border border-[#dcebdd] p-4 text-[13.5px]">
            <p className="font-semibold text-[#173812]">Biography</p>
            <p className="mt-1.5 leading-[1.6] text-[#324630]">
              {professional.biography}
            </p>
          </div>

          {/* Mandatory Document Inspection Checklist */}
          <div className="mt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[14px] font-semibold text-[#0d210b]">
                Mandatory Document Check ({checkedDocIds.filter((id) => docs.some((d) => d.id === id)).length}/{docs.length} verified)
              </h3>
              <span className="text-[12px] text-[#4a5e48]">
                Inspect and tick every document before approving.
              </span>
            </div>
            {docs.length === 0 ? (
              <p
                className={`mt-2 rounded-[8px] border p-3.5 text-[12.5px] ${
                  professional.createdByAdmin
                    ? 'border-[#d6e8d5] bg-[#f4fbf3] text-[#324630]'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                {professional.createdByAdmin
                  ? 'No credential documents attached. Because this profile was created by an administrator, you may approve directly after reviewing and confirming all profile details below.'
                  : 'No credential documents attached yet. Approval is locked until the professional submits supporting documents from their Onboarding screen.'}
              </p>
            ) : (
              <ul className="mt-2.5 space-y-2">
                {docs.map((doc) => {
                  const isChecked = checkedDocIds.includes(doc.id);
                  return (
                    <li
                      key={doc.id}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-[8px] border px-4 py-3 text-[13px] transition-colors ${
                        isChecked
                          ? 'border-[#8fd083] bg-[#f4fbf3]'
                          : 'border-[#dcebdd] bg-white'
                      }`}
                    >
                      <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={Boolean(saving)}
                          onChange={() => toggleDocChecked(doc.id)}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-[#5db14d] disabled:cursor-not-allowed"
                        />
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 font-medium text-[#0d210b]">
                            <FileText className="h-4 w-4 shrink-0 text-[#5db14d]" aria-hidden="true" />
                            <span className="truncate">{doc.fileName}</span>
                          </p>
                          <p className="text-[12px] text-[#4a5e48]">
                            {doc.docType} ·{' '}
                            {doc.category === 'MENTAL_HEALTH'
                              ? 'Mental Health'
                              : 'Business Advisory'}{' '}
                            · {doc.uploadedAt}
                            {doc.fileSizeKb ? ` · ${doc.fileSizeKb} KB` : ''}
                          </p>
                          {doc.notes && (
                            <p className="mt-0.5 text-[11.5px] italic text-[#4a5e48]">
                              {doc.notes}
                            </p>
                          )}
                        </div>
                      </label>

                      <div className="flex shrink-0 items-center gap-2">
                        {doc.fileUrl && (
                          <a
                            href={doc.fileUrl}
                            download={doc.fileName}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-[5px] border border-[#cfe2ce] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                          >
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            Inspect File
                          </a>
                        )}
                        <span
                          className={`rounded-[5px] px-2 py-0.5 text-[11px] font-semibold ${
                            isChecked
                              ? 'bg-[#e8f8e8] text-[#173812]'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {isChecked ? 'Checked' : 'Unchecked'}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-[10px] border border-[#cfe2ce] bg-[#f8fcf7] p-4 text-[13px] text-[#173812]">
            <input
              type="checkbox"
              checked={detailsReviewed}
              disabled={Boolean(saving)}
              onChange={(e) => {
                setDetailsReviewed(e.target.checked);
                setValidationError(null);
              }}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#5db14d]"
            />
            <span>
              <span className="block font-semibold">
                I have reviewed all professional details before approving.
              </span>
              <span className="mt-0.5 block text-[12px] leading-[1.5] text-[#4a5e48]">
                This confirms you checked the identity, contact details, categories,
                qualifications, biography, linked account, and any attached documents.
                Required for every approval decision.
              </span>
            </span>
          </label>

          {validationError && (
            <p role="alert" className="mt-4 text-[13px] font-medium text-[#a93226]">
              {validationError}
            </p>
          )}

          {/* Separate Review Panels per Category */}
          <div className="mt-6 space-y-4 border-t border-[#e5efe4] pt-6">
            {professional.categories.includes('MENTAL_HEALTH') && (
              <div className="rounded-[10px] border border-[#d6e8d5] bg-[#f4fbf3] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 font-semibold text-[#173812]">
                    {professional.mentalHealthVerification === 'VERIFIED' ? (
                      <ShieldCheck className="h-4.5 w-4.5 text-[#5db14d]" aria-hidden="true" />
                    ) : (
                      <Clock className="h-4.5 w-4.5 text-amber-600" aria-hidden="true" />
                    )}
                    {verificationLabel(
                      'MENTAL_HEALTH',
                      professional.mentalHealthVerification
                    )}
                  </p>
                  {mhGate.totalDocs > 0 && !mhGate.allowed && (
                    <button
                      type="button"
                      disabled={Boolean(saving)}
                      onClick={() => checkAllForCategory('MENTAL_HEALTH')}
                      className="cursor-pointer text-[12px] font-medium text-[#458f38] underline underline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Mark all {mhGate.totalDocs} checked
                    </button>
                  )}
                </div>
                {!mhGate.allowed && (
                  <p className="mt-2 text-[12px] font-medium text-amber-800">
                    {mhGate.reason}
                  </p>
                )}
                <label className="mt-3 block text-[12.5px] font-medium text-[#173812]">
                  Reviewer decision note (required for Changes Requested / Reject)
                </label>
                <textarea
                  rows={2}
                  value={mhNote}
                  disabled={Boolean(saving)}
                  onChange={(e) => setMhNote(e.target.value)}
                  placeholder="Document verified license check, reference call, or required updates..."
                  className="mt-1.5 w-full rounded-[6px] border border-[#cfe2ce] bg-white p-2.5 text-[13px] disabled:opacity-60"
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!mhGate.allowed || Boolean(saving)}
                    onClick={() => void handleAction('MENTAL_HEALTH', 'VERIFIED')}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#5db14d] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4ea03f] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {saving === 'MENTAL_HEALTH:VERIFIED' ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    )}
                    {saving === 'MENTAL_HEALTH:VERIFIED'
                      ? 'Approving…'
                      : 'Approve Mental Health'}
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(saving)}
                    onClick={() =>
                      void handleAction('MENTAL_HEALTH', 'CHANGES_REQUESTED')
                    }
                    className="cursor-pointer rounded-[6px] border border-amber-300 bg-amber-50 px-3.5 py-2 text-[13px] font-medium text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Request Changes
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(saving)}
                    onClick={() => void handleAction('MENTAL_HEALTH', 'REJECTED')}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-rose-200 bg-rose-50 px-3.5 py-2 text-[13px] font-medium text-rose-800 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    Reject
                  </button>
                </div>
              </div>
            )}

            {professional.categories.includes('BUSINESS_ADVISORY') && (
              <div className="rounded-[10px] border border-[#d6e8d5] bg-[#f4fbf3] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 font-semibold text-[#173812]">
                    {professional.businessAssessmentStatus === 'VERIFIED' ? (
                      <ShieldCheck className="h-4.5 w-4.5 text-[#5db14d]" aria-hidden="true" />
                    ) : (
                      <Clock className="h-4.5 w-4.5 text-amber-600" aria-hidden="true" />
                    )}
                    {verificationLabel(
                      'BUSINESS_ADVISORY',
                      professional.businessAssessmentStatus
                    )}
                  </p>
                  {bizGate.totalDocs > 0 && !bizGate.allowed && (
                    <button
                      type="button"
                      disabled={Boolean(saving)}
                      onClick={() => checkAllForCategory('BUSINESS_ADVISORY')}
                      className="cursor-pointer text-[12px] font-medium text-[#458f38] underline underline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Mark all {bizGate.totalDocs} checked
                    </button>
                  )}
                </div>
                {!bizGate.allowed && (
                  <p className="mt-2 text-[12px] font-medium text-amber-800">
                    {bizGate.reason}
                  </p>
                )}
                <label className="mt-3 block text-[12.5px] font-medium text-[#173812]">
                  Reviewer decision note (separate business assessment)
                </label>
                <textarea
                  rows={2}
                  value={bizNote}
                  disabled={Boolean(saving)}
                  onChange={(e) => setBizNote(e.target.value)}
                  placeholder="Record portfolio assessment, references, or required updates..."
                  className="mt-1.5 w-full rounded-[6px] border border-[#cfe2ce] bg-white p-2.5 text-[13px] disabled:opacity-60"
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!bizGate.allowed || Boolean(saving)}
                    onClick={() => void handleAction('BUSINESS_ADVISORY', 'VERIFIED')}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#173812] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#102a0c] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {saving === 'BUSINESS_ADVISORY:VERIFIED' ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    )}
                    {saving === 'BUSINESS_ADVISORY:VERIFIED'
                      ? 'Approving…'
                      : 'Approve Business Advisory'}
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(saving)}
                    onClick={() =>
                      void handleAction('BUSINESS_ADVISORY', 'CHANGES_REQUESTED')
                    }
                    className="cursor-pointer rounded-[6px] border border-amber-300 bg-amber-50 px-3.5 py-2 text-[13px] font-medium text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Request Changes
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(saving)}
                    onClick={() => void handleAction('BUSINESS_ADVISORY', 'REJECTED')}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-rose-200 bg-rose-50 px-3.5 py-2 text-[13px] font-medium text-rose-800 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    Reject
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

