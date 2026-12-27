import { useState, type FormEvent } from 'react';
import { Check, CheckCircle2, Copy, Loader2, X } from 'lucide-react';
import {
  type ManagedUserRecord,
  type ProfessionalProfile,
  type ServiceCategory,
} from '../../../models/nsangizaModels';
import { RWANDA_DISTRICTS_BY_PROVINCE } from '../../../models/rwandaLocations';
import type {
  ProfessionalAdminAccount,
  ProfessionalAdminInput,
  ProfessionalAdminSaveResult,
} from '../../../services/apiClient';
import { CloudinaryImageUploader } from '../CloudinaryImageUploader';

interface AdminProfessionalEditorModalProps {
  professional?: ProfessionalProfile | null;
  linkedAccount?: ManagedUserRecord | null;
  onClose: () => void;
  onSave: (
    data: ProfessionalAdminInput,
    existingId?: string
  ) => Promise<ProfessionalAdminSaveResult | void>;
}

export function AdminProfessionalEditorModal({
  professional,
  linkedAccount,
  onClose,
  onSave,
}: AdminProfessionalEditorModalProps) {
  const isEditing = Boolean(professional);
  const [name, setName] = useState(professional?.name ?? '');
  const [title, setTitle] = useState(professional?.title ?? 'Counselling Psychologist');
  const [providerType, setProviderType] = useState(
    professional?.providerType ?? 'Counselling Psychologist'
  );
  const [city, setCity] = useState(professional?.city ?? 'Gasabo');
  const [priceRwf, setPriceRwf] = useState(String(professional?.priceRwf ?? 25000));
  const [yearsExperience, setYearsExperience] = useState(
    String(professional?.yearsExperience ?? 5)
  );
  const [qualifications, setQualifications] = useState(
    professional?.qualifications ?? ''
  );
  const [biography, setBiography] = useState(professional?.biography ?? '');
  const [categories, setCategories] = useState<ServiceCategory[]>(
    professional?.categories ?? ['MENTAL_HEALTH']
  );
  const [imageUrl, setImageUrl] = useState(professional?.imageUrl ?? '');
  const [active, setActive] = useState(professional?.active !== false);
  const [email, setEmail] = useState(
    linkedAccount?.email ?? professional?.contactEmail ?? ''
  );
  const [username, setUsername] = useState(linkedAccount?.username ?? '');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState(
    linkedAccount?.phone ?? professional?.contactPhone ?? ''
  );
  const [licenseNumber, setLicenseNumber] = useState(professional?.licenseNumber ?? '');
  const [specialisationsText, setSpecialisationsText] = useState(
    (professional?.specialisations ?? []).join(', ')
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savedAccount, setSavedAccount] = useState<ProfessionalAdminAccount | null>(
    null
  );
  const [savedName, setSavedName] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);

  const toggleCategory = (cat: ServiceCategory) => {
    setCategories((prev) => {
      if (prev.includes(cat)) {
        return prev.length > 1 ? prev.filter((c) => c !== cat) : prev;
      }
      return [...prev, cat];
    });
  };

  const copyText = async (field: string, value: string) => {
    setCopyError(null);
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard is unavailable.');
      }
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((current) => (current === field ? null : current));
      }, 1800);
    } catch {
      setCopyError('Could not copy automatically. Select and copy the details manually.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Enter the professional full name.');
      return;
    }
    if (categories.length === 0) {
      setError('Select at least one service track.');
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid email address or leave it blank to auto-generate one.');
      return;
    }
    const cleanUsername = username.trim().toLowerCase();
    if (
      cleanUsername &&
      !/^[a-z0-9][a-z0-9._-]{2,59}$/.test(cleanUsername)
    ) {
      setError(
        'Username must use 3-60 letters, numbers, dots, underscores, or hyphens and start with a letter or number.'
      );
      return;
    }
    if (password) {
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        setError('Password must include at least one letter and one number.');
        return;
      }
    }

    const parsedSpecialisations = specialisationsText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    const payload: ProfessionalAdminInput = {
      name: name.trim(),
      title: title.trim() || 'Specialist',
      providerType: providerType.trim() || 'Counselling Psychologist',
      city,
      priceRwf: Math.max(0, Number(priceRwf) || 0),
      yearsExperience: Math.max(0, Number(yearsExperience) || 0),
      qualifications: qualifications.trim() || 'Submitted for review',
      biography: biography.trim() || 'Profile managed by Nsangiza Hub administration.',
      categories,
      imageUrl: imageUrl.trim(),
      active,
      ...(cleanEmail ? { email: cleanEmail } : {}),
      ...(cleanUsername ? { username: cleanUsername } : {}),
      ...(password ? { password } : {}),
      phone: phone.trim(),
      licenseNumber: licenseNumber.trim(),
      specialisations: parsedSpecialisations,
    };

    setSubmitting(true);
    try {
      const result = await onSave(payload, professional?.id);
      if (
        result?.account &&
        (!professional || Boolean(result.account.temporaryPassword))
      ) {
        setSavedName(payload.name);
        setSavedAccount(result.account);
      } else {
        onClose();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save this professional profile.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const credentialText = savedAccount
    ? [
        `Username: ${savedAccount.username ?? 'Not set'}`,
        `Email: ${savedAccount.email}`,
        savedAccount.temporaryPassword
          ? `Temporary password: ${savedAccount.temporaryPassword}`
          : null,
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit Professional Profile' : 'Add Professional Profile'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d210b]/55 p-4 backdrop-blur-[2px]"
      onClick={() => {
        if (!submitting && !savedAccount) onClose();
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-[700px] overflow-y-auto rounded-[16px] border border-[#dcebdd] bg-white p-6 shadow-[0_24px_60px_rgba(13,33,11,0.22)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#ebf3ea] pb-4">
          <div>
            <h2 className="text-[19px] font-semibold text-[#0d210b]">
              {savedAccount
                ? 'Professional Account Ready'
                : isEditing
                  ? `Edit ${professional?.name}`
                  : 'Add Professional Profile'}
            </h2>
            <p className="text-[12.5px] text-[#4a5e48]">
              {savedAccount
                ? 'Share these login details securely with the professional.'
                : 'Verification approvals remain separate for Mental Health and Business tracks.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#4a5e48] hover:bg-[#e8f8e8] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        {savedAccount ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-2.5 rounded-[10px] border border-[#b9deb6] bg-[#e8f8e8] p-4 text-[13px] text-[#173812]">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-[#5db14d]"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">{savedName || professional?.name} was saved.</p>
                <p className="mt-0.5 text-[12.5px] leading-[1.5]">
                  {savedAccount.temporaryPassword
                    ? 'This temporary password is shown only now. Copy it before closing this window, and ask the professional to change it after signing in.'
                    : 'The account uses the password you entered.'}
                </p>
              </div>
            </div>

            <div className="space-y-3 rounded-[10px] border border-[#dcebdd] bg-[#f8fcf7] p-4">
              <div className="flex items-start justify-between gap-3 rounded-[8px] bg-white px-3.5 py-3">
                <div className="min-w-0">
                  <p className="text-[11.5px] font-medium uppercase tracking-wide text-[#556b53]">
                    Username
                  </p>
                  <p className="mt-0.5 break-all font-mono text-[14px] font-semibold text-[#0d210b]">
                    {savedAccount.username || 'Not set'}
                  </p>
                </div>
                {savedAccount.username && (
                  <button
                    type="button"
                    onClick={() => void copyText('username', savedAccount.username ?? '')}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[6px] border border-[#cfe2ce] px-2.5 py-1.5 text-[12px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                  >
                    {copiedField === 'username' ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {copiedField === 'username' ? 'Copied' : 'Copy'}
                  </button>
                )}
              </div>

              <div className="flex items-start justify-between gap-3 rounded-[8px] bg-white px-3.5 py-3">
                <div className="min-w-0">
                  <p className="text-[11.5px] font-medium uppercase tracking-wide text-[#556b53]">
                    Email
                  </p>
                  <p className="mt-0.5 break-all font-mono text-[14px] font-semibold text-[#0d210b]">
                    {savedAccount.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void copyText('email', savedAccount.email)}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[6px] border border-[#cfe2ce] px-2.5 py-1.5 text-[12px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                >
                  {copiedField === 'email' ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copiedField === 'email' ? 'Copied' : 'Copy'}
                </button>
              </div>

              {savedAccount.temporaryPassword && (
                <div className="flex items-start justify-between gap-3 rounded-[8px] bg-white px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-medium uppercase tracking-wide text-[#556b53]">
                      Temporary password
                    </p>
                    <p className="mt-0.5 break-all font-mono text-[14px] font-semibold text-[#0d210b]">
                      {savedAccount.temporaryPassword}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        'password',
                        savedAccount.temporaryPassword ?? ''
                      )
                    }
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[6px] border border-[#cfe2ce] px-2.5 py-1.5 text-[12px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                  >
                    {copiedField === 'password' ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {copiedField === 'password' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}
            </div>

            {copyError && (
              <p className="text-[12px] font-medium text-rose-700">{copyError}</p>
            )}

            <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#ebf3ea] pt-4">
              <button
                type="button"
                onClick={() => void copyText('all', credentialText)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#cfe2ce] px-4 py-2 text-[13px] font-medium text-[#173812] hover:bg-[#f4fbf3]"
              >
                {copiedField === 'all' ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
                {copiedField === 'all' ? 'Copied All' : 'Copy All Credentials'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-[6px] bg-[#173812] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#102a0c]"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <CloudinaryImageUploader
              label="Profile photo"
              value={imageUrl}
              onChange={setImageUrl}
              folder="nsangiza-hub/professionals"
              maxWidth={720}
              compact
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                  Full name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Dr. Aline Uwimana"
                  className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                  Public title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Clinical Psychologist"
                  className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                  Provider type
                </label>
                <input
                  type="text"
                  value={providerType}
                  onChange={(e) => setProviderType(e.target.value)}
                  className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                  District
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-2.5 text-[13px]"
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
                <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                  Session fee (RWF)
                </label>
                <input
                  type="number"
                  min={0}
                  value={priceRwf}
                  onChange={(e) => setPriceRwf(e.target.value)}
                  className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                  Years experience
                </label>
                <input
                  type="number"
                  min={0}
                  value={yearsExperience}
                  onChange={(e) => setYearsExperience(e.target.value)}
                  className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <span className="text-[12px] font-medium text-[#173812]">Service tracks:</span>
              {(['MENTAL_HEALTH', 'BUSINESS_ADVISORY'] as const).map((cat) => (
                <label
                  key={cat}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] text-[#283e26]"
                >
                  <input
                    type="checkbox"
                    checked={categories.includes(cat)}
                    onChange={() => toggleCategory(cat)}
                    className="h-4 w-4 accent-[#5db14d]"
                  />
                  {cat === 'MENTAL_HEALTH' ? 'Mental Health' : 'Business Advisory'}
                </label>
              ))}
              <label className="ml-auto inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] font-medium text-[#173812]">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 accent-[#5db14d]"
                />
                Active in directory
              </label>
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                Qualifications
              </label>
              <input
                type="text"
                value={qualifications}
                onChange={(e) => setQualifications(e.target.value)}
                placeholder="e.g. MSc Counselling Psychology"
                className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                  License / registration number
                </label>
                <input
                  type="text"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  placeholder="e.g. RW-PSY-2026-0042"
                  className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                  Specialisations (comma separated)
                </label>
                <input
                  type="text"
                  value={specialisationsText}
                  onChange={(e) => setSpecialisationsText(e.target.value)}
                  placeholder="Anxiety, Trauma Recovery, Business Strategy"
                  className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                Biography
              </label>
              <textarea
                rows={3}
                value={biography}
                onChange={(e) => setBiography(e.target.value)}
                placeholder="Short public biography shown in the directory."
                className="w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px]"
              />
            </div>

            <div className="rounded-[10px] border border-[#dcebdd] bg-[#f8fcf7] p-4">
              <p className="text-[13px] font-semibold text-[#173812]">
                Professional login account
              </p>
              <p className="mt-1 text-[12px] leading-[1.5] text-[#556b53]">
                {isEditing
                  ? linkedAccount
                    ? 'Changes here sync with the linked user account. Leave password blank to keep the current password.'
                    : 'No linked login account exists yet. Leave password blank to generate credentials after saving.'
                  : 'Leave username or password blank to generate them automatically. Credentials are shown once after saving.'}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                    Login email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Auto-generated if left blank"
                    className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                    Username
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Auto-generated if left blank"
                    className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                    {isEditing ? 'New password (optional)' : 'Password (optional)'}
                  </label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      isEditing
                        ? 'Leave blank to keep current password'
                        : 'Leave blank to generate a temporary password'
                    }
                    className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#173812]">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+250788000000"
                    className="h-[38px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-3 text-[13px]"
                  />
                </div>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-[12px] font-medium text-rose-700">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2.5 border-t border-[#ebf3ea] pt-4">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="cursor-pointer rounded-[6px] border border-[#cfe2ce] px-4 py-2 text-[13px] font-medium text-[#324630] hover:bg-[#f4fbf3] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#5db14d] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#4ea03f] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
                {submitting
                  ? 'Saving…'
                  : isEditing
                    ? 'Save Changes'
                    : 'Add Professional'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
