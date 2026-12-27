import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Quote, Trash2, X } from 'lucide-react';
import type {
  PartnerItem,
  SiteContentConfig,
  TestimonialItem,
} from '../../../models/nsangizaModels';
import { CloudinaryImageUploader } from '../CloudinaryImageUploader';

interface AdminPartnersTestimonialsPanelProps {
  siteContent: SiteContentConfig;
  onSaveSiteContent: (next: SiteContentConfig, sectionLabel?: string) => void;
}

function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}

export function AdminPartnersTestimonialsPanel({
  siteContent,
  onSaveSiteContent,
}: AdminPartnersTestimonialsPanelProps) {
  const [editingPartnerId, setEditingPartnerId] = useState<string | null>(null);
  const [partnerName, setPartnerName] = useState('');
  const [partnerLogoUrl, setPartnerLogoUrl] = useState('');
  const [partnerWebsiteUrl, setPartnerWebsiteUrl] = useState('');
  const [partnerError, setPartnerError] = useState<string | null>(null);

  const [editingTestimonialId, setEditingTestimonialId] = useState<string | null>(null);
  const [testimonialName, setTestimonialName] = useState('');
  const [testimonialRole, setTestimonialRole] = useState('');
  const [testimonialQuote, setTestimonialQuote] = useState('');
  const [testimonialError, setTestimonialError] = useState<string | null>(null);

  const partners = siteContent.partners ?? [];
  const testimonials = siteContent.testimonials ?? [];

  const resetPartnerForm = () => {
    setEditingPartnerId(null);
    setPartnerName('');
    setPartnerLogoUrl('');
    setPartnerWebsiteUrl('');
    setPartnerError(null);
  };

  const handlePartnerSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = partnerName.trim();
    const logoUrl = partnerLogoUrl.trim();
    const websiteUrl = partnerWebsiteUrl.trim();
    if (!name || !isHttpUrl(logoUrl) || !isHttpUrl(websiteUrl)) {
      setPartnerError('Enter a partner name, upload a valid logo, and provide an HTTP(S) website link.');
      return;
    }

    const nextPartner: PartnerItem = {
      id: editingPartnerId ?? `partner-${Date.now()}`,
      name,
      logoUrl,
      websiteUrl,
    };
    const nextPartners = editingPartnerId
      ? partners.map((partner) => (partner.id === editingPartnerId ? nextPartner : partner))
      : [...partners, nextPartner];
    onSaveSiteContent({ ...siteContent, partners: nextPartners }, 'Partners');
    resetPartnerForm();
  };

  const editPartner = (partner: PartnerItem) => {
    setEditingPartnerId(partner.id);
    setPartnerName(partner.name);
    setPartnerLogoUrl(partner.logoUrl);
    setPartnerWebsiteUrl(partner.websiteUrl);
    setPartnerError(null);
  };

  const deletePartner = (id: string) => {
    onSaveSiteContent(
      { ...siteContent, partners: partners.filter((partner) => partner.id !== id) },
      'Partners'
    );
    if (editingPartnerId === id) resetPartnerForm();
  };

  const resetTestimonialForm = () => {
    setEditingTestimonialId(null);
    setTestimonialName('');
    setTestimonialRole('');
    setTestimonialQuote('');
    setTestimonialError(null);
  };

  const handleTestimonialSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = testimonialName.trim();
    const quote = testimonialQuote.trim();
    if (!name || !quote) {
      setTestimonialError('Enter the testimonial author and their quote.');
      return;
    }

    const nextTestimonial: TestimonialItem = {
      id: editingTestimonialId ?? `testimonial-${Date.now()}`,
      name,
      role: testimonialRole.trim(),
      quote,
    };
    const nextTestimonials = editingTestimonialId
      ? testimonials.map((testimonial) =>
          testimonial.id === editingTestimonialId ? nextTestimonial : testimonial
        )
      : [...testimonials, nextTestimonial];
    onSaveSiteContent({ ...siteContent, testimonials: nextTestimonials }, 'Testimonials');
    resetTestimonialForm();
  };

  const editTestimonial = (testimonial: TestimonialItem) => {
    setEditingTestimonialId(testimonial.id);
    setTestimonialName(testimonial.name);
    setTestimonialRole(testimonial.role ?? '');
    setTestimonialQuote(testimonial.quote);
    setTestimonialError(null);
  };

  const deleteTestimonial = (id: string) => {
    onSaveSiteContent(
      {
        ...siteContent,
        testimonials: testimonials.filter((testimonial) => testimonial.id !== id),
      },
      'Testimonials'
    );
    if (editingTestimonialId === id) resetTestimonialForm();
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <section className="space-y-5 rounded-[14px] border border-[#dfeee0] bg-white p-6">
        <div>
          <h3 className="text-[17px] font-semibold text-[#0d210b]">Landing Page Partners</h3>
          <p className="mt-1 text-[12.5px] text-[#4a5e48]">
            Partners appear above the footer. A logo and website link are required.
          </p>
        </div>

        <form onSubmit={handlePartnerSubmit} className="space-y-4 rounded-[10px] bg-[#f7fcf6] p-4">
          <label className="block">
            <span className="text-[12px] font-medium text-[#173812]">Partner name</span>
            <input
              type="text"
              required
              maxLength={120}
              value={partnerName}
              onChange={(event) => setPartnerName(event.target.value)}
              className="mt-1 h-[40px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-3 text-[13.5px]"
            />
          </label>

          <div>
            <CloudinaryImageUploader
              label="Partner logo (required)"
              value={partnerLogoUrl}
              onChange={(url) => {
                setPartnerLogoUrl(url);
                setPartnerError(null);
              }}
              folder="nsangiza-hub/partners"
              maxWidth={800}
              aspectClass="aspect-[3/2]"
            />
            <p className="mt-1 text-[11.5px] text-[#4a5e48]">
              Upload a logo or provide its image URL using the URL control.
            </p>
          </div>

          <label className="block">
            <span className="text-[12px] font-medium text-[#173812]">Website link (required)</span>
            <input
              type="url"
              required
              maxLength={1000}
              value={partnerWebsiteUrl}
              onChange={(event) => setPartnerWebsiteUrl(event.target.value)}
              placeholder="https://partner.example"
              className="mt-1 h-[40px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-3 text-[13.5px]"
            />
          </label>

          {partnerError && (
            <p role="alert" className="text-[12px] font-medium text-rose-700">
              {partnerError}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#173812] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#102a0c]"
            >
              {editingPartnerId ? <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> : <Plus className="h-3.5 w-3.5" aria-hidden="true" />}
              {editingPartnerId ? 'Save partner' : 'Add partner'}
            </button>
            {editingPartnerId && (
              <button
                type="button"
                onClick={resetPartnerForm}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#cfe2ce] px-3.5 py-2 text-[12.5px] font-medium text-[#173812]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="space-y-2">
          {partners.length === 0 ? (
            <p className="rounded-[8px] border border-dashed border-[#c7dfc6] p-4 text-[12.5px] text-[#4a5e48]">
              No partners added yet.
            </p>
          ) : (
            partners.map((partner) => (
              <article
                key={partner.id}
                className="flex items-center gap-3 rounded-[8px] border border-[#e1efe0] p-3"
              >
                <img
                  src={partner.logoUrl}
                  alt={`${partner.name} logo`}
                  loading="lazy"
                  className="h-12 w-16 rounded-[5px] bg-[#f4fbf3] object-contain p-1"
                />
                <div className="min-w-0 flex-1">
                  <h4 className="truncate text-[13px] font-semibold text-[#173812]">
                    {partner.name}
                  </h4>
                  <a
                    href={partner.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="truncate text-[11.5px] text-[#458f38] underline"
                  >
                    {partner.websiteUrl}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => editPartner(partner)}
                  aria-label={`Edit ${partner.name}`}
                  className="cursor-pointer rounded p-2 text-[#173812] hover:bg-[#f4fbf3]"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => deletePartner(partner.id)}
                  aria-label={`Delete ${partner.name}`}
                  className="cursor-pointer rounded p-2 text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </article>
            ))
          )}
        </div>
      </section>

      <section className="space-y-5 rounded-[14px] border border-[#dfeee0] bg-white p-6">
        <div>
          <h3 className="text-[17px] font-semibold text-[#0d210b]">Landing Page Testimonials</h3>
          <p className="mt-1 text-[12.5px] text-[#4a5e48]">
            Add, edit, or remove testimonials shown above the footer.
          </p>
        </div>

        <form
          onSubmit={handleTestimonialSubmit}
          className="space-y-4 rounded-[10px] bg-[#f7fcf6] p-4"
        >
          <label className="block">
            <span className="text-[12px] font-medium text-[#173812]">Author name</span>
            <input
              type="text"
              required
              maxLength={120}
              value={testimonialName}
              onChange={(event) => setTestimonialName(event.target.value)}
              className="mt-1 h-[40px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-3 text-[13.5px]"
            />
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-[#173812]">
              Role or organization (optional)
            </span>
            <input
              type="text"
              maxLength={120}
              value={testimonialRole}
              onChange={(event) => setTestimonialRole(event.target.value)}
              className="mt-1 h-[40px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-3 text-[13.5px]"
            />
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-[#173812]">Testimonial</span>
            <textarea
              required
              maxLength={1600}
              rows={5}
              value={testimonialQuote}
              onChange={(event) => setTestimonialQuote(event.target.value)}
              className="mt-1 w-full rounded-[6px] border border-[#cfe2ce] bg-white p-3 text-[13px] leading-[1.5]"
            />
          </label>

          {testimonialError && (
            <p role="alert" className="text-[12px] font-medium text-rose-700">
              {testimonialError}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#173812] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#102a0c]"
            >
              {editingTestimonialId ? <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> : <Plus className="h-3.5 w-3.5" aria-hidden="true" />}
              {editingTestimonialId ? 'Save testimonial' : 'Add testimonial'}
            </button>
            {editingTestimonialId && (
              <button
                type="button"
                onClick={resetTestimonialForm}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#cfe2ce] px-3.5 py-2 text-[12.5px] font-medium text-[#173812]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="space-y-2">
          {testimonials.length === 0 ? (
            <p className="rounded-[8px] border border-dashed border-[#c7dfc6] p-4 text-[12.5px] text-[#4a5e48]">
              No testimonials added yet.
            </p>
          ) : (
            testimonials.map((testimonial) => (
              <article
                key={testimonial.id}
                className="flex items-start gap-3 rounded-[8px] border border-[#e1efe0] p-3"
              >
                <Quote className="mt-0.5 h-4 w-4 shrink-0 text-[#458f38]" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-3 text-[12.5px] text-[#324630]">
                    {testimonial.quote}
                  </p>
                  <p className="mt-1 text-[12px] font-semibold text-[#173812]">
                    {testimonial.name}
                    {testimonial.role ? ` · ${testimonial.role}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => editTestimonial(testimonial)}
                  aria-label={`Edit testimonial by ${testimonial.name}`}
                  className="cursor-pointer rounded p-2 text-[#173812] hover:bg-[#f4fbf3]"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteTestimonial(testimonial.id)}
                  aria-label={`Delete testimonial by ${testimonial.name}`}
                  className="cursor-pointer rounded p-2 text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
