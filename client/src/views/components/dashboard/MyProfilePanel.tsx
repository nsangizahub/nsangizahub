import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Globe,
  Mail,
  MapPin,
  Phone,
  Save,
  UserCircle2,
} from 'lucide-react';
import {
  LANGUAGE_LABELS,
  type LanguageCode,
  type ProfessionalProfile,
  type SocialLinks,
  type UserSession,
} from '../../../models/nsangizaModels';
import { RWANDA_DISTRICTS_BY_PROVINCE } from '../../../models/rwandaLocations';
import { CloudinaryImageUploader } from '../CloudinaryImageUploader';
import { SafeImage } from '../SafeImage';
import { ShareButton } from '../ShareButton';

interface MyProfilePanelProps {
  session: UserSession;
  linkedProfessional?: ProfessionalProfile;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  onSaveProfile: (patch: {
    name: string;
    phone: string;
    city: string;
    bio: string;
    avatarUrl: string;
    socialLinks: SocialLinks;
  }) => void;
}

function normalizeUrl(raw: string): string {
  const val = raw.trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val)) return val;
  return `https://${val}`;
}

export function MyProfilePanel({
  session,
  linkedProfessional,
  language,
  onChangeLanguage,
  onSaveProfile,
}: MyProfilePanelProps) {
  const isPro = session.role === 'PROFESSIONAL' && Boolean(linkedProfessional);

  const [name, setName] = useState(session.name);
  const [phone, setPhone] = useState(session.phone ?? linkedProfessional?.contactPhone ?? '');
  const [city, setCity] = useState(session.city ?? linkedProfessional?.city ?? 'Gasabo');
  const [bio, setBio] = useState(session.bio ?? linkedProfessional?.biography ?? '');
  const [avatarUrl, setAvatarUrl] = useState(
    session.avatarUrl ?? linkedProfessional?.imageUrl ?? ''
  );
  const [linkedin, setLinkedin] = useState(
    session.socialLinks?.linkedin ?? linkedProfessional?.socialLinks?.linkedin ?? ''
  );
  const [twitter, setTwitter] = useState(
    session.socialLinks?.twitter ?? linkedProfessional?.socialLinks?.twitter ?? ''
  );
  const [instagram, setInstagram] = useState(
    session.socialLinks?.instagram ?? linkedProfessional?.socialLinks?.instagram ?? ''
  );
  const [facebook, setFacebook] = useState(
    session.socialLinks?.facebook ?? linkedProfessional?.socialLinks?.facebook ?? ''
  );
  const [website, setWebsite] = useState(
    session.socialLinks?.website ?? linkedProfessional?.socialLinks?.website ?? ''
  );
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    setName(session.name);
    setPhone(session.phone ?? linkedProfessional?.contactPhone ?? '');
    setCity(session.city ?? linkedProfessional?.city ?? 'Gasabo');
    setBio(session.bio ?? linkedProfessional?.biography ?? '');
    setAvatarUrl(session.avatarUrl ?? linkedProfessional?.imageUrl ?? '');
    setLinkedin(session.socialLinks?.linkedin ?? linkedProfessional?.socialLinks?.linkedin ?? '');
    setTwitter(session.socialLinks?.twitter ?? linkedProfessional?.socialLinks?.twitter ?? '');
    setInstagram(session.socialLinks?.instagram ?? linkedProfessional?.socialLinks?.instagram ?? '');
    setFacebook(session.socialLinks?.facebook ?? linkedProfessional?.socialLinks?.facebook ?? '');
    setWebsite(session.socialLinks?.website ?? linkedProfessional?.socialLinks?.website ?? '');
  }, [session, linkedProfessional]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveProfile({
      name: name.trim(),
      phone: phone.trim(),
      city: city.trim() || 'Gasabo',
      bio: bio.trim(),
      avatarUrl: avatarUrl.trim(),
      socialLinks: {
        linkedin: normalizeUrl(linkedin) || undefined,
        twitter: normalizeUrl(twitter) || undefined,
        instagram: normalizeUrl(instagram) || undefined,
        facebook: normalizeUrl(facebook) || undefined,
        website: normalizeUrl(website) || undefined,
      },
    });
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 2600);
  };

  const sharePayload = {
    kind: (isPro ? 'pro' : 'profile') as 'pro' | 'profile',
    id: isPro && linkedProfessional ? linkedProfessional.id : session.id,
    title: name.trim() || session.name,
    description:
      bio.trim() ||
      (isPro && linkedProfessional
        ? `${linkedProfessional.providerType} based in ${city}, Rwanda on Nsangiza Hub.`
        : `Nsangiza Hub member from ${city}, Rwanda.`),
    imageUrl: avatarUrl || undefined,
  };

  const activeSocials = [
    { label: 'LinkedIn', href: normalizeUrl(linkedin) },
    { label: 'X / Twitter', href: normalizeUrl(twitter) },
    { label: 'Instagram', href: normalizeUrl(instagram) },
    { label: 'Facebook', href: normalizeUrl(facebook) },
    { label: 'Website', href: normalizeUrl(website) },
  ].filter((s) => Boolean(s.href));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#dfeee0] bg-white p-5 sm:p-6">
        <div>
          <h2 className="text-[20px] font-semibold text-[#0d210b]">
            My Profile &amp; Contact Card
          </h2>
          <p className="mt-1 text-[13px] text-[#4a5e48]">
            Upload your photo, write your bio, add contact &amp; social links, and share your link with a live OG preview image.
          </p>
        </div>
        <ShareButton payload={sharePayload} label="Share Profile" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Live Profile Preview Card */}
        <div className="xl:col-span-4">
          <div className="overflow-hidden rounded-[16px] border border-[#dfeee0] bg-white">
            <div className="h-24 bg-[#173812]" />
            <div className="px-6 pb-6">
              <div className="-mt-12 flex items-end justify-between">
                <div className="h-24 w-24 overflow-hidden rounded-full border-4 border-white bg-[#e8f8e8] shadow-md">
                  {avatarUrl ? (
                    <SafeImage
                      src={avatarUrl}
                      alt={name || session.name}
                      className="h-full w-full object-cover object-top"
                      fallbackLabel={name || session.name}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[#173812]">
                      <UserCircle2 className="h-12 w-12 text-[#5db14d]" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <span className="rounded-[6px] bg-[#e8f8e8] px-2.5 py-1 text-[11px] font-semibold text-[#173812]">
                  {isPro ? 'Professional' : 'Member'}
                </span>
              </div>

              <h3 className="mt-3 text-[19px] font-semibold text-[#0d210b]">
                {name || session.name}
              </h3>
              {isPro && linkedProfessional && (
                <p className="text-[12.5px] font-medium text-[#458f38]">
                  {linkedProfessional.providerType}
                </p>
              )}

              <p className="mt-2.5 text-[13px] leading-[1.6] text-[#3a4f38]">
                {bio.trim() || 'Add a short bio so people know more about your background and focus.'}
              </p>

              <div className="mt-4 space-y-2 border-t border-[#ebf3ea] pt-4 text-[12.5px] text-[#4a5e48]">
                <p className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#5db14d]" aria-hidden="true" />
                  <span>{city || 'Kigali'}, Rwanda</span>
                </p>
                <p className="flex items-center gap-2 truncate">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-[#5db14d]" aria-hidden="true" />
                  <span className="truncate">{session.email}</span>
                </p>
                {phone.trim() && (
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-[#5db14d]" aria-hidden="true" />
                    <span>{phone}</span>
                  </p>
                )}
              </div>

              {activeSocials.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#ebf3ea] pt-4">
                  {activeSocials.map((s) => (
                    <a
                      key={s.label}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-[6px] border border-[#d6e8d5] bg-[#f6fcf5] px-2.5 py-1 text-[11.5px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                    >
                      <Globe className="h-3 w-3 text-[#5db14d]" aria-hidden="true" />
                      {s.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Editable Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-[16px] border border-[#dfeee0] bg-white p-6 xl:col-span-8"
        >
          <CloudinaryImageUploader
            label="Profile Photo (used as avatar & OG share image)"
            value={avatarUrl}
            onChange={setAvatarUrl}
            folder={isPro ? 'nsangiza-hub/professionals' : 'nsangiza-hub/members'}
            maxWidth={1200}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-name"
                className="mb-1 block text-[12.5px] font-medium text-[#173812]"
              >
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-[42px] w-full rounded-[8px] border border-[#cfe2ce] px-3 text-[13.5px] focus:border-[#5db14d] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="mb-1 block text-[12.5px] font-medium text-[#173812]"
              >
                Contact Email
              </label>
              <input
                id="profile-email"
                type="email"
                value={session.email}
                readOnly
                className="h-[42px] w-full rounded-[8px] border border-[#e3efe2] bg-[#f7fcf6] px-3 text-[13.5px] text-[#5e735c]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="mb-1 block text-[12.5px] font-medium text-[#173812]"
              >
                Phone / WhatsApp Contact
              </label>
              <input
                id="profile-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+250 788 000 000"
                className="h-[42px] w-full rounded-[8px] border border-[#cfe2ce] px-3 text-[13.5px] focus:border-[#5db14d] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-district"
                className="mb-1 block text-[12.5px] font-medium text-[#173812]"
              >
                District (Rwanda)
              </label>
              <select
                id="profile-district"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-[42px] w-full rounded-[8px] border border-[#cfe2ce] bg-white px-3 text-[13.5px] focus:border-[#5db14d] focus:outline-none"
              >
                {RWANDA_DISTRICTS_BY_PROVINCE.map((group) => (
                  <optgroup key={group.province} label={group.province}>
                    {group.districts.map((dist) => (
                      <option key={dist} value={dist}>
                        {dist}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-[12px] border border-[#dcebdd] bg-[#f7fcf6] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-semibold text-[#0d210b]">
                  Preferred Language
                </p>
                <p className="text-[12px] text-[#4a5e48]">
                  Switch the platform language immediately across your workspace and public site.
                </p>
              </div>
              <div
                role="group"
                aria-label="Preferred language"
                className="inline-flex rounded-[8px] border border-[#cfe2ce] bg-white p-1"
              >
                {(['en', 'rw', 'fr'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={language === code}
                    onClick={() => onChangeLanguage(code)}
                    className={`cursor-pointer rounded-[6px] px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                      language === code
                        ? 'bg-[#173812] text-white'
                        : 'text-[#283e26] hover:bg-[#e8f8e8]'
                    }`}
                  >
                    {LANGUAGE_LABELS[code]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-bio"
              className="mb-1 block text-[12.5px] font-medium text-[#173812]"
            >
              Short Bio / About You
            </label>
            <textarea
              id="profile-bio"
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={
                isPro
                  ? 'Share your clinical or advisory approach, areas of focus, and how you support clients...'
                  : 'Tell us a little about yourself, your goals, or interests...'
              }
              className="w-full rounded-[8px] border border-[#cfe2ce] p-3 text-[13.5px] leading-[1.55] focus:border-[#5db14d] focus:outline-none"
            />
          </div>

          <div className="border-t border-[#ebf3ea] pt-4">
            <h3 className="text-[14px] font-semibold text-[#0d210b]">
              Social Media &amp; Website Links
            </h3>
            <p className="mt-0.5 text-[12px] text-[#5e735c]">
              Optional links displayed on your profile contact card.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                placeholder="LinkedIn URL (linkedin.com/in/...)"
                aria-label="LinkedIn URL"
                className="h-[40px] w-full rounded-[8px] border border-[#cfe2ce] px-3 text-[13px]"
              />
              <input
                type="text"
                value={twitter}
                onChange={(e) => setTwitter(e.target.value)}
                placeholder="X / Twitter URL (x.com/...)"
                aria-label="X or Twitter URL"
                className="h-[40px] w-full rounded-[8px] border border-[#cfe2ce] px-3 text-[13px]"
              />
              <input
                type="text"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="Instagram URL (instagram.com/...)"
                aria-label="Instagram URL"
                className="h-[40px] w-full rounded-[8px] border border-[#cfe2ce] px-3 text-[13px]"
              />
              <input
                type="text"
                value={facebook}
                onChange={(e) => setFacebook(e.target.value)}
                placeholder="Facebook URL (facebook.com/...)"
                aria-label="Facebook URL"
                className="h-[40px] w-full rounded-[8px] border border-[#cfe2ce] px-3 text-[13px]"
              />
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="Personal / Practice Website (https://...)"
                aria-label="Website URL"
                className="h-[40px] w-full rounded-[8px] border border-[#cfe2ce] px-3 text-[13px] sm:col-span-2"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {savedFlag ? (
              <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#3b8a2f]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Profile saved and share card updated
              </span>
            ) : (
              <span className="text-[12px] text-[#5e735c]">
                Changes sync to your workspace &amp; share preview.
              </span>
            )}
            <button
              type="submit"
              className="inline-flex h-[42px] cursor-pointer items-center gap-2 rounded-[8px] bg-[#173812] px-6 text-[13.5px] font-semibold text-white hover:bg-[#102a0c]"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
