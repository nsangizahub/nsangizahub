import { useState, type FormEvent } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  DEFAULT_SITE_CONTENT,
  type ProfessionalProfile,
  type ServiceCategory,
} from '../../../models/nsangizaModels';
import { RWANDA_DISTRICTS_BY_PROVINCE } from '../../../models/rwandaLocations';
import { CloudinaryImageUploader } from '../CloudinaryImageUploader';

interface AdminProfessionalEditorModalProps {
  professional?: ProfessionalProfile | null;
  onClose: () => void;
  onSave: (
    data: {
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
    },
    existingId?: string
  ) => void;
}

export function AdminProfessionalEditorModal({
  professional,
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
  const [error, setError] = useState<string | null>(null);

  const toggleCategory = (cat: ServiceCategory) => {
    setCategories((prev) => {
      if (prev.includes(cat)) {
        return prev.length > 1 ? prev.filter((c) => c !== cat) : prev;
      }
      return [...prev, cat];
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Enter the professional full name.');
      return;
    }
    onSave(
      {
        name: name.trim(),
        title: title.trim() || 'Specialist',
        providerType: providerType.trim() || 'Counselling Psychologist',
        city,
        priceRwf: Math.max(0, Number(priceRwf) || 0),
        yearsExperience: Math.max(0, Number(yearsExperience) || 0),
        qualifications: qualifications.trim() || 'Submitted for review',
        biography: biography.trim() || 'Profile managed by Nsangiza Hub administration.',
        categories,
        imageUrl: imageUrl.trim() || DEFAULT_SITE_CONTENT.heroImageUrl,
        active,
      },
      professional?.id
    );
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit Professional Profile' : 'Add Professional Profile'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d210b]/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[680px] max-h-[90vh] overflow-y-auto rounded-[16px] border border-[#dcebdd] bg-white p-6 shadow-[0_24px_60px_rgba(13,33,11,0.22)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#ebf3ea] pb-4">
          <div>
            <h2 className="text-[19px] font-semibold text-[#0d210b]">
              {isEditing ? `Edit ${professional?.name}` : 'Add Professional Profile'}
            </h2>
            <p className="text-[12.5px] text-[#4a5e48]">
              Verification approvals remain separate for Mental Health and Business tracks.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#4a5e48] hover:bg-[#e8f8e8]"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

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

          {error && <p className="text-[12px] font-medium text-rose-700">{error}</p>}

          <div className="flex justify-end gap-2.5 border-t border-[#ebf3ea] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-[6px] border border-[#cfe2ce] px-4 py-2 text-[13px] font-medium text-[#324630] hover:bg-[#f4fbf3]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#5db14d] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#4ea03f]"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {isEditing ? 'Save Changes' : 'Add Professional'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
